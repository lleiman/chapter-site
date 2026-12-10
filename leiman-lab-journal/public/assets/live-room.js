const el = id => document.getElementById('live-' + id);
const en = document.documentElement.lang === 'en';
const say = (ru, english) => en ? english : ru;
const stage = { video: el('video'), audio: el('audio') };
const source = el('source');
const knownErrors = {
  password: say('Проверь пароль редактора.', 'Check your editor password.'),
  occupied: say('Эфир уже запущен в другой вкладке.', 'A broadcast is already running in another tab.'),
  ended: say('Этот эфир завершился.', 'This broadcast has ended.'),
  full: say('Все места заняты. Попробуй подключиться чуть позже.', 'All seats are taken. Try again in a moment.'),
  note: say('Комментарий должен содержать от 1 до 500 символов.', 'Enter a comment of 1–500 characters.'),
};
const modeName = {
  audio: say('звук компьютера', 'computer audio'),
  camera: say('камера', 'camera'),
  screen: say('экран', 'screen'),
};
let onAir = { id: null };
let host, viewer, password = '';
let noteKey = '';
let starting = false;
let closed = false;
let syncTimer;
let preferredRoute='direct';

function message(place, text = '') {
  const target = el(place + '-message');
  target.textContent = text;
  target.hidden = !text;
}

async function api(action, data, headers = {}, keepalive = false) {
  const options = data === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(data),
    keepalive,
  };
  const response = await fetch('/api/live/' + action, {
    ...options,
    signal: keepalive ? undefined : globalThis.AbortSignal?.timeout?.(8_000),
  });
  if (response.ok) return response.json();
  const { error } = await response.json().catch(() => ({}));
  throw Object.assign(new Error(knownErrors[error] || say('Связь с эфиром прервалась.', 'The broadcast connection was interrupted.')), { code: error, status: response.status });
}

function hostRequest(session, action, data, keepalive = false) {
  return api(action, { room: session.id, ...data }, { 'X-Live-Host': session.key }, keepalive);
}

function viewerRequest(session, action, data, keepalive = false) {
  return api(action, { room: session.room, ...data }, { 'X-Live-Viewer': session.key }, keepalive);
}

function renderNotes(room) {
  const notes = room.notes || [];
  const key = room.id + '/' + notes.at(-1)?.id;
  if (noteKey === key) return;
  noteKey = key;
  const list = el('notes');
  const shouldFollow = list.scrollHeight - list.scrollTop - list.clientHeight < 36;
  const entries = notes.map(note => {
    const li = document.createElement('li');
    const time = document.createElement('time');
    const at = new Date(note.at);
    time.dateTime = at.toISOString();
    time.textContent = at.toLocaleTimeString(en ? 'en-GB' : 'ru-RU', { hour: '2-digit', minute: '2-digit' });
    const text = document.createElement('p');
    text.textContent = note.text;
    li.append(time, text);
    return li;
  });
  list.replaceChildren(...entries);
  el('no-notes').hidden = entries.length > 0;
  if (shouldFollow) list.scrollTop = list.scrollHeight;
}

