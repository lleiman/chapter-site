export function liveLink(lang) {
  const en = lang === 'en';
  return `<a class="live-link" href="${en ? '/en/live' : '/live'}"><span>${en ? 'What I’m doing' : 'Что я делаю'}</span><span class="live-link-status" data-live-status>${en ? 'Broadcast' : 'Эфир'}</span></a>
<script type="module" src="/assets/live-status.js"></script>`;
}

export function livePage(lang) {
  const en = lang === 'en';
  const title = en ? 'What I’m doing' : 'Что я делаю';
  const description = en ? 'Live from Lev Leiman’s lab.' : 'Прямой эфир из лаборатории Льва Леймана.';
  return { title, description, content: `<main class="container live-room" id="live-room">
  <header class="live-heading">
    <p class="live-status" id="live-status" role="status">${en ? 'Off air' : 'Вне эфира'}</p>
    <h1>${title}</h1>
    <p>${description}</p>
  </header>
  <div class="live-grid">
    <section class="live-stage" aria-label="${en ? 'Broadcast player' : 'Плеер эфира'}">
      <div class="live-video" id="live-stage">
        <figure id="live-artwork" class="live-artwork" hidden>
          <img src="/og/live-room.png?v=2" width="1200" height="630" alt="LEIMAN LAB LIVE — Open Laboratory, GHOST ORCHESTRA" />
          <span class="live-artwork-onair"><i aria-hidden="true"></i> ON AIR</span>
        </figure>
        <video id="live-video" playsinline controls hidden aria-label="${en ? 'Live stream' : 'Прямой эфир'}"></video>
        <div class="live-empty" id="live-empty">
          <p id="live-wait">${en ? 'There’s no broadcast right now.' : 'Сейчас эфира нет.'}</p>
          <button type="button" class="live-button live-primary" id="live-watch" hidden>${en ? 'Join broadcast' : 'Подключиться'}</button>
        </div>
      </div>
      <audio id="live-audio" controls playsinline hidden style="width:100%;margin-top:12px" aria-label="${en ? 'Live audio' : 'Звук эфира'}"></audio>
      <div id="live-listener" class="live-notes" style="margin-top:12px" hidden>
        <h2>${en ? 'Audio playback' : 'Воспроизведение звука'}</h2>
        <p id="live-listener-status" role="status"></p>
        <fieldset class="live-player-modes">
          <legend>${en ? 'Playback mode' : 'Режим плеера'}</legend>
          <button id="live-player-direct" type="button" class="live-button" aria-pressed="true">Web Audio</button>
          <button id="live-player-media" type="button" class="live-button" aria-pressed="false">${en ? 'Media player' : 'Медиаплеер'}</button>
        </fieldset>
        <p style="margin-top:12px"><label for="live-listener-level">${en ? 'Incoming signal' : 'Входящий сигнал'}</label>
          <meter id="live-listener-level" min="-60" max="0" low="-45" high="-3" optimum="-12" value="-60" style="width:100%"></meter>
          <span id="live-listener-db">−60 dBFS</span></p>
        <p id="live-listener-packets" class="live-message"></p>
        <div class="live-actions">
          <button id="live-listener-resume" type="button" class="live-button live-primary">${en ? 'Enable sound' : 'Включить звук'}</button>
        </div>
        <p class="live-message">${en ? 'If the meter moves but you hear nothing, turn up media volume or switch playback mode. Keep this page open.' : 'Если индикатор движется, но звука нет, прибавь громкость мультимедиа или смени режим плеера. Не закрывай эту страницу.'}</p>
      </div>
      <p id="live-view-message" role="status" class="live-message" hidden></p>
    </section>
    <section class="live-notes" aria-labelledby="live-notes-title">
      <h2 id="live-notes-title">${en ? 'Host’s comments' : 'Комментарии ведущего'}</h2>
      <p id="live-no-notes">${en ? 'Comments will appear during the stream.' : 'Комментарии появятся во время эфира.'}</p>
      <ol id="live-notes" aria-live="polite"></ol>
      <form id="live-note-form" hidden>
        <label for="live-note">${en ? 'Text comment' : 'Текстовый комментарий'}</label>
        <textarea id="live-note" required maxlength="500" rows="3"></textarea>
        <button type="submit" class="live-button live-primary">${en ? 'Send' : 'Отправить'}</button>
        <p id="live-note-message" role="status" class="live-message" hidden></p>
      </form>
    </section>
  </div>
  <details class="live-host" id="live-host" hidden>
    <summary>${en ? 'Host controls' : 'Управление эфиром'}</summary>
    <form id="live-login">
      <label for="live-password">${en ? 'Editor password' : 'Пароль редактора'}</label>
      <div class="live-actions">
        <input id="live-password" type="password" autocomplete="current-password" required>
        <button type="submit" class="live-button">${en ? 'Sign in' : 'Войти'}</button>
      </div>
    </form>
    <div id="live-setup" hidden>
      <fieldset id="live-source">
        <legend>${en ? 'Broadcast source' : 'Источник эфира'}</legend>
        <div class="live-sources">
          <label><input type="radio" name="live-source" value="audio" checked> ${en ? 'Computer audio' : 'Звук компьютера'}</label>
          <label><input type="radio" name="live-source" value="daw"> ${en ? 'DAW / audio interface' : 'DAW / Ableton / аудиовход'}</label>
          <label><input type="radio" name="live-source" value="camera"> ${en ? 'Camera' : 'Камера'}</label>
          <label><input type="radio" name="live-source" value="screen"> ${en ? 'Screen' : 'Экран'}</label>
        </div>
      </fieldset>
      <p id="live-source-help" class="live-message"></p>
      <div id="live-daw-row" hidden>
        <label for="live-daw-device">${en ? 'Stereo input' : 'Стереовход'}</label>
        <div class="live-actions">
          <select id="live-daw-device"><option value="">${en ? 'Select an input' : 'Выбери аудиовход'}</option></select>
          <button id="live-daw-scan" type="button" class="live-button">${en ? 'Find audio inputs' : 'Найти аудиовходы'}</button>
        </div>
      </div>
      <div id="live-level-row" hidden>
        <label for="live-level">${en ? 'Input level' : 'Уровень входа'}</label>
        <meter id="live-level" min="-60" max="0" low="-45" high="-3" optimum="-12" value="-60"></meter>
        <span id="live-level-text">−60 dBFS</span>
        <p id="live-relay-info" class="live-message" role="status"></p>
      </div>
      <label id="live-screen-sound-row" hidden><input type="checkbox" id="live-screen-sound"> ${en ? 'Share screen audio' : 'Передавать звук экрана'}</label>
      <div class="live-actions">
        <button id="live-start" type="button" class="live-button live-primary">${en ? 'Go live publicly' : 'Начать публичный эфир'}</button>
        <button id="live-mic" type="button" class="live-button" hidden aria-pressed="false">${en ? 'Microphone' : 'Микрофон'}</button>
        <button id="live-stop" type="button" class="live-button live-primary" hidden>${en ? 'End broadcast' : 'Завершить эфир'}</button>
      </div>
    </div>
    <p id="live-host-message" class="live-message" role="status" hidden></p>
  </details>
  <noscript><p>${en ? 'Enable JavaScript to watch the broadcast.' : 'Чтобы смотреть эфир, включите JavaScript.'}</p></noscript>
</main>
<script type="module" src="/assets/live-room.js?v=5"></script>` };
}
