import { distributionLink, distributionMedia } from './distribution-links.js';

const root = document.querySelector('#calendar-workspace');
const sessionKey = 'll-admin-pw';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const zones = { msk: 'Europe/Moscow', bali: 'Asia/Makassar' };
const days = 86_400_000;
const localDay = (value, zone = zones.msk) => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parts = new Intl.DateTimeFormat('en', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(value));
  return ['year', 'month', 'day'].map(type => parts.find(p => p.type === type).value).join('-');
};
const plusDays = (value, count) => new Date(Date.parse(value) + count * days).toISOString().slice(0, 10);
const clock = (value, zone) => new Intl.DateTimeFormat('ru', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const dateLabel = value => new Intl.DateTimeFormat('ru', { timeZone: zones.msk, day: 'numeric', month: 'short' }).format(new Date(value));
const statusLabels = {
  listed: 'В журнале', planned: 'План', draft: 'Черновик', fact_checked: 'Проверено',
  approved: 'Согласовано', scheduled: 'В календаре', sending: 'Отправляется', published: 'Опубликовано',
  uncertain: 'Проверить доставку', blocked: 'Требуется решение', canceled: 'Отменено',
  waiting: 'После публикации', open: 'Открыта', done: 'Готово', unresolved: 'Не разрешено'
};
const channelLabel = channel => ({ journal: 'Журнал', telegram: 'Telegram', live: 'Эфир', internal: 'Редактура', vc: 'VC', linkedin: 'LinkedIn' }[channel] || channel);
const taskLabel = kind => ({ close: 'Проверка закрытия опроса', reveal: 'Раскрытие результата', resolve: 'Проверка прогноза', visual: 'Этап визуального эссе' }[kind] || kind);
const views = { queue: 'Отложенные сообщения', calendar: '4 недели', plan: '90 дней', series: 'Серии и сезоны', visual: 'Визуальные эссе', review: 'Ревизия' };
const query = new URLSearchParams(location.search);
let tab = Object.hasOwn(views, query.get('view')) ? query.get('view') : 'queue';
let password = sessionStorage.getItem(sessionKey) || '';
let start = query.get('start') || '';
let state, access, selected, selectedVersion, modal, focusBack;
const filters = { program: '', season: '', channel: '', status: '' };
const item = id => state.items.find(entry => entry.id === id);
const title = id => item(id)?.title || id || '';
const shiftDateTime = (value, zone = zones.msk) => value ? localDay(value, zone) + 'T' + clock(value, zone) : '';
const utc = local => local ? local + ':00+03:00' : null;
const lines = value => String(value || '').split('\n').map(line => line.trim()).filter(Boolean);
const splitIds = value => String(value || '').split(/[\s,]+/).filter(Boolean);

async function api({ action, endpoint = '', data } = {}) {
  const path = '/api/admin/editorial-calendar' + endpoint + (!action && !endpoint && start ? '?start=' + encodeURIComponent(start) : '');
  const response = await fetch(path, {
    method: action ? 'POST' : 'GET', cache: 'no-store',
    headers: { 'X-Admin-Password': password, 'Content-Type': 'application/json' },
    body: action ? JSON.stringify({ action, ...data }) : undefined
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Запрос не выполнен'), { status: response.status });
  return result;
}

function showLogin(message = '') {
  root.innerHTML = `<form class="cal-login">
    <label>Пароль редактора <input type="password" autocomplete="current-password" required></label>
    <button class="cal-primary">Войти</button>
    <p class="cal-error" role="alert">${escape(message)}</p>
  </form>`;
  root.querySelector('form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button');
    button.disabled = true;
    password = event.currentTarget.querySelector('input').value;
    await reload();
    if (password && state) sessionStorage.setItem(sessionKey, password);
  });
}

async function reload() {
  try {
    state = await api();
    start = state.start;
    render();
  } catch (error) {
    if (error.status === 401) {
      password = '';
      state = null;
      sessionStorage.removeItem(sessionKey);
    }
    showLogin(error.message);
  }
}

function options(rows, current, empty) {
  return (empty ? '<option value="">' + escape(empty) + '</option>' : '') +
    rows.map(([value, label]) => `<option value="${escape(value)}"${value === current ? ' selected' : ''}>${escape(label)}</option>`).join('');
}

function stateName(status) {
  return statusLabels[status] || status;
}

function matches(p) {
  const current = item(p.itemId);
  return (!filters.channel || p.channel === filters.channel) && (!filters.program || current?.program === filters.program) &&
    (!filters.season || current?.season === filters.season) && (!filters.status || p.status === filters.status);
}

function moment(time) {
  if (!time) return 'Без даты';
  return /^\d{4}-\d{2}-\d{2}$/.test(time) ? dateLabel(time) :
    `${dateLabel(time)} · ${clock(time, zones.msk)} МСК / ${clock(time, zones.bali)} Бали`;
}

function timeOnly(time) {
  return time?.includes('T') ? `${clock(time, zones.msk)} / ${clock(time, zones.bali)}` : '';
}

function safeHttps(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function link(raw, label) {
  const url = safeHttps(raw);
  return url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>` : '';
}

function row(p, showDate = true) {
  const current = item(p.itemId);
  const date = p.receipt?.publishedAt || p.targetAt || p.publishedAt;
  const name = current?.title || p.title;
  const isOverdue = date && Date.parse(date) < Date.parse(state.now) && !p.receipt && !p.publishedAt && !['published', 'canceled', 'sending'].includes(p.status);
  const subtitle = [showDate ? moment(date) : timeOnly(date), channelLabel(p.channel), p.locale?.toUpperCase()].filter(Boolean).join(' · ');
  const content = `<span class="cal-meta">${escape(current?.id || p.id)} · ${escape(subtitle)}</span><strong>${escape(name)}</strong>`;
  const label = `<span class="cal-state ${isOverdue || ['blocked', 'uncertain'].includes(p.status) ? 'cal-state-alert' : ''}">${escape(stateName(p.status))}${isOverdue ? ' · срок прошёл' : ''}</span>`;
  if (state.placements.some(entry => entry.id === p.id)) {
    return `<li class="cal-row"><button class="cal-row-action" data-placement="${escape(p.id)}">${content}</button>${label}</li>`;
  }
  return `<li class="cal-row"><div>${content}${p.evidence ? link(p.evidence, 'Источник публикации ↗') : ''}</div>${label}</li>`;
}

function taskRow(t) {
  return `<li class="cal-row"><button class="cal-row-action" data-task="${escape(t.id)}"><span class="cal-meta">${escape(t.itemId)} · ${escape(moment(t.dueAt))}</span><strong>${escape(t.kind === 'visual' ? t.criteria : taskLabel(t.kind))}</strong></button><span class="cal-state">${escape(stateName(t.status))}</span></li>`;
}

function reviewRow(review) {
  return `<li class="cal-row"><button class="cal-row-action" data-review="${escape(review.week)}"><span class="cal-meta">${escape(moment(review.dueAt))}</span><strong>Редакционная ревизия</strong></button><span class="cal-state">${review.at ? 'Записана' : 'К разбору'}</span></li>`;
}

function weeklyCalendar() {
  const shown = [...state.placements, ...state.historical.filter(p => p.status === 'published')].filter(matches);
  const first = start;
  const end = state.day28;
  const tasks = state.tasks.filter(t => matches(state.placements.find(p => p.id === t.placementId)));
  const ordered = [];
  for (let offset = 0; offset < 28; offset += 7) {
    const begins = plusDays(first, offset), ends = plusDays(begins, 6);
    const sections = [];
    for (let index = 0; index < 7; index++) {
      const date = plusDays(begins, index);
      const events = shown.filter(p => localDay(p.receipt?.publishedAt || p.publishedAt || p.targetAt) === date).sort((a,b) => (
        a.receipt?.publishedAt || a.publishedAt || a.targetAt
      ).localeCompare(b.receipt?.publishedAt || b.publishedAt || b.targetAt));
      const follow = tasks.filter(t => localDay(t.dueAt) === date);
      const weekly = state.reviews.find(r => localDay(r.dueAt) === date);
      if (!events.length && !follow.length && !weekly) continue;
      const weekday = new Intl.DateTimeFormat('ru', { weekday: 'long', timeZone: 'UTC' }).format(new Date(date));
      sections.push(`<div class="cal-day"><h3>${escape(dateLabel(date))}<span>${escape(weekday)}</span></h3><ul>${events.map(p => row(p, false)).join('')}${follow.map(taskRow).join('')}${weekly ? reviewRow(weekly) : ''}</ul></div>`);
    }
    ordered.push(`<section class="cal-band"><h2>${escape(dateLabel(begins))} — ${escape(dateLabel(ends))}</h2>${sections.join('') || '<p class="cal-empty">В этом интервале по выбранным фильтрам нет записей.</p>'}</section>`);
  }
  return `<p class="cal-meta cal-range">${escape(first)} — ${escape(end)} · МСК / Бали</p>${ordered.join('')}`;
}

function queue() {
  const waiting = state.placements.filter(p => p.channel === 'telegram' && !p.receipt && matches(p))
    .sort((a, b) => (a.targetAt || '9999').localeCompare(b.targetAt || '9999'));
  const sections = [
    ['Будущие выпуски', waiting.filter(p => p.targetAt && !['canceled', 'uncertain'].includes(p.status))],
    ['Без даты, отменённые и на сверке', waiting.filter(p => !p.targetAt || ['canceled', 'uncertain'].includes(p.status))]
  ];
  return sections.filter(([, rows]) => rows.length).map(([heading, rows]) =>
    `<section class="cal-band"><h2>${heading}</h2><ul>${rows.map(p => row(p)).join('')}</ul></section>`
  ).join('') || '<p class="cal-empty cal-band">Отложенных сообщений по выбранным фильтрам нет.</p>';
}

function plan() {
  const date = p => p.receipt?.publishedAt || p.publishedAt || p.targetAt;
  const slots = [...state.placements, ...state.historical.filter(p => p.status === 'published')].filter(matches)
    .filter(p => date(p) && localDay(date(p)) >= start && localDay(date(p)) <= state.day90)
    .sort((a,b) => date(a).localeCompare(date(b)));
  const blocks = [];
  for (let offset = 0; offset < 90; offset += 30) {
    const first = plusDays(start, offset), last = plusDays(first, 29);
    const range = slots.filter(p => localDay(date(p)) >= first && localDay(date(p)) <= last);
    const seasons = state.seasons.filter(season => season.start && season.start <= last && season.end >= first);
    blocks.push(`<section class="cal-band"><h2>${escape(dateLabel(first))} — ${escape(dateLabel(last))}</h2>
      <p class="cal-meta">${seasons.map(s => escape(s.id + ' / ' + s.title)).join(' · ')}</p>
      ${range.length ? '<ul>' + range.map(p => row(p)).join('') + '</ul>' : '<p class="cal-empty">Нет размещений по выбранным фильтрам.</p>'}</section>`);
  }
  return `<p class="cal-meta cal-range">${escape(start)} — ${escape(state.day90)} · плановые даты</p>${blocks.join('')}`;
}

function serialCard(entry) {
  const placements = state.placements.filter(p => p.itemId === entry.id);
  const historical = state.historical.filter(p => p.itemId === entry.id);
  const neighbors = [entry.arc?.previous && ['Предыдущий в сезоне', entry.arc.previous], entry.arc?.next && ['Следующий в сезоне', entry.arc.next],
    entry.series?.previous && ['Предыдущий в программе', entry.series.previous], entry.series?.next && ['Следующий в программе', entry.series.next]].filter(Boolean);
  return `<details class="cal-record" id="record-${escape(entry.id)}"><summary><span class="cal-meta">${escape(entry.id)} · ${escape(state.programs[entry.program])}${entry.issue && entry.issue !== entry.id ? ' · журнал № ' + escape(entry.issue) : ''}</span><strong>${escape(entry.title)}</strong></summary>
    <div class="cal-record-body">
      ${entry.narrative ? `<p>${escape(entry.narrative)}</p>` : ''}
      <p class="cal-meta">${escape(entry.owner)}${entry.roadmapTarget ? ' · исходный план ' + escape(entry.roadmapTarget) : ''}${entry.roadmap ? ' · ' + escape(entry.roadmap) : ''}</p>
      ${entry.locales ? `<p>${escape(stateName(entry.effectiveStatus))} · ${escape(entry.date)} · ${entry.locales.map(v => `<a href="${escape(v.path)}" target="_blank" rel="noopener">${escape(v.locale.toUpperCase())}</a>`).join(' / ')}</p>` : ''}
      ${neighbors.map(([label, id]) => `<div>${escape(label)} <button class="cal-inline" data-series-item="${escape(id)}">${escape(id)}</button></div>`).join('')}
      ${entry.canonicalIds?.length ? `<div>Связанные выпуски ${entry.canonicalIds.map(id => `<button class="cal-inline" data-series-item="${escape(id)}">${escape(id)}</button>`).join(' · ')}</div>` : ''}
      ${placements.length || historical.length ? `<ul>${[...placements, ...historical].map(p => row(p)).join('')}</ul>` : '<p class="cal-meta">Без размещения в календаре.</p>'}
      <button data-new-placement="${escape(entry.id)}">Добавить размещение</button>
    </div></details>`;
}

function series() {
  const entries = state.items.filter(entry => (!filters.program || entry.program === filters.program) && (!filters.season || entry.season === filters.season));
  const groups = filters.season ? state.seasons.filter(s => s.id === filters.season).map(s => [s.title, entries]) :
    Object.entries(state.programs).map(([id, name]) => [name, entries.filter(entry => entry.program === id)]);
  const seasons = state.seasons.map(s => `<button data-season="${escape(s.id)}" aria-pressed="${s.id === filters.season}"><b>${escape(s.id)}</b> ${escape(s.title)}</button>`).join('');
  const archive = state.historical.filter(p => !p.itemId && matches(p));
  return `<div class="cal-seasons" aria-label="Фильтр сезонов">${seasons}</div>
    ${groups.filter(([,records]) => records.length).map(([name, records]) => `<section class="cal-band"><h2>${escape(name)}</h2>${records.map(serialCard).join('')}</section>`).join('')}
    ${archive.length ? `<section class="cal-band"><h2>Кампании продуктов и лаборатории</h2><ul>${archive.map(p => row(p)).join('')}</ul></section>` : ''}`;
}

function visual() {
  return state.items.filter(v => v.kind === 'visual').map(v => {
    const slot = state.placements.find(p => p.itemId === v.id);
    return `<section class="cal-band cal-visual"><div><span class="cal-meta">${escape(v.id)} · ${escape(state.programs[v.program])}</span><h2>${escape(v.title)}</h2>
      <p>${escape(v.narrative)}</p>${slot ? '<ul>' + row(slot) + '</ul>' : ''}</div>
      <dl><dt>Интерактив</dt><dd>${escape(v.visual?.interaction || 'Определяется в брифе')}</dd>
      <dt>Условие выпуска</dt><dd>${escape(v.visual?.gate || 'Согласование исследования и прав')}</dd>
      <dt>Производство</dt><dd>${escape(v.visual?.method || '')}</dd>
      <dt>Материалы серии</dt><dd>${(v.canonicalIds || []).map(id => `<button class="cal-inline" data-series-item="${escape(id)}">${escape(id)}</button>`).join(' · ')}</dd>
      <dt>Этапы и сроки</dt><dd><ul>${state.tasks.filter(t => t.itemId === v.id && t.kind === 'visual').map(taskRow).join('')}</ul></dd></dl></section>`;
  }).join('');
}

function review() {
  const open = state.tasks.filter(t => ['open', 'waiting', 'unresolved'].includes(t.status))
    .sort((a, b) => (a.dueAt || '\uffff').localeCompare(b.dueAt || '\uffff'));
  const placements = state.placements.filter(p => p.receipt && p.channel === 'telegram');
  const web = state.analytics.map(window => {
    const observed = window.posts.filter(p => p.events);
    return `<li><strong>${window.hours === 24 ? '24 ч' : window.hours / 24 + ' дн.'}</strong> · ${observed.length ? observed.map(p => {
      const e = p.events;
      return `${escape(p.id)} — переходы ${(e.article_view || 0) + (e.site_view || 0)}, дочитывания ${e.engaged_read || 0}, скачивания ${e.download || 0}`;
    }).join('<br>') : 'нет измерений по размещениям календаря'}</li>`;
  }).join('');
  return `<div class="cal-review-grid">
    <section class="cal-band"><h2>Открытые вопросы</h2><p class="cal-meta">Просрочено: ${state.overdue}</p><ul>${open.map(taskRow).join('')}</ul></section>
    <section class="cal-band"><h2>Аналитика</h2><p>${link('https://leimanlab.com/seo-radar', 'SEO Radar ↗')} · ${link('https://leimanlab.com/analytics', 'Статистика сайта ↗')}</p>
      <h3>Переходы на сайт</h3><ul class="cal-metrics">${web}</ul>
      <h3>Наблюдения Telegram</h3>
      ${placements.length ? `<ul class="cal-metrics">${placements.map(p => {
        const reports = state.observations.filter(o => o.placementId === p.id);
        return `<li><button class="cal-inline" data-observation="${escape(p.id)}">${escape(p.id)}</button>
          <span>${reports.map(o => `${o.hours} ч: ${Object.entries(o.metrics).map(([key,value]) => escape(metricLabels[key]) + ' ' + value).join(', ')} · ${escape(o.source)}`).join('<br>') || ' · нет наблюдений'}</span></li>`;
      }).join('')}</ul>` : '<p>Подтверждённых Telegram-выпусков календаря пока нет.</p>'}</section>
    </div><section class="cal-band"><h2>Разборы по неделям</h2><ul>${state.reviews.map(reviewRow).join('')}</ul></section>`;
}

function render() {
  if (modal?.open) modal.close();
  const showFilters = ['queue', 'calendar', 'plan', 'series'].includes(tab);
  root.innerHTML = `<div class="cal-toolbar"><nav aria-label="Виды календаря">
    ${Object.entries(views).map(([id, name]) => `<button data-tab="${id}" aria-pressed="${tab === id}">${name}</button>`).join('')}</nav>
    <div class="cal-utility"><button data-new-item>Новый выпуск</button><button data-access>Права Telegram</button><button data-signout>Выйти</button></div>
    </div>
    <div class="cal-settings">
      ${['calendar', 'plan', 'review'].includes(tab) ? `<label>Начало периода<input type="date" value="${escape(start)}" data-start></label>` : ''}
      ${showFilters ? `<label>Программа<select data-filter="program">${options(Object.entries(state.programs), filters.program, 'Все программы')}</select></label>
      <label>Сезон<select data-filter="season">${options(state.seasons.map(s => [s.id,s.title]), filters.season, 'Все сезоны')}</select></label>` : ''}
      ${['calendar', 'plan'].includes(tab) ? `<label>Канал<select data-filter="channel">${options(state.channels.map(value => [value,channelLabel(value)]), filters.channel, 'Все каналы')}</select></label>` : ''}
      ${showFilters && tab !== 'series' ? `<label>Статус<select data-filter="status">${options(Object.entries(statusLabels), filters.status, 'Все статусы')}</select></label>` : ''}
      <p class="cal-meta cal-sending">${state.enabled ? 'Автоотправка требует согласования каждого слота' : 'Автоотправка отключена'}</p>
    </div>
    <p id="cal-notice" role="status" class="cal-notice"></p>
    <div id="cal-view">${({ queue, calendar: weeklyCalendar, plan, series, visual, review }[tab])()}</div>
    <dialog aria-labelledby="cal-modal-title"></dialog>`;
  modal = root.querySelector('dialog');
  modal.addEventListener('close', () => focusBack?.focus());
  const locationQuery = new URLSearchParams({ view: tab, start });
  history.replaceState(null, '', '?' + locationQuery);
}

function showDialog(heading, html) {
  if (!modal.open) focusBack = document.activeElement;
  modal.innerHTML = `<div class="cal-dialog-header"><h2 id="cal-modal-title">${escape(heading)}</h2><form method="dialog"><button aria-label="Закрыть">×</button></form></div>
    <div class="cal-dialog-content">${html}<p class="cal-error" role="alert"></p></div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}

function input(name, label, value = '', type = 'text', extra = '') {
  return `<label>${escape(label)}<input name="${name}" type="${type}" value="${escape(value)}" ${extra}></label>`;
}

function area(name, label, value = '', rows = 3, extra = '') {
  return `<label>${escape(label)}<textarea name="${name}" rows="${rows}" ${extra}>${escape(value)}</textarea></label>`;
}

function select(name, label, values, current, empty) {
  return `<label>${escape(label)}<select name="${name}">${options(values, current, empty)}</select></label>`;
}

function mediaPreview(media) {
  const url = safeHttps(media?.url);
  if (!url) return '';
  const name = escape(media.description);
  if (media.kind === 'image') return `<img src="${escape(url)}" alt="${name}" referrerpolicy="no-referrer">`;
  if (media.kind === 'audio' || media.kind === 'video') return `<${media.kind} controls preload="none" aria-label="${name}" src="${escape(url)}"></${media.kind}>`;
  return '';
}

function telegramPreview(p, withMedia = false) {
  const poll = p.poll;
  const previewCopy = poll ? [poll.question, poll.description].filter(Boolean).join('\n\n') : p.copy;
  const description = poll?.preformatted && previewCopy.includes(poll.preformatted)
    ? escape(previewCopy).replace(escape(poll.preformatted), `<kbd>${escape(poll.preformatted)}</kbd>`)
    : escape(previewCopy || '');
  return `<article class="cal-preview">
    ${withMedia ? mediaPreview(p.media) : ''}
    <div class="cal-preview-text">${description || '<span class="cal-meta">Введите текст публикации.</span>'}</div>
    ${poll ? `<ol>${poll.options.map((option, index) => `<li>${escape(option)}${index === poll.correctIndex ? ' ✓' : ''}</li>`).join('')}</ol>
    ${poll.explanation ? `<p>${escape(poll.explanation)}</p>` : ''}
    <p class="cal-meta">${poll.correctIndex == null ? 'Анонимный опрос' : 'Квиз'}${poll.closeAt ? ' · закрытие ' + escape(moment(poll.closeAt)) : ''}</p>` : ''}
    ${p.link ? '<p>' + link(p.link, 'Каноническая ссылка с UTM ↗') + '</p>' : ''}
    ${p.link && p.path?.includes('/articles/') ? '<p class="cal-meta">При публикации Telegram запросит OG-карточку статьи.</p>' : ''}</article>`;
}

function placementEditor(p, itemId) {
  const entry = item(p?.itemId || itemId);
  const poll = p?.poll;
  const type = poll ? (poll.correctIndex == null ? 'poll' : 'quiz') : p?.media?.kind || 'text';
  const immutable = p && ['published', 'sending', 'uncertain', 'canceled'].includes(p.status);
  const titleText = p ? entry.title : 'Новое размещение';
  const history = p?.channel === 'telegram' && p.verifyHistory ? '<p class="cal-callout">До согласования сверить историю Telegram и внести фактический выпуск, если он уже вышел.</p>' : '';
  const dependencies = p?.dependsOn?.length ? `<p>Зависит от ${p.dependsOn.map(id => `<button class="cal-inline" data-placement="${escape(id)}">${escape(id)}</button>`).join(' · ')}</p>` : '';
  selected = p?.id || null;
  selectedVersion = p?.version;
  const meta = p ? `<p class="cal-meta">${escape(p.id)} · ${escape(channelLabel(p.channel))} · ${escape(stateName(p.status))}</p>
    ${p.targetAt ? `<p>План ${escape(moment(p.targetAt))}${p.permit ? ' · согласована автоотправка' : ''}</p>` : ''}
    ${p.receipt ? `<p>Факт ${escape(moment(p.receipt.publishedAt))} · ${link(p.receipt.evidence, 'Подтверждение ↗')}</p>` : ''}
    ${p.failure ? `<p class="cal-callout">${escape(p.failure)}</p>` : ''}${p.note ? `<p>${escape(p.note)}</p>` : ''}
    ${p.historyEvidence ? `<p>История канала · ${escape(p.historyEvidence)}</p>` : ''}
    ${p.factCheck ? `<p>Проверка · ${escape(p.factCheck.note)}</p>` : ''}${p.approval ? `<p>Согласование · ${escape(p.approval.note)}</p>` : ''}` : '';
  showDialog(titleText, `${meta}${history}${dependencies}
    ${p?.channel === 'telegram' ? `<section><h3>Предпросмотр Telegram</h3><div id="cal-preview">${telegramPreview(p, true)}</div></section>` : ''}
    ${p ? controls(p) : ''}
    ${immutable ? '' : `<form data-form="${p ? 'edit' : 'create_placement'}" class="cal-form" data-item="${escape(entry.id)}">
      <h3>${p ? 'Редактировать или перенести' : escape(entry.title)}</h3>
      <div class="cal-fields">${p ? '' : input('id', 'ID размещения', '', 'text', 'required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="60"')}
      ${p ? '' : select('channel', 'Канал', state.channels.map(c => [c,channelLabel(c)]), 'telegram')}
      ${p ? '' : select('locale', 'Язык', ['ru','en','es','pt-br','ja','hi','id'].map(c => [c,c.toUpperCase()]), 'ru')}
      ${input('targetAt', 'План, МСК', shiftDateTime(p?.targetAt), 'datetime-local')}
      ${input('path', 'Путь к канонической странице', p?.path || '', 'text', 'placeholder="/articles/…"')}
      ${input('campaign', 'Код кампании UTM', p?.campaign || '')}
      ${select('type', 'Формат', [['text','Текст'],['poll','Опрос'],['quiz','Квиз'],['image','Изображение'],['audio','Аудио'],['video','Видео']], type)}
      </div>
      ${area('copy', 'Текст или подпись', p?.copy, 7)}
      <details ${poll ? 'open' : ''}><summary>Опрос и квиз</summary>
        ${area('question', 'Вопрос', poll?.question, 2, 'maxlength="300"')}
        ${area('pollDescription', 'Контекст опроса', poll?.description, 3, 'maxlength="1024"')}
        ${area('preformatted', 'Моноширинный фрагмент из контекста', poll?.preformatted)}
        ${area('options', 'Варианты по одному на строку', poll?.options?.join('\n'), 4)}
        ${input('correctIndex', 'Номер правильного варианта, начиная с 1', poll?.correctIndex == null ? '' : poll.correctIndex + 1, 'number', 'min="1" max="12"')}
        ${area('explanation', 'Объяснение квиза', poll?.explanation, 2, 'maxlength="200"')}
        ${input('closeAt', 'Закрытие опроса, МСК', shiftDateTime(poll?.closeAt), 'datetime-local')}
      </details>
      <details ${p?.media ? 'open' : ''}><summary>Изображение, аудио, видео</summary>
        ${input('mediaUrl', 'Публичная HTTPS-ссылка на файл', p?.media?.url, 'url')}
        ${input('mediaDescription', 'Описание файла для редактора', p?.media?.description)}
        ${input('rights', 'Источник и права на материал', p?.media?.rights)}
      </details>
      <details><summary>Зависимости и источники</summary>
        ${input('replyTo', 'ID исходного сообщения для ответа', p?.replyTo)}
        ${input('dependsOn', 'ID предшествующих размещений через запятую', p?.dependsOn?.join(', '))}
        ${area('source', 'Источники, ограничения и права', p?.source)}
      </details>
      ${p ? '' : '<div id="cal-preview"></div>'}
      <div class="cal-actions"><button class="cal-primary">Сохранить черновик</button><button type="button" data-preview-media>Обновить предпросмотр</button></div>
      ${p?.approval ? '<p>Сохранение сбросит согласование и расписание.</p>' : ''}
    </form>`}`);
}

const metricLabels = { views: 'просмотры', reactions: 'реакции', forwards: 'пересылки', comments: 'комментарии', votes: 'голоса' };

function controls(p) {
  const actions = [];
  if (['planned', 'draft', 'blocked'].includes(p.status)) {
    if (p.verifyHistory) actions.push(['reconcile', 'История сверена']);
    else actions.push(['fact_check', 'Зафиксировать проверку']);
  }
  if (p.status === 'fact_checked') actions.push(['approve', 'Согласовать']);
  if (p.status === 'approved') actions.push(['schedule', 'Поставить в календарь']);
  if (!['published', 'sending', 'uncertain', 'canceled'].includes(p.status)) actions.push(['cancel', 'Отменить выпуск']);
  if (p.status === 'canceled') actions.push(['reopen', 'Вернуть в черновик']);
  if (!['published', 'sending'].includes(p.status)) actions.push(['receipt', 'Подтвердить фактический выпуск']);
  return `<div class="cal-actions">${actions.map(([value,label]) => `<button data-workflow="${value}">${label}</button>`).join('')}
    ${p.channel === 'telegram' ? '<button data-export>Скачать черновик и параметры Telegram</button>' : ''}</div><div id="cal-workflow"></div>`;
}

function workflow(action) {
  const p = state.placements.find(p => p.id === selected);
  const target = modal.querySelector('#cal-workflow');
  let fields = area('note', { reconcile: 'Как проверена история канала', fact_check: 'Источники, права и ограничения',
    approve: 'Согласование текста и критериев', cancel: 'Причина отмены', reopen: 'Причина возврата' }[action] || 'Примечание', '', 3, 'required');
  if (action === 'approve' || action === 'reconcile') {
    fields += `<label class="cal-check"><input type="checkbox" name="confirmed" required> ${action === 'approve' ? 'Владелец согласовал этот материал' : 'История проверена, повторной публикации нет'}</label>`;
  }
  if (action === 'schedule') {
    fields = `<p>Слот ${escape(moment(p.targetAt))}. По умолчанию размещение ставится в календарь для ручного выпуска.</p>`;
    if (p.channel === 'telegram' && state.enabled) {
      fields += access?.canPost ? `<label class="cal-check"><input type="checkbox" name="auto"> Владелец подтверждает время и отправку через @${escape(access.bot)} в @${escape(access.channel)}</label>`
        : '<button type="button" data-access>Проверить отправителя перед согласованием автоотправки</button>';
    }
  }
  if (action === 'receipt') {
    fields = `${input('evidence', 'Фактический URL публикации', '', 'url', 'required')}
      ${input('publishedAt', 'Фактическое время, МСК', '', 'datetime-local', 'required')}
      ${p.link ? '<label class="cal-check"><input type="checkbox" name="tagged"> Ссылка в исходной публикации содержит все четыре UTM этого размещения</label>' : ''}`;
  }
  target.innerHTML = `<form data-form="${action}" class="cal-form cal-action-form">${fields}<button class="cal-primary">Подтвердить</button></form>`;
  target.querySelector('input, textarea, button')?.focus();
}

function newItem() {
  showDialog('Новый выпуск', `<form data-form="create_item" class="cal-form">
    <div class="cal-fields">
    ${input('id', 'Постоянный ID', '', 'text', 'required pattern="[A-Z0-9]+(-[A-Z0-9]+)*"')}
    ${select('kind', 'Тип выпуска', [['article','Статья'],['episode','Эпизод'],['visual','Визуальное эссе'],['experiment','Эксперимент'],['live','Эфир'],['checkpoint','Проверка']], 'episode')}
    ${select('program', 'Исследовательская программа', Object.entries(state.programs), 'future')}
    ${select('season', 'Сезон', state.seasons.map(s => [s.id,s.id + ' / ' + s.title]), filters.season, 'Вне сезона')}
    ${input('title', 'Заголовок', '', 'text', 'required maxlength="180"')}
    ${input('owner', 'Ответственный', 'Лев Лейман', 'text', 'required')}
    ${input('format', 'Формат серии', '', 'text')}
    ${input('canonicalIds', 'ID связанных выпусков')}
    </div>
    ${area('narrative','Вопрос и место в общем нарративе','',3,'required')}
    <details><summary>Раскрытие результата или проверка прогноза</summary>
      ${select('followKind','Задача',[['reveal','Раскрытие результата'],['resolve','Проверка прогноза']],'','Без задачи')}
      ${select('followChannel','Канал выпуска',state.channels.map(c=>[c,channelLabel(c)]),'telegram')}
      ${input('dueAt','Срок, МСК','','datetime-local')}${input('releaseId','ID выпуска с результатами')}
      ${area('criteria','Критерии и источники')}
    </details>
    <button class="cal-primary">Создать выпуск</button>
  </form>`);
}

function taskEditor(t) {
  showDialog(taskLabel(t.kind), `<p class="cal-meta">${escape(t.itemId)} · ${escape(moment(t.dueAt))} · ${escape(stateName(t.status))}</p>
    <p>${escape(t.criteria)}</p><p>Ответственный · ${escape(t.owner)}</p>
    ${t.releaseId ? `<button class="cal-inline" data-series-item="${escape(t.releaseId)}">${escape(title(t.releaseId))}</button>` : ''}
    ${t.observation ? `<p>${escape(t.observation)}</p>` : ''}
    ${['open','unresolved'].includes(t.status) ? `<form data-form="task" data-id="${escape(t.id)}" class="cal-form">
      ${select('status','Решение',[['done','Готово'],['unresolved','Остаётся неразрешённым'],['canceled','Отменено']], 'done')}
      ${area('observation','Результат, ограничения и подтверждение','',4,'required')}
      <button class="cal-primary">Записать</button></form>` : ''}`);
}

function weekEditor(week) {
  const r = state.reviews.find(r => r.week === week);
  const end = plusDays(week, 6);
  const inWeek = date => date && localDay(date) >= week && localDay(date) <= end;
  const issues = state.placements.filter(p => inWeek(p.targetAt));
  const published = state.placements.filter(p => p.receipt && inWeek(p.receipt.publishedAt));
  const tasks = state.tasks.filter(t => inWeek(t.dueAt));
  const observations = state.observations.filter(o => published.some(p => p.id === o.placementId));
  showDialog('Редакционная ревизия', `<p class="cal-meta">${escape(dateLabel(week))} — ${escape(dateLabel(end))}</p>
    <p>По плану ${issues.length} · вышло ${published.length} · к проверке ${tasks.filter(t => t.status !== 'done').length} · замеров Telegram ${observations.length}</p>
    ${tasks.length ? '<ul>' + tasks.map(taskRow).join('') + '</ul>' : ''}
    ${published.length ? '<ul>' + published.map(p => row(p)).join('') + '</ul>' : ''}
    <form data-form="review" data-week="${escape(r.week)}" data-version="${r.version || 0}" class="cal-form">
    ${area('decisions','Форматы, качество отклика, трудозатраты, коррекции и следующий выпуск',r.decisions || '',6,'required maxlength="3500"')}
    <button class="cal-primary">Сохранить решения</button></form>`);
}

function observationForm(id) {
  showDialog('Агрегаты Telegram', `<p class="cal-meta">${escape(id)}</p>
    <form data-form="observation" data-id="${escape(id)}" class="cal-form">
    <div class="cal-fields">${select('hours','Окно',[['24','24 ч'],['168','7 дней'],['720','30 дней']],'24')}
    ${input('observedAt','Фактическое время наблюдения, МСК','','datetime-local','required')}
    ${Object.entries(metricLabels).map(([key,label]) => input(key,label,'','number','min="0"')).join('')}</div>
    ${input('source','Источник наблюдения','','text','required')}
    <button class="cal-primary">Зафиксировать</button></form>`);
}

function formPlacement(form, values) {
  const p = state.placements.find(p => p.id === selected);
  const id = p?.id || values.id, channel = p?.channel || values.channel;
  const type = values.type;
  const choice = values.correctIndex ? Number(values.correctIndex) - 1 : null;
  const poll = ['poll','quiz'].includes(type) ? {
    question: values.question, options: lines(values.options), description: values.pollDescription, preformatted: values.preformatted,
    correctIndex: type === 'quiz' ? choice : null, explanation: type === 'quiz' ? values.explanation : '', closeAt: utc(values.closeAt)
  } : null;
  const media = ['image','audio','video'].includes(type) ? { kind: type, url: values.mediaUrl, description: values.mediaDescription, rights: values.rights } : null;
  let linkValue = null;
  try {
    if (values.path && id && Object.hasOwn(distributionMedia,channel)) {
      linkValue = distributionLink(values.path, channel, values.campaign || values.path.split('/').at(-1) || id, id);
    }
  } catch {}
  return {
    id, channel, locale: p?.locale || values.locale, itemId: form.dataset.item, path: values.path,
    campaign: values.campaign, targetAt: utc(values.targetAt), copy: values.copy, poll, media, source: values.source,
    replyTo: values.replyTo, dependsOn: splitIds(values.dependsOn), link: linkValue
  };
}

function snapshotPreview(withMedia = false) {
  const form = modal.querySelector('[data-form="edit"],[data-form="create_placement"]');
  const preview = modal.querySelector('#cal-preview');
  if (!form || !preview) return;
  const p = formPlacement(form, Object.fromEntries(new FormData(form)));
  if (p.channel === 'telegram') preview.innerHTML = telegramPreview(p, withMedia);
  else preview.replaceChildren();
}

function exportPlacement(p) {
  const filename = p.id + '.json';
  const text = [p.copy,p.link].filter(Boolean).join('\n\n');
  const data = {
    id: p.id, episode: p.itemId, targetAt: p.targetAt, timezone: zones.msk, destination: 'Проверить канал перед ручным выпуском',
    copy: text, poll: p.poll, media: p.media, replyToPlacement: p.replyTo,
    owner: item(p.itemId).owner, notes: item(p.itemId).narrative, source: p.source, dependsOn: p.dependsOn,
    followUp: state.tasks.filter(t => t.placementId === p.id)
  };
  const href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function showSeriesItem(id) {
  if (modal.open) modal.close();
  filters.program = '';
  filters.season = '';
  tab = 'series';
  render();
  const target = document.getElementById('record-' + id);
  if (target) {
    target.open = true;
    target.scrollIntoView({ block: 'start' });
    target.querySelector('summary').focus({ preventScroll: true });
  }
}

root.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button || !state) return;
  const dataset = button.dataset;
  if (dataset.tab) {
    tab = dataset.tab;
    if (tab === 'queue') filters.channel = '';
    render();
    root.querySelector('[data-tab="' + tab + '"]').focus();
  }
  if (dataset.placement) placementEditor(state.placements.find(p => p.id === dataset.placement));
  if (dataset.task) taskEditor(state.tasks.find(t => t.id === dataset.task));
  if (dataset.review) weekEditor(dataset.review);
  if (dataset.observation) observationForm(dataset.observation);
  if (dataset.season) { filters.season = filters.season === dataset.season ? '' : dataset.season; render(); }
  if (dataset.seriesItem) showSeriesItem(dataset.seriesItem);
  if ('newItem' in dataset) newItem();
  if ('newPlacement' in dataset) placementEditor(null, dataset.newPlacement);
  if (dataset.workflow) workflow(dataset.workflow);
  if ('previewMedia' in dataset) snapshotPreview(true);
  if ('export' in dataset) exportPlacement(state.placements.find(p => p.id === selected));
  if ('signout' in dataset) { sessionStorage.removeItem(sessionKey); password = ''; state = null; access = null; showLogin(); }
  if ('access' in dataset) {
    const workflowOpen = button.closest('#cal-workflow');
    button.disabled = true;
    try {
      access = await api({ endpoint: '/telegram' });
      const result = access.configured ? `@${access.bot || '—'} · ${access.channel ? '@' + access.channel : 'канал без публичного имени'} · ${access.canPost ? 'право публикации подтверждено' : 'право публикации не подтверждено'}` : 'Telegram для journal-web не настроен.';
      if (workflowOpen && access.canPost) workflow('schedule');
      else if (workflowOpen) modal.querySelector('.cal-error').textContent = result;
      else showDialog('Права Telegram', `<p>${escape(result)}</p><p>${state.enabled ? 'Автоотправка требует согласования каждого слота.' : 'Автоотправка отключена.'}</p><p>${link('https://adepts-editorial-production.up.railway.app/calendar', 'Историческая очередь Adepts Editorial ↗')}</p>`);
    } catch (error) {
      if (workflowOpen) modal.querySelector('.cal-error').textContent = error.message;
      else showDialog('Права Telegram', `<p>${escape(error.message)}</p>`);
    } finally { button.disabled = false; }
  }
});