function render() {
  const watching = Boolean(viewer?.playing);
  const audioLive=Boolean(onAir.id && onAir.mode==='audio');
  el('stage').classList.toggle('is-audio',audioLive);
  el('artwork').hidden=!audioLive;
  el('status').classList.toggle('is-live', Boolean(onAir.id));
  el('status').textContent = onAir.id
    ? say('В эфире · ', 'Live · ') + modeName[onAir.mode]
    : say('Вне эфира', 'Off air');
  el('empty').hidden = (watching && !viewer?.relay) || Boolean(host);
  el('wait').textContent = viewer
    ? (viewer.relay && viewer.received ? say('Аудиопоток получен', 'Audio stream received') : say('Подключение к эфиру…', 'Connecting to the broadcast…'))
    : onAir.id
      ? say('Эфир идёт', 'The broadcast is live')
      : say('Сейчас эфира нет.', 'There’s no broadcast right now.');
  el('watch').hidden = !onAir.id || Boolean(host || (viewer && !viewer.relay));
  el('watch').textContent = viewer?.relay ? say('Отключиться', 'Disconnect') : say('Подключиться', 'Join broadcast');
  stage.video.hidden = !(host || watching) || onAir.mode === 'audio';
  stage.audio.hidden = viewer?.relay ? viewer.route !== 'media' : !(host || watching) || onAir.mode !== 'audio' || Boolean(host);
  el('listener').hidden = !audioLive || Boolean(host);
  if (viewer?.relay) renderListener(viewer);
  else {
    el('listener-level').value=-60;
    el('listener-db').textContent='−60 dBFS';
    el('listener-packets').textContent='';
    el('listener-status').textContent=say('Выбери режим и нажми «Включить звук».','Choose a mode and press Enable sound.');
    renderPlayerMode(preferredRoute);
  }
  if (host && onAir.mode === 'audio') {
    el('empty').hidden = false;
    el('wait').textContent = host.daw ? say('DAW · звук передаётся через сервер', 'DAW · audio relayed via server') : say('Звук компьютера идёт в эфир.', 'Computer audio is live.');
  }
  source.disabled = Boolean(host || starting);
  el('screen-sound').disabled = Boolean(host || starting);
  el('daw-device').disabled = Boolean(host || starting);
  el('daw-scan').disabled = Boolean(host || starting);
  el('level-row').hidden = !host || host.mode !== 'audio';
  el('start').hidden = Boolean(host);
  el('start').disabled = starting;
  el('mic').hidden = !host;
  el('stop').hidden = !host;
  el('note-form').hidden = !host;
  renderNotes(onAir);
}

function renderListener(session) {
  if (viewer !== session) return;
  const running = session.audioContext.state === 'running';
  const active = running && (session.route === 'direct' || (!stage.audio.paused && !stage.audio.muted && !stage.audio.error));
  const fresh = session.received && Date.now()-session.lastPacket < 5000;
  const db = fresh ? session.incomingDb : -60;
  el('listener-level').value=db;
  el('listener-db').textContent=db.toFixed(1)+' dBFS';
  el('listener-packets').textContent=(session.sampleRate ? session.sampleRate/1000+' kHz · stereo · ' : '')+say('получено пакетов: ','packets received: ')+(session.received||0);
  el('listener-status').textContent=(session.route === 'media' ? say('Медиаплеер','Media player') : say('Web Audio','Web Audio'))+' · '+(!active ? say('нажми «Включить звук»','press Enable sound') : !fresh ? say('ожидание аудиоданных','waiting for audio') : db<=-60 ? say('поступает тишина','incoming silence') : say('сигнал получен, плеер включён','signal received, player enabled'));
  renderPlayerMode(session.route);
}
function renderPlayerMode(route) {
  el('player-media').setAttribute('aria-pressed',String(route==='media'));
  el('player-direct').setAttribute('aria-pressed',String(route==='direct'));
}
function choosePlayerMode(route) {
  preferredRoute=route;
  if(viewer?.relay) {
    if(viewer.route!==route) setListenerRoute(viewer,route);
    else enableListenerSound(viewer);
  } else render();
}
el('player-media').addEventListener('click',()=>choosePlayerMode('media'));
el('player-direct').addEventListener('click',()=>choosePlayerMode('direct'));
function playbackAudioSession() {
  try { if (navigator.audioSession) navigator.audioSession.type='playback'; } catch {}
}
function enableListenerSound(session) {
  if (viewer!==session) return;
  playbackAudioSession();
  const resume=session.audioContext.resume();
  resume.catch(()=>{if(viewer===session) message('view',say('Не удалось активировать звук. Нажми ещё раз.','Unable to enable sound. Tap again.'));});
  if(session.route==='media') {
    stage.audio.muted=false;
    stage.audio.play().catch(()=>{if(viewer===session) message('view',say('Медиаплеер не запустился. Нажми «Включить звук» или перейди на Web Audio.','Media playback failed. Press Enable sound or use Web Audio.'));});
  }
  session.nextAudio=0;
  renderListener(session);
  reschedule(0);
}
function setListenerRoute(session, route) {
  session.output.disconnect();
  session.route=route;
  if(route==='media') {
    session.output.connect(session.mediaDestination);
    stage.audio.srcObject=session.mediaDestination.stream;
    stage.audio.muted=false;
    stage.audio.controls=true;
  } else {
    stage.audio.pause();
    stage.audio.srcObject=null;
    session.output.connect(session.audioContext.destination);
  }
  render();
  enableListenerSound(session);
}
el('listener-resume').addEventListener('click',()=>{if(viewer?.relay) enableListenerSound(viewer);else if(onAir.id && onAir.mode==='audio' && !host) joinViewer();});
for(const event of ['playing','pause','volumechange','error']) stage.audio.addEventListener(event,()=>{if(viewer?.relay) renderListener(viewer);});

