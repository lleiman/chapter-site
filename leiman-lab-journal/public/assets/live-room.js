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
    signal: keepalive ? undefined : AbortSignal.timeout(8_000),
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
  el('status').classList.toggle('is-live', Boolean(onAir.id));
  el('status').textContent = onAir.id
    ? say('В эфире · ', 'Live · ') + modeName[onAir.mode]
    : say('Вне эфира', 'Off air');
  el('empty').hidden = (watching && !viewer?.relay) || Boolean(host);
  el('wait').textContent = viewer
    ? (viewer.relay && watching ? say('Звук эфира воспроизводится', 'Live audio playing') : say('Подключение к эфиру…', 'Connecting to the broadcast…'))
    : onAir.id
      ? say('Эфир идёт', 'The broadcast is live')
      : say('Сейчас эфира нет.', 'There’s no broadcast right now.');
  el('watch').hidden = !onAir.id || Boolean(host || (viewer && !viewer.relay));
  el('watch').textContent = viewer?.relay ? say('Отключиться', 'Disconnect') : say('Подключиться', 'Join broadcast');
  stage.video.hidden = !(host || watching) || onAir.mode === 'audio';
  stage.audio.hidden = Boolean(viewer?.relay) || !(host || watching) || onAir.mode !== 'audio' || Boolean(host);
  if (host && onAir.mode === 'audio') {
    el('empty').hidden = false;
    el('wait').textContent = say('Звук компьютера идёт в эфир.', 'Computer audio is live.');
  }
  source.disabled = Boolean(host || starting);
  el('screen-sound').disabled = Boolean(host || starting);
  el('start').hidden = Boolean(host);
  el('start').disabled = starting;
  el('mic').hidden = !host;
  el('stop').hidden = !host;
  el('note-form').hidden = !host;
  renderNotes(onAir);
}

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
    if (context.state !== 'running') {
      message('view', say('Нажми «Отключиться» и подключись снова, чтобы разрешить звук.', 'Disconnect and join again to enable audio.'));
      return;
    }
    for (const chunk of result.chunks || []) {
      if (session.cursor != null && chunk.seq <= session.cursor) continue;
      if (session.cursor != null && chunk.seq !== session.cursor + 1) session.nextAudio = 0;
      session.cursor = chunk.seq;
      const raw = atob(chunk.pcm);
      const frames = raw.length / 4;
      const buffer = context.createBuffer(2, frames, 24000);
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
      for (let i = 0; i < frames; i++) {
        const j = i * 4;
        left[i] = ((raw.charCodeAt(j) | raw.charCodeAt(j+1) << 8) << 16 >> 16) / 32768;
        right[i] = ((raw.charCodeAt(j+2) | raw.charCodeAt(j+3) << 8) << 16 >> 16) / 32768;
      }
      const current = context.currentTime;
      if (!session.nextAudio || session.nextAudio < current) session.nextAudio = current + 0.4;
      if (session.nextAudio > current + 2.5) continue;
      const node = context.createBufferSource();
      node.buffer = buffer;
      node.connect(context.destination);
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
    if (session.playing && Date.now() - session.lastAudio > 12000) playbackFailed(session, connectionError());
    return;
  }
  const result = await viewerRequest(session, 'view');
  if (viewer !== session) return;
  session.iceServers ??= result.iceServers;
  if (result.offer && !session.peer) {
    connectViewer(session, result.offer).catch(() => playbackFailed(session, connectionError()));
  }
}

el('watch').addEventListener('click', () => {
  if (viewer?.relay) { leave(); render(); return; }
  if (!onAir.id || viewer || host) return;
  const relay = onAir.mode === 'audio';
  if ((!relay && !globalThis.RTCPeerConnection) || (relay && !globalThis.AudioContext) || !crypto.randomUUID) {
    message('view', say('Открой эфир в современном браузере.', 'Open the broadcast in a modern browser.'));
    return;
  }
  const session = { room: onAir.id, key: crypto.randomUUID(), relay };
  if (relay) {
    session.audioContext = new AudioContext();
    session.audioContext.resume().catch(() => playbackFailed(session, connectionError()));
  }
  viewer = session;
  session.deadline = setTimeout(() => playbackFailed(session, connectionError()), 22_000);
  message('view');
  render();
  reschedule(0);
});

function updateSourceHelp() {
  const mode = source.querySelector(':checked').value;
  el('screen-sound-row').hidden = mode !== 'screen';
  el('source-help').textContent = {
    audio: say('Выбери вкладку или экран и включи общий доступ к звуку. Зрители услышат только звук.', 'Choose a tab or screen and enable audio sharing. Viewers will hear audio only.'),
    camera: say('В эфир пойдёт камера. Голос можно включить отдельно.', 'Your camera will go live. You can turn on your microphone separately.'),
    screen: say('Можно показать окно, вкладку или весь экран.', 'Share a window, tab, or your entire screen.'),
  }[mode];
}
source.addEventListener('change', updateSourceHelp);
updateSourceHelp();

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
  const processor = context.createScriptProcessor(8192, 2, 2);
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
    const ratio = source.sampleRate / 24000;
    const count = Math.floor(source.length / ratio);
    for (let offset = 0; offset < count; offset += 4096) {
      const n = Math.min(4096, count - offset);
      const bytes = new Uint8Array(n * 4);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < n; i++) {
        const pos = Math.min(source.length - 1, Math.floor((i + offset) * ratio));
        const pcm = v => Math.round(Math.max(-1, Math.min(1, v)) * 32767);
        view.setInt16(i * 4, pcm(left[pos]), true);
        view.setInt16(i * 4 + 2, pcm(right[pos]), true);
      }
      queue.push(btoa(String.fromCharCode(...bytes)));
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

async function openCapture(mode, screenSound) {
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
  const mode = source.querySelector(':checked').value;
  const context = new AudioContext();
  const mixer = context.createMediaStreamDestination();
  const session = { context, mixer, peers: new Map(), mode };
  starting = true;
  message('host');
  render();
  try {
    const running = context.resume();
    running.catch(() => {});
    session.capture = await openCapture(mode, el('screen-sound').checked);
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
    Object.assign(session, await api('start', { mode }, { 'X-Admin-Password': password }));
    if (closed || requiredTrack.readyState === 'ended') {
      await hostRequest(session, 'stop', {}, true).catch(() => {});
      throw new Error(say('Источник отключён.', 'The source disconnected.'));
    }
    leave();
    host = session;
    applyState(session);
    if (mode === 'audio') startAudioRelay(session);
    setPlayer(session.stream, mode, true).catch(() => {});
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