root.addEventListener('input', event => {
  if (event.target.closest('[data-form="edit"],[data-form="create_placement"]')) snapshotPreview();
});

root.addEventListener('change', event => {
  const { filter } = event.target.dataset;
  if (filter) { filters[filter] = event.target.value; render(); root.querySelector('[data-filter="' + filter + '"]').focus(); }
  if ('start' in event.target.dataset && event.target.value) { start = event.target.value; reload(); }
});

root.addEventListener('submit', async event => {
  const form = event.target, action = form.dataset.form;
  if (!action) return;
  event.preventDefault();
  const button = form.querySelector('button.cal-primary');
  button.disabled = true;
  const values = Object.fromEntries(new FormData(form));
  let data = { ...values, id: selected, version: selectedVersion };
  if (['edit','create_placement'].includes(action)) {
    data = { ...formPlacement(form, values), version: selectedVersion };
    if (values.type === 'quiz' && data.poll.correctIndex === null) {
      modal.querySelector('.cal-error').textContent = 'Укажите номер правильного ответа.';
      button.disabled = false;
      return;
    }
  }
  if (['approve', 'reconcile', 'schedule'].includes(action)) {
    data = { ...data, checked: values.confirmed === 'on', confirmed: values.confirmed === 'on' || values.auto === 'on',
      auto: values.auto === 'on', botId: access?.botId, chatId: access?.chatId };
  }
  if (action === 'receipt') data = { ...data, tagged: values.tagged === 'on', publishedAt: utc(values.publishedAt) };
  if (action === 'task') data = { ...data, id: form.dataset.id };
  if (action === 'review') data = { ...data, week: form.dataset.week, version: Number(form.dataset.version) };
  if (action === 'observation') data = { ...data, id: form.dataset.id, observedAt: utc(values.observedAt), hours: Number(values.hours),
    metrics: Object.fromEntries(Object.keys(metricLabels).filter(k => values[k] !== '').map(k => [k, Number(values[k])])) };
  if (action === 'create_item') data = { ...values, canonicalIds: splitIds(values.canonicalIds), followUp: values.followKind ? {
    kind: values.followKind, channel: values.followChannel, dueAt: utc(values.dueAt), releaseId: values.releaseId, criteria: values.criteria
  } : null };
  try {
    const result = await api({ action, data });
    await reload();
    if (!state) return;
    const p = state.placements.find(entry => entry.id === result.record.id);
    if (p) placementEditor(p);
    else if (action === 'create_item') placementEditor(null, result.record.id);
    else root.querySelector('#cal-notice').textContent = 'Запись сохранена.';
  } catch (error) {
    modal.querySelector('.cal-error').textContent = error.message;
  } finally { button.disabled = false; }
});

if (password) reload();
else showLogin();