function applyState(room) {
  if (onAir.id !== room.id) {
    if (viewer) leave(false);
    message('view');
  }
  onAir = room;
  render();
}

function setPlayer(stream, mode, muted) {
  const player = stage[mode === 'audio' ? 'audio' : 'video'];
  player.muted = muted;
  player.controls = !muted;
  player.srcObject = stream;
  if (muted && mode === 'audio') return Promise.resolve();
  return player.play();
}

function clearPlayers() {
  for (const player of Object.values(stage)) {
    player.pause();
    player.srcObject = null;
  }
}

function waitForIce(peer) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise(resolve => {
    const done = () => {
      clearTimeout(timer);
      peer.removeEventListener('icegatheringstatechange', change);
      resolve();
    };
    const change = () => { if (peer.iceGatheringState === 'complete') done(); };
    const timer = setTimeout(done, 4_500);
    peer.addEventListener('icegatheringstatechange', change);
  });
}

function leave(notify = true) {
  if (!viewer) return;
  const session = viewer;
  viewer = undefined;
  clearTimeout(session.deadline);
  session.peer?.close();
  session.audioContext?.close().catch(() => {});
  if(session.relay) { try { if(navigator.audioSession) navigator.audioSession.type='auto'; } catch {} }
  clearPlayers();
  if (notify) viewerRequest(session, 'leave', {}, true).catch(() => {});
}

function playbackFailed(session, text) {
  if (viewer !== session) return;
  leave();
  message('view', text);
  render();
}

const connectionError = () => say(
  'Не удалось получить поток. Попробуй подключиться снова или сменить сеть.',
  'Couldn’t receive the stream. Try joining again or switching networks.',
);

async function connectViewer(session, offer) {
  const peer = new RTCPeerConnection({ iceServers: session.iceServers });
  session.peer = peer;
  const stream = new MediaStream();
  peer.ontrack = event => stream.addTrack(event.track);
  peer.onconnectionstatechange = () => {
    if (viewer !== session) return;
    if (peer.connectionState === 'connected') {
      clearTimeout(session.deadline);
      if (session.playing) return;
      session.playing = true;
      render();
      setPlayer(stream, onAir.mode, false).catch(() => {
        if (viewer === session) message('view', say('Нажми «Воспроизвести» в плеере.', 'Press Play in the player.'));
      });
    } else if (peer.connectionState === 'failed') {
      playbackFailed(session, connectionError());
    } else if (peer.connectionState === 'disconnected') {
      clearTimeout(session.deadline);
      session.deadline = setTimeout(() => playbackFailed(session, connectionError()), 12_000);
    }
  };
  await peer.setRemoteDescription(offer);
  await peer.setLocalDescription(await peer.createAnswer());
  await waitForIce(peer);
  if (viewer === session) await viewerRequest(session, 'answer', { description: peer.localDescription });
}

async function syncViewer(session) {
  if (session.relay) {
    const result = await viewerRequest(session, 'listen', { after: session.cursor });
    if (viewer !== session) return;
    const context = session.audioContext;
    const playable=context.state==='running' && (session.route==='direct' || (!stage.audio.paused && !stage.audio.muted));
    session.sampleRate=result.sampleRate===48000?48000:24000;
    let peak=0, receivedNow=0;
    for (const chunk of result.chunks || []) {
      if (session.cursor != null && chunk.seq <= session.cursor) continue;
      if (session.cursor != null && chunk.seq !== session.cursor + 1) session.nextAudio = 0;
      session.cursor = chunk.seq;
      const raw = atob(chunk.pcm);
      const frames = raw.length / 4;
      const buffer = context.createBuffer(2, frames, session.sampleRate);
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
      for (let i = 0; i < frames; i++) {
        const j = i * 4;
        left[i] = ((raw.charCodeAt(j) | raw.charCodeAt(j+1) << 8) << 16 >> 16) / 32768;
        right[i] = ((raw.charCodeAt(j+2) | raw.charCodeAt(j+3) << 8) << 16 >> 16) / 32768;
        peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
      }
      receivedNow++;
      session.received=(session.received||0)+1;
      session.lastPacket=Date.now();
      clearTimeout(session.deadline);
      if(!playable) {session.nextAudio=0; continue;}
      const current = context.currentTime;
      if (!session.nextAudio || session.nextAudio < current) session.nextAudio = current + 0.4;
      if (session.nextAudio > current + 2.5) continue;
      const node = context.createBufferSource();
      node.buffer = buffer;
      node.connect(session.output);
      node.start(session.nextAudio);
      session.nextAudio += buffer.duration;
      session.lastAudio = Date.now();
      if (!session.playing) {
        session.playing = true;
        clearTimeout(session.deadline);
        message('view');
        render();
      }
    }
    if(receivedNow) session.incomingDb=Math.max(-60,20*Math.log10(Math.max(peak,0.001)));
    if(session.received && Date.now()-session.lastPacket>12000) message('view',say('Аудиоданные перестали поступать.','Audio packets have stopped arriving.'));
    else if(playable && receivedNow) message('view');
    renderListener(session);
    render();
    return;
  }
  const result = await viewerRequest(session, 'view');
  if (viewer !== session) return;
  session.iceServers ??= result.iceServers;
  if (result.offer && !session.peer) {
    connectViewer(session, result.offer).catch(() => playbackFailed(session, connectionError()));
  }
}

function joinViewer() {
  if (!onAir.id || viewer || host) return;
  const relay = onAir.mode === 'audio';
  if ((!relay && !globalThis.RTCPeerConnection) || (relay && !globalThis.AudioContext) || !crypto.randomUUID) {
    message('view', say('Открой эфир в современном браузере.', 'Open the broadcast in a modern browser.'));
    return;
  }
  const session = { room: onAir.id, key: crypto.randomUUID(), relay };
  viewer = session;
  session.deadline = setTimeout(() => playbackFailed(session, connectionError()), 22_000);
  message('view');
  if(relay) {
    try {
      playbackAudioSession();
      session.audioContext=new AudioContext();
      session.output=session.audioContext.createGain();
      session.mediaDestination=session.audioContext.createMediaStreamDestination();
      session.incomingDb=-60;
      session.audioContext.addEventListener('statechange',()=>{if(viewer===session) renderListener(session);});
      setListenerRoute(session,preferredRoute);
    } catch(error) {
      playbackFailed(session,say('Не удалось создать аудиоплеер. Открой страницу в Safari или Chrome.','Could not create the audio player. Open this page in Safari or Chrome.'));
      return;
    }
  }
  render();
  reschedule(0);
}
el('watch').addEventListener('click',()=>{
  if(viewer?.relay){leave();render();return;}
  joinViewer();
});

function updateSourceHelp() {
  const mode = source.querySelector(':checked').value;
  el('screen-sound-row').hidden = mode !== 'screen';
  el('daw-row').hidden = mode !== 'daw';
  el('source-help').textContent = {
    audio: say('Выбери вкладку или экран и включи общий доступ к звуку. Зрители услышат только звук.', 'Choose a tab or screen and enable audio sharing. Viewers will hear audio only.'),
    daw: say('Выбери BlackHole, Loopback или стереовход интерфейса. Вокальная обработка отключена; в эфир идёт мастер DAW.', 'Choose BlackHole, Loopback or a stereo interface input. Voice processing is disabled; the DAW master is broadcast.'),
    camera: say('В эфир пойдёт камера. Голос можно включить отдельно.', 'Your camera will go live. You can turn on your microphone separately.'),
    screen: say('Можно показать окно, вкладку или весь экран.', 'Share a window, tab, or your entire screen.'),
  }[mode];
}
source.addEventListener('change', updateSourceHelp);
updateSourceHelp();

function rawAudio(deviceId) {
  return { ...(deviceId ? {deviceId:{exact:deviceId}} : {}), channelCount:{ideal:2}, sampleRate:{ideal:48000},
    echoCancellation:false, noiseSuppression:false, autoGainControl:false };
}
async function scanDawDevices() {
  let permission;
  try {
    el('daw-scan').disabled = true;
    permission = await navigator.mediaDevices.getUserMedia({audio:rawAudio(),video:false});
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput' && d.deviceId && d.deviceId!=='default' && d.deviceId!=='communications');
    const select = el('daw-device');
    const previous = select.value;
    select.replaceChildren(new Option(say('Выбери аудиовход','Select an input'),''));
    for (const d of devices) select.add(new Option(d.label || say('Аудиовход','Audio input'),d.deviceId));
    const preferred = devices.find(d=>d.deviceId===previous) || devices.find(d=>/blackhole|loopback|soundflower/i.test(d.label));
    if (preferred) select.value=preferred.deviceId;
    message('host',devices.length ? '' : say('Аудиовходы не найдены.', 'No audio inputs found.'));
  } catch(error) { message('host',captureError(error)); }
  finally { stopTracks(permission); el('daw-scan').disabled = Boolean(host || starting); }
}
el('daw-scan').addEventListener('click',scanDawDevices);

function unlock() {
  el('login').hidden = true;
  el('setup').hidden = false;
  message('host');
}

el('host').hidden = false;
el('host').addEventListener('toggle', async () => {
  if (!el('host').open || password) return;
  let saved;
  try { saved = sessionStorage.getItem('ll-admin-pw'); } catch {}
  if (!saved) return;
  try {
    await api('login', {}, { 'X-Admin-Password': saved });
    password = saved;
    unlock();
  } catch { /* The password form still works. */ }
});

el('login').addEventListener('submit', async event => {
  event.preventDefault();
  const field = el('password');
  const candidate = field.value;
  try {
    await api('login', {}, { 'X-Admin-Password': candidate });
    password = candidate;
    field.value = '';
    unlock();
  } catch (error) {
    message('host', error.message);
    field.select();
  }
});

function stopTracks(stream) {
  for (const track of stream?.getTracks() || []) track.stop();
}

function releaseCapture(session) {
  session.relayProcessor?.disconnect();
  session.relayInput?.disconnect();
  session.relayMute?.disconnect();
  if (session.relayProcessor) session.relayProcessor.onaudioprocess = null;
  for (const slot of session.peers.values()) slot.peer.close();
  stopTracks(session.capture);
  stopTracks(session.microphone);
  stopTracks(session.mixer.stream);
  session.context.close().catch(() => {});
}

// Audio-only broadcasts use a bounded, authenticated PCM relay over HTTPS.
function startAudioRelay(session) {
  const context = session.context;
  const input = context.createMediaStreamSource(session.stream);
  const processor = context.createScriptProcessor(session.daw ? 16384 : 8192, 2, 2);
  const mute = context.createGain();
  mute.gain.value = 0;
  Object.assign(session, { relayInput: input, relayProcessor: processor, relayMute: mute });
  const queue = [];
  let sending = false;
  async function drain() {
    if (sending) return;
    sending = true;
    try {
      while (queue.length && host === session) {
        const pcm = queue.shift();
        try {
          await hostRequest(session, 'audio', { pcm });
          session.sent = (session.sent || 0) + 1;
          el('relay-info').textContent = (session.daw ? '48 kHz' : '24 kHz') + ' · stereo · ' + say('отправлено пакетов: ', 'packets sent: ') + session.sent;
          if (session.relayError) { session.relayError = false; message('host'); }
        } catch (error) {
          if (host !== session) return;
          if ([401,409].includes(error.status)) { stopHost(error.message); return; }
          session.relayError = true;
          message('host', say('Не удалось отправить звук на сервер. Повторяем…', 'Audio upload failed. Retrying…'));
        }
      }
    } finally { sending = false; }
  }
  processor.onaudioprocess = event => {
    if (host !== session) return;
    const source = event.inputBuffer;
    const left = source.getChannelData(0), right = source.numberOfChannels > 1 ? source.getChannelData(1) : left;
    let peak = 0;
    for (let i=0;i<left.length;i++) peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    const db=Math.max(-60,20*Math.log10(Math.max(peak,0.001)));
    el('level').value=db;
    el('level-text').textContent=db.toFixed(1)+' dBFS';
    const ratio = source.sampleRate / (session.daw ? 48000 : 24000);
    const count = Math.floor(source.length / ratio);
    const batchFrames = session.daw ? 16384 : 4096;
    for (let offset = 0; offset < count; offset += batchFrames) {
      const n = Math.min(batchFrames, count - offset);
      const bytes = new Uint8Array(n * 4);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < n; i++) {
        const pos = Math.min(source.length - 1, Math.floor((i + offset) * ratio));
        const pcm = v => Math.round(Math.max(-1, Math.min(1, v)) * 32767);
        view.setInt16(i * 4, pcm(left[pos]), true);
        view.setInt16(i * 4 + 2, pcm(right[pos]), true);
      }
      let binary='';
      for(let j=0;j<bytes.length;j+=8192) binary+=String.fromCharCode(...bytes.subarray(j,j+8192));
      queue.push(btoa(binary));
    }
    while (queue.length > 8) queue.shift();
    drain();
  };
  input.connect(processor);
  processor.connect(mute);
  mute.connect(context.destination);
}

function stopHost(text = '') {
  if (!host) return;
  const session = host;
  host = undefined;
  releaseCapture(session);
  clearPlayers();
  if (onAir.id === session.id) applyState({ id: null });
  el('mic').setAttribute('aria-pressed', 'false');
  message('host', text);
  hostRequest(session, 'stop', {}, true).catch(() => {});
}

async function openCapture(mode, screenSound, dawDevice) {
  if (dawDevice) return navigator.mediaDevices.getUserMedia({audio:rawAudio(dawDevice),video:false});
  if (mode === 'camera') {
    return navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, frameRate: { ideal: 24, max: 30 } } });
  }
  if (!navigator.mediaDevices?.getDisplayMedia) throw new Error(say('Для захвата экрана или системного звука открой сайт в Chrome на компьютере.', 'For screen or system audio capture, open the site in Chrome on a computer.'));
  return navigator.mediaDevices.getDisplayMedia({
    video: { width: { ideal: 1280 }, frameRate: { ideal: 20, max: 30 } },
    audio: mode === 'audio' || screenSound,
    systemAudio: mode === 'audio' || screenSound ? 'include' : 'exclude',
    selfBrowserSurface: 'exclude',
  });
}

function captureError(error) {
  if (error.name === 'NotAllowedError') return say('Браузер не получил разрешение на захват.', 'The browser didn’t get permission to capture.');
  if (error.name === 'NotReadableError') return say('Проверь системные разрешения на камеру, микрофон или запись экрана.', 'Check system permissions for the camera, microphone or screen recording.');
  return error.message;
}

el('start').addEventListener('click', async () => {
  if (host || starting) return;
  if (!globalThis.RTCPeerConnection || !globalThis.AudioContext || !navigator.mediaDevices) {
    message('host', say('Открой эту страницу в современном браузере на компьютере.', 'Open this page in a modern desktop browser.'));
    return;
  }
  const selected = source.querySelector(':checked').value;
  const daw = selected === 'daw';
  const dawDevice = daw ? el('daw-device').value : '';
  if (daw && !dawDevice) { message('host',say('Сначала найди и выбери аудиовход.', 'Find and select an audio input first.')); return; }
  const mode = daw ? 'audio' : selected;
  const context = new AudioContext(daw ? {sampleRate:48000} : undefined);
  const mixer = context.createMediaStreamDestination();
  const session = { context, mixer, peers: new Map(), mode, daw };
  el('relay-info').textContent='';
  el('level').value=-60;
  el('level-text').textContent='−60 dBFS';
  starting = true;
  message('host');
  render();
  try {
    const running = context.resume();
    running.catch(() => {});
    session.capture = await openCapture(mode, el('screen-sound').checked, dawDevice);
    await running;
    const audio = session.capture.getAudioTracks()[0];
    const video = session.capture.getVideoTracks()[0];
    if (mode === 'audio' && !audio) {
      throw new Error(say('Браузер не передал звук. Выбери вкладку и включи «Поделиться аудио» в окне браузера.', 'No audio was captured. Choose a tab and enable audio sharing in the browser picker.'));
    }
    if (audio) context.createMediaStreamSource(new MediaStream([audio])).connect(mixer);
    session.stream = new MediaStream([...mixer.stream.getAudioTracks(), ...(mode !== 'audio' && video ? [video] : [])]);
    const requiredTrack = mode === 'audio' ? audio : video;
    requiredTrack.addEventListener('ended', () => {
      if (host === session) stopHost(say('Источник отключён. Эфир завершён.', 'The source disconnected. The broadcast has ended.'));
    }, { once: true });
    Object.assign(session, await api('start', { mode, ...(daw ? {sampleRate:48000} : {}) }, { 'X-Admin-Password': password }));
    if (closed || requiredTrack.readyState === 'ended') {
      await hostRequest(session, 'stop', {}, true).catch(() => {});
      throw new Error(say('Источник отключён.', 'The source disconnected.'));
    }
    leave();
    host = session;
    applyState(session);
    if (mode === 'audio') startAudioRelay(session);
    setPlayer(session.stream, mode, true).catch(() => {});
    if (daw && audio?.getSettings().channelCount === 1) message('host',say('Выбран моно-вход. Для стерео выбери двухканальный источник.', 'Mono input selected. Choose a two-channel source for stereo.'));
    if (!audio && mode === 'screen' && el('screen-sound').checked) {
      message('host', say('Экран в эфире. Браузер не передал звук экрана.', 'The screen is live. The browser didn’t share its audio.'));
    }
    reschedule(0);
  } catch (error) {
    if (host === session) stopHost(captureError(error));
    else releaseCapture(session);
    message('host', captureError(error));
    if (error.code === 'password') {
      password = '';
      el('login').hidden = false;
      el('setup').hidden = true;
    }
  } finally {
    starting = false;
    render();
  }
});

el('stop').addEventListener('click', () => stopHost());

function disconnectMic(session) {
  session.micSource?.disconnect();
  stopTracks(session.microphone);
  session.microphone = null;
  el('mic').setAttribute('aria-pressed', 'false');
}

el('mic').addEventListener('click', async () => {
  const session = host;
  if (!session) return;
  if (session.microphone) return disconnectMic(session);
  el('mic').disabled = true;
  try {
    const microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    if (host !== session) return stopTracks(microphone);
    session.microphone = microphone;
    session.micSource = session.context.createMediaStreamSource(microphone);
    session.micSource.connect(session.mixer);
    microphone.getAudioTracks()[0].addEventListener('ended', () => {
      if (host === session) disconnectMic(session);
    }, { once: true });
    el('mic').setAttribute('aria-pressed', 'true');
    message('host');
  } catch (error) {
    if (host === session) message('host', captureError(error));
  } finally {
    el('mic').disabled = false;
  }
});

el('note-form').addEventListener('submit', async event => {
  event.preventDefault();
  const session = host;
  if (!session) return;
  const button = event.currentTarget.querySelector('button');
  const field = el('note');
  const text = field.value;
  button.disabled = true;
  try {
    const state = await hostRequest(session, 'note', { text });
    if (host !== session) return;
    if (field.value === text) field.value = '';
    applyState(state);
    message('note');
  } catch (error) {
    if (host === session) message('note', error.message);
  } finally {
    button.disabled = false;
  }
});

async function offerTo(session, id, peer) {
  await peer.setLocalDescription(await peer.createOffer());
  await waitForIce(peer);
  if (host !== session || peer.connectionState === 'closed') return;
  await hostRequest(session, 'offer', { viewer: id, description: peer.localDescription });
}

function syncPeers(session, viewers) {
  const connected = new Set(viewers.map(view => view.id));
  for (const [id, slot] of session.peers) {
    if (!connected.has(id)) {
      slot.peer.close();
      session.peers.delete(id);
    }
  }
  for (const { id, answer } of viewers) {
    let slot = session.peers.get(id);
    if (!slot) {
      const peer = new RTCPeerConnection({ iceServers: session.iceServers });
      slot = { peer, answered: false };
      session.peers.set(id, slot);
      for (const track of session.stream.getTracks()) peer.addTrack(track, session.stream);
      offerTo(session, id, peer).catch(() => {
        peer.close();
        if (session.peers.get(id)?.peer === peer) session.peers.delete(id);
      });
    } else if (answer && !slot.answered) {
      slot.answered = true;
      slot.peer.setRemoteDescription(answer).catch(() => slot.peer.close());
    }
  }
}

let syncing = false;
function reschedule(delay) {
  clearTimeout(syncTimer);
  if (!closed) syncTimer = setTimeout(sync, delay);
}

async function sync() {
  if (syncing || closed) return;
  syncing = true;
  const session = host;
  try {
    const state = session ? await hostRequest(session, 'host') : await api('state');
    if (host !== session || closed) return;
    // A successful note submission can be newer than a pending state response.
    if (state.id !== onAir.id || (state.notes?.at(-1)?.id || 0) >= (onAir.notes?.at(-1)?.id || 0)) applyState(state);
    if (session && session.mode !== 'audio') syncPeers(session, state.viewers);
    if (viewer) {
      const watching = viewer;
      await syncViewer(watching).catch(error => {
        if (error.status) playbackFailed(watching, error.message);
      });
    }
  } catch (error) {
    if (session && host === session && [401, 409].includes(error.status)) stopHost(error.message);
  } finally {
    syncing = false;
    reschedule(viewer?.relay ? 400 : host || viewer ? 900 : 2_600);
  }
}

window.addEventListener('pagehide', () => {
  closed = true;
  clearTimeout(syncTimer);
  leave();
  stopHost();
});
window.addEventListener('pageshow', () => {
  closed = false;
  reschedule(0);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) reschedule(0); });
reschedule(0);
