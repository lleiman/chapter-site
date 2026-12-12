import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { distributionLink, distributionMedia, distributionOrigin, placementKey } from './public/assets/distribution-links.js';

const seed = JSON.parse(readFileSync(new URL('./docs/editorial-calendar-seed.json', import.meta.url)));
const hour = 3_600_000;
const day = 24 * hour;
const slotWindow = 20 * 60_000;
const visualStages = [
  ['brief', 23, 'Бриф, вопрос и измеряемый результат'],
  ['data', 19, 'Данные, источники, права и границы вывода'],
  ['prototype', 13, 'Прототип исследовательского взаимодействия'],
  ['accessibility', 7, 'Мобильный, клавиатурный и текстовый варианты'],
  ['editorial', 3, 'Научная и редакционная проверка RU/EN'],
  ['kit', -4, 'Решение по Research Kit, версии и сопровождению']
];
const seedOrder = new Map();
for (const position of seed.placements) {
  if (!seedOrder.has(position.itemId) && position.targetAt) seedOrder.set(position.itemId, position.targetAt);
}
const deliveryTimeout = 30_000;
const channels = ['journal', 'live', 'internal', ...Object.keys(distributionMedia)];
const mutable = new Set(['planned', 'draft', 'fact_checked', 'approved', 'scheduled', 'blocked', 'canceled']);
const has = (object, key) => Object.hasOwn(object, key);
const list = value => Array.isArray(value) ? value : [];
const byId = (items, id) => items.find(item => item.id === id);
const iso = time => new Date(time).toISOString();
const deliveryKey = p => JSON.stringify([
  p.channel, p.locale, p.path || null, p.poll ? null : p.copy?.trim().replace(/\s+/g, ' '),
  p.poll?.question, p.poll?.options, p.media?.kind, p.media?.url
]);

export class CalendarError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function requireThat(ok, message, status) {
  if (!ok) throw new CalendarError(message, status);
}

function str(raw, max, name, required = false) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  requireThat((value || !required) && value.length <= max, 'Проверьте поле «' + name + '» (до ' + max + ' знаков)');
  return value;
}

function dateTime(value, name, required = false) {
  if (!value && !required) return null;
  requireThat(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{3})?)?(Z|[+-]\d{2}:\d{2})$/.test(value) &&
    validDay(value.slice(0, 10)) && Number.isFinite(Date.parse(value)), 'Укажите дату и часовой пояс для «' + name + '»');
  return iso(Date.parse(value));
}

function validDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && iso(Date.parse(value)).slice(0, 10) === value;
}

function https(raw, name) {
  let url;
  try { url = new URL(str(raw, 1800, name, true)); } catch {}
  requireThat(url?.protocol === 'https:' && !url.username && !url.password, 'Укажите HTTPS для «' + name + '»');
  return url;
}

function publicTelegramReceipt(raw) {
  const url = https(raw, 'ссылка на сообщение');
  const match = url.pathname.match(/^\/(?:s\/)?([a-zA-Z0-9_]+)\/(\d+)\/?$/);
  requireThat(url.host === 't.me' && match && Number.isSafeInteger(Number(match[2])) && Number(match[2]) > 0,
    'Нужна ссылка на конкретное сообщение публичного Telegram-канала');
  const channel = match[1].toLowerCase();
  const messageId = Number(match[2]);
  return { provider: 'manual', messageId, channel, evidence: 'https://t.me/' + channel + '/' + messageId };
}

function normalizePoll(raw) {
  if (!raw) return null;
  const question = str(raw.question, 300, 'вопрос', true);
  const options = list(raw.options).map(option => str(option, 100, 'вариант', true));
  requireThat(options.length >= 2 && options.length <= 12 && new Set(options.map(x => x.toLowerCase())).size === options.length,
    'Нужны 2–12 разных вариантов');
  const correctIndex = raw.correctIndex ?? null;
  requireThat(correctIndex === null || (Number.isInteger(correctIndex) && correctIndex >= 0 && correctIndex < options.length),
    'Выберите правильный вариант квиза');
  const description = str(raw.description, 1024, 'контекст опроса');
  const preformatted = str(raw.preformatted, 1024, 'моноширинный фрагмент');
  requireThat(!preformatted || description.includes(preformatted), 'Моноширинный фрагмент должен совпадать с частью контекста');
  const explanation = str(raw.explanation, 200, 'объяснение');
  requireThat((!explanation || correctIndex !== null) && explanation.split('\n').length <= 3, 'Пояснение допустимо только в квизе, до трёх строк');
  return { question, options, correctIndex, description, preformatted, explanation, closeAt: dateTime(raw.closeAt, 'закрытие опроса') };
}

function normalizeMedia(raw) {
  if (!raw) return null;
  requireThat(['image', 'audio', 'video'].includes(raw.kind), 'Укажите тип медиа');
  return {
    kind: raw.kind, url: https(raw.url, 'ссылка на медиа').href,
    description: str(raw.description, 400, 'описание медиа', true),
    rights: str(raw.rights, 500, 'источник и права на медиа', true)
  };
}

function checkGraph(placements) {
  const ids = new Map(placements.map(placement => [placement.id, placement]));
  const seen = new Set(), stack = new Set();
  function visit(id) {
    requireThat(ids.has(id) && !stack.has(id), 'Неизвестная или циклическая зависимость: ' + id);
    if (seen.has(id)) return;
    stack.add(id);
    const position = ids.get(id);
    for (const dependency of position.dependsOn || []) visit(dependency);
    stack.delete(id);
    seen.add(id);
  }
  for (const id of ids.keys()) visit(id);
}

function monday(time) {
  const offset = time + 3 * hour;
  return iso(Math.floor(offset / day) * day - ((new Date(offset).getUTCDay() + 6) % 7) * day).slice(0, 10);
}

function reviewWeek(time) {
  const today = monday(time);
  return time < Date.parse(seed.seasons[0].start) ? seed.seasons[0].start : today;
}

function safeSnapshot(directory, file, update) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const lock = file + '.lock';
  try { mkdirSync(lock, { mode: 0o700 }); } catch (error) {
    if (error.code === 'EEXIST') throw new CalendarError('Редакционный реестр занят. Повторите запрос.', 409);
    throw error;
  }
  let temp;
  try {
    const { state, value } = update();
    if (state) {
      temp = file + '.' + randomUUID();
      const fd = openSync(temp, 'wx', 0o600);
      try { writeFileSync(fd, JSON.stringify(state) + '\n'); fsyncSync(fd); } finally { closeSync(fd); }
      renameSync(temp, file);
      temp = null;
    }
    return value;
  } finally {
    if (temp) unlinkSync(temp);
    rmdirSync(lock);
  }
}

export function createEditorialCalendar(dataDir, {
  articles = () => [], localePath, canonical = () => null, legacy = () => [], metrics = () => [],
  telegram, enabled = false, now = Date.now
} = {}) {
  const directory = join(dataDir, 'editorial-calendar');
  const file = join(directory, 'registry.json');
  let ticking = false;

  function read() {
    try {
      const state = JSON.parse(readFileSync(file, 'utf8'));
      if (state.schema !== 1) throw Error('Unknown editorial calendar schema');
      return state;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return { schema: 1, items: {}, placements: {}, tasks: {}, reviews: {}, audit: [] };
    }
  }

  function articleRecords() {
    return articles().map(article => {
      const series = seed.articlePrograms[article.slug];
      const locales = localePath ? localePath(article) : [{ locale: 'ru', path: '/articles/' + article.slug }];
      return {
        id: series?.seriesId || article.seriesIssue || String(article.issue), issue: String(article.issue), slug: article.slug,
        program: series?.program, season: article.slug === 'future-beyond-text' ? 'S01' : null,
        owner: 'Лев Лейман', kind: 'article', title: article.title, narrative: article.summary,
        effectiveStatus: article.draft ? 'draft' : 'listed', date: article.date, locales
      };
    });
  }

  function compose(state) {
    const source = articleRecords();
    const itemsById = new Map([...seed.items, ...Object.values(state.items)].map(item => [item.id, { ...item }]));
    for (const article of source) {
      const plan = itemsById.get(article.id);
      itemsById.set(article.id, { ...plan, ...article, program: article.program || plan?.program || 'lab', season: article.season || plan?.season || null });
    }
    const items = [...itemsById.values()];
    const sequences = new Map();
    for (const item of items) {
      for (const key of ['program:' + item.program, item.season ? 'season:' + item.season : null].filter(Boolean)) {
        if (!sequences.has(key)) sequences.set(key, []);
        sequences.get(key).push(item);
      }
    }
    for (const [key, sequence] of sequences) {
      const program = key.startsWith('program:');
      const order = record => record.date || seedOrder.get(record.id) || '9999';
      sequence.sort((a, b) => {
        if (program) {
          const rank = (a.kind === 'article' ? 0 : 1) - (b.kind === 'article' ? 0 : 1);
          if (rank) return rank;
          if (a.kind === 'article') return a.id.localeCompare(b.id, 'en', { numeric: true });
        }
        return order(a).localeCompare(order(b)) || a.id.localeCompare(b.id, 'en', { numeric: true });
      });
      sequence.forEach((item, index) => {
        const field = key.startsWith('program:') ? 'series' : 'arc';
        item[field] = { previous: sequence[index - 1]?.id ?? null, next: sequence[index + 1]?.id ?? null };
      });
    }
    const placementsById = new Map(seed.placements.map(p => [p.id, { ...p, targetAt: dateTime(p.targetAt, 'план') }]));
    for (const p of Object.values(state.placements)) placementsById.set(p.id, p);
    const placements = [...placementsById.values()].map(p => {
      const article = itemsById.get(p.itemId);
      const edition = p.channel === 'journal' && !p.receipt && article?.effectiveStatus === 'listed' &&
        article.locales.find(locale => locale.locale === p.locale);
      if (edition) {
        return { ...p, status: 'published', version: p.version || 0,
          receipt: { provider: 'journal', publishedAt: edition.date || article.date, evidence: distributionOrigin + edition.path } };
      }
      const target = p.path ? canonical(p.path) : null;
      const link = p.receipt?.link || (target && target.lang === p.locale && has(distributionMedia, p.channel)
        ? distributionLink(p.path, p.channel, p.campaign, p.id) : null);
      const stalled = p.status === 'sending' && now() - Date.parse(p.claimedAt) > deliveryTimeout;
      return { ...p, link, status: stalled ? 'uncertain' : (p.status || 'planned'), version: p.version || 0 };
    });
    return { items, itemsById, placements, source };
  }

  function tasksFor(state, model) {
    const tasks = [];
    for (const p of model.placements) {
      const item = model.itemsById.get(p.itemId);
      if (!item) continue;
      const followUps = [...list(item.followUps)];
      if (p.poll?.closeAt) followUps.push({ kind: 'close', dueAt: p.poll.closeAt, criteria: 'Проверить закрытие опроса и зафиксировать доступные агрегаты.' });
      if (p.channel !== (item.followUpChannel || (item.kind === 'episode' ? 'telegram' : p.channel))) continue;
      for (const follow of followUps) {
        const anchor = p.receipt?.publishedAt || p.targetAt;
        const dueAt = follow.dueAt || (anchor && iso(Date.parse(anchor) + follow.offsetDays * day));
        const child = model.placements.find(entry => entry.itemId === follow.releaseId && entry.channel === p.channel);
        const id = p.id + ':' + follow.kind;
        tasks.push({
          ...follow, id, itemId: item.id, placementId: p.id, owner: item.owner, dueAt,
          status: state.tasks[id]?.status || (child?.receipt ? 'done' : p.status === 'canceled' ? 'canceled' : !p.receipt ? 'waiting' : 'open'),
          observation: state.tasks[id]?.observation || null, releaseId: follow.releaseId || null
        });
      }
    }
    for (const item of model.items.filter(item => item.kind === 'visual')) {
      const release = model.placements.find(p => p.itemId === item.id && p.channel === 'journal');
      if (!release?.targetAt) continue;
      for (const [stage, leadDays, criteria] of visualStages) {
        const id = item.id + ':' + stage;
        tasks.push({
          id, kind: 'visual', itemId: item.id, placementId: release.id, owner: item.owner,
          dueAt: iso(Date.parse(release.targetAt) - leadDays * day), criteria,
          status: state.tasks[id]?.status || (release.status === 'canceled' ? 'canceled' : 'open'),
          observation: state.tasks[id]?.observation || null, releaseId: null
        });
      }
    }
    return tasks;
  }

  function asCampaigns(model) {
    return model.placements.filter(p => p.link && (p.receipt?.evidence || ['approved', 'scheduled'].includes(p.status))).map(p => ({
      id: p.id, post: p.id, code: p.campaign, channel: p.channel, lang: p.locale, url: new URL(p.path, distributionOrigin).href,
      slug: p.path.match(/\/articles\/([a-z0-9-]+)$/)?.[1] || null, link: p.link,
      title: model.itemsById.get(p.itemId)?.title || p.itemId, status: p.receipt ? 'published' : 'planned',
      publishedAt: p.receipt?.publishedAt ?? null, evidence: p.receipt?.evidence ?? null,
      tag: [p.channel, distributionMedia[p.channel], p.campaign, p.id].join(' / '),
      attribution: p.receipt?.tagged === false ? 'unmatched' : 'tagged', source: 'editorial-calendar'
    }));
  }

  function view(start = reviewWeek(now())) {
    requireThat(validDay(start), 'Некорректная дата начала календаря');
    const state = read(), model = compose(state);
    const aliases = new Map(model.source.flatMap(a => [[a.id, a.id], [a.issue, a.id], [a.slug, a.id]]));
    const articleByPath = new Map(model.source.flatMap(a => a.locales.map(locale => [locale.path, a.id])));
    const historical = legacy().map(c => {
      const path = new URL(c.url).pathname;
      return { id: c.id, post: c.post, title: c.title, itemId: aliases.get(c.slug) || articleByPath.get(path) ||
        list(c.otherPaths).map(p => articleByPath.get(p)).find(Boolean) || null, channel: c.channel,
        path, locale: c.lang, status: c.status, publishedAt: c.publishedAt, evidence: c.evidence, targetAt: c.status === 'planned' ? c.at || null : null };
    });
    for (const article of model.source.filter(article => article.effectiveStatus === 'listed')) {
      const editions = new Map();
      for (const locale of article.locales) {
        if (model.placements.some(p => p.itemId === article.id && p.channel === 'journal' && p.locale === locale.locale && p.receipt)) continue;
        const date = locale.date || article.date;
        if (!editions.has(date)) editions.set(date, []);
        editions.get(date).push(locale);
      }
      for (const [date, locales] of editions) {
        historical.push({
          id: 'journal-' + article.slug + '-' + date,
          itemId: article.id, channel: 'journal', status: 'published', publishedAt: date,
          locale: locales.map(locale => locale.locale).join('/'), evidence: distributionOrigin + locales[0].path
        });
      }
    }
    const tasks = tasksFor(state, model);
    const reviews = Array.from({ length: 13 }, (_, index) => {
      const week = iso(Date.parse(monday(Date.parse(start) + 12 * hour)) + index * 7 * day).slice(0, 10);
      return { week, dueAt: iso(Date.parse(week) + 6 * day + 15 * hour), ...state.reviews[week] };
    });
    const overdue = tasks.filter(t => t.status === 'open' && t.dueAt && Date.parse(t.dueAt) < now()).length;
    return {
      start, day28: iso(Date.parse(start) + 27 * day).slice(0, 10), day90: iso(Date.parse(start) + 89 * day).slice(0, 10),
      programs: seed.programs, seasons: seed.seasons, items: model.items, placements: model.placements, tasks, reviews,
      historical, observations: Object.values(state.observations || {}), channels, overdue, now: iso(now()), telegramConfigured: telegram?.configured === true, enabled,
      analytics: metrics(asCampaigns(model)), audit: state.audit.slice(-40).reverse()
    };
  }

  function normalizePlacement(input, prior, model) {
    const item = model.itemsById.get(input.itemId || prior?.itemId);
    requireThat(item, 'Укажите существующий выпуск');
    const channel = input.channel ?? prior?.channel;
    const locale = input.locale ?? prior?.locale;
    requireThat(channels.includes(channel) && /^(ru|en|es|pt-br|ja|hi|id)$/.test(locale || ''), 'Проверьте канал и язык');
    const id = prior?.id || str(input.id, 60, 'ID размещения', true);
    requireThat(placementKey.test(id), 'ID размещения: латиница в нижнем регистре, цифры и дефисы');
    requireThat(!prior || (prior.channel === channel && prior.locale === locale && prior.itemId === item.id), 'Канал, выпуск и язык размещения зафиксированы');
    requireThat(!legacy().some(c => c.id === id || c.post === id), 'Такой ID уже есть в Distribution Engine', 409);
    const path = str(input.path ?? prior?.path, 600, 'канонический путь');
    const target = path ? canonical(path) : null;
    requireThat(!path || (target && target.lang === locale), 'Путь должен вести на опубликованную каноническую страницу выбранного языка');
    const campaign = path && has(distributionMedia, channel) ? str(input.campaign || prior?.campaign || target.slug || id, 60, 'кампания', true) : null;
    const link = campaign ? distributionLink(path, channel, campaign, id) : null;
    const targetAt = dateTime(input.targetAt === undefined ? prior?.targetAt : input.targetAt, 'план');
    const copy = str(input.copy ?? prior?.copy, 4096, 'текст');
    const poll = normalizePoll(input.poll === undefined ? prior?.poll : input.poll);
    const media = normalizeMedia(input.media === undefined ? prior?.media : input.media);
    requireThat(!poll || (channel === 'telegram' && !media && !path), 'Для нативного опроса используется контекст без медиа и отдельной ссылки');
    const full = [copy, link].filter(Boolean).join('\n\n');
    requireThat(full.length <= (media ? 1024 : 4096), 'Текст со ссылкой превышает лимит Telegram');
    if (poll?.closeAt && targetAt) {
      const seconds = (Date.parse(poll.closeAt) - Date.parse(targetAt)) / 1000;
      requireThat(seconds >= 5 && seconds <= 2628000, 'Закрытие опроса должно быть через 5 секунд–30 дней после выпуска');
    }
    const replyTo = str(input.replyTo ?? prior?.replyTo, 60, 'ответ на выпуск') || null;
    const dependsOn = [...new Set([...list(prior?.dependsOn), ...list(input.dependsOn), ...[replyTo].filter(Boolean)])];
    requireThat(dependsOn.length <= 20 && dependsOn.every(x => typeof x === 'string' && placementKey.test(x)),
      'Проверьте зависимости размещения');
    const placement = {
      ...prior, id, itemId: item.id, channel, locale, path: path || null, campaign, targetAt, copy, poll, media, replyTo,
      dependsOn, source: str(input.source ?? prior?.source, 1800, 'источники и проверка'),
      verifyHistory: prior?.verifyHistory ?? (channel === 'telegram')
    };
    delete placement.link;
    checkGraph([...model.placements.filter(p => p.id !== id), placement]);
    return placement;
  }

  function ready(placement, model, state) {
    const { copy, link, poll, media, channel } = placement;
    requireThat(!placement.verifyHistory, 'Сначала сверьте историю канала и зафиксируйте результат', 409);
    requireThat(!placement.path || !has(distributionMedia, channel) || link, 'Каноническая ссылка больше недоступна');
    if (channel === 'telegram') requireThat(copy || poll || media, 'Добавьте материал Telegram');
    if (channel === 'telegram' && !poll) {
      requireThat([copy, link].filter(Boolean).join('\n\n').length <= (media ? 1024 : 4096), 'Текст со ссылкой превышает лимит Telegram');
    }
    if (channel === 'telegram') {
      checkDuplicateDelivery(placement, model);
      const today = iso(now() + 3 * hour).slice(0, 10);
      const already = model.placements.filter(p => p.channel === 'telegram' && p.receipt &&
        iso(Date.parse(p.receipt.publishedAt) + 3 * hour).slice(0, 10) === today);
      requireThat(already.length < 2, 'В этот день уже вышло два Telegram-выпуска', 409);
    }
    if (placement.needsTask) requireThat(state.tasks[placement.needsTask]?.status === 'done', 'Сначала подтвердите закрытие опроса', 409);
    for (const id of placement.dependsOn || []) {
      requireThat(byId(model.placements, id)?.receipt, 'Ожидается фактический выпуск ' + id, 409);
    }
    for (const follow of list(model.itemsById.get(placement.itemId)?.followUps)) {
      if (follow.dueAt && placement.targetAt) requireThat(Date.parse(follow.dueAt) > Date.parse(placement.targetAt),
        'Выпуск должен предшествовать сроку проверки результата');
    }
  }

  function checkDuplicateDelivery(placement, model) {
    const key = deliveryKey(placement);
    requireThat(!model.placements.some(p => p.id !== placement.id && deliveryKey(p) === key &&
      (p.receipt || ['sending', 'uncertain'].includes(p.status))),
    'Такой материал уже отправлен или ждёт сверки доставки', 409);
  }

  function checkSchedule(placement, model) {
    requireThat(placement.targetAt && Date.parse(placement.targetAt) > now(), 'Укажите будущее время выпуска');
    for (const id of placement.dependsOn || []) {
      const dependency = byId(model.placements, id);
      const previous = dependency?.receipt?.publishedAt || dependency?.targetAt;
      requireThat(previous && Date.parse(previous) < Date.parse(placement.targetAt), 'Поставьте исходный выпуск раньше: ' + id, 409);
    }
    for (const follow of list(model.itemsById.get(placement.itemId)?.followUps)) {
      if (follow.dueAt) requireThat(Date.parse(follow.dueAt) > Date.parse(placement.targetAt),
        'Выпуск должен предшествовать сроку проверки результата');
    }
    if (placement.poll?.closeAt) requireThat(Date.parse(placement.poll.closeAt) > Date.parse(placement.targetAt), 'Опрос должен закрыться после выпуска');
    if (placement.channel !== 'telegram') return;
    checkDuplicateDelivery(placement, model);
    const mskDay = time => iso(Date.parse(time) + 3 * hour).slice(0, 10);
    const sameDay = model.placements.filter(other => other.id !== placement.id && other.channel === 'telegram' &&
      (other.receipt?.publishedAt || (other.status === 'scheduled' && other.targetAt)) &&
      mskDay(other.receipt?.publishedAt || other.targetAt) === mskDay(placement.targetAt));
    requireThat(sameDay.length < 2, 'В этот день уже два Telegram-выпуска. Перенесите слот.', 409);
  }

  function mutate(input, permit = null) {
    return safeSnapshot(directory, file, () => {
      const state = read(), model = compose(state);
      const action = input.action;
      const timestamp = iso(now());
      let value;

      if (action === 'create_item') {
        const id = str(input.id, 52, 'ID выпуска', true);
        requireThat(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(id) && !model.itemsById.has(id) &&
          !model.source.some(a => a.issue === id), 'ID выпуска должен быть новым', 409);
        requireThat(has(seed.programs, input.program) && ['article', 'episode', 'visual', 'experiment', 'live', 'checkpoint'].includes(input.kind),
          'Проверьте программу и тип выпуска');
        const season = input.season || null;
        requireThat(!season || byId(seed.seasons, season), 'Неизвестный сезон');
        const canonicalIds = [...new Set(list(input.canonicalIds))];
        requireThat(canonicalIds.length <= 12 && canonicalIds.every(x => model.itemsById.has(x)), 'Неизвестный связанный выпуск');
        const followUps = [];
        if (input.followUp) {
          requireThat(['reveal', 'resolve'].includes(input.followUp.kind) && channels.includes(input.followUp.channel), 'Проверьте тип проверки и канал');
          const dueAt = dateTime(input.followUp.dueAt, 'проверка результата', true);
          const releaseId = input.followUp.releaseId || null;
          requireThat(!releaseId || model.itemsById.has(releaseId), 'Неизвестный выпуск с результатом');
          followUps.push({ kind: input.followUp.kind, dueAt, releaseId, criteria: str(input.followUp.criteria, 1200, 'критерии результата', true) });
        }
        value = {
          id, season, canonicalIds, followUps, followUpChannel: input.followUp?.channel || null,
          program: input.program, kind: input.kind, title: str(input.title, 180, 'заголовок', true),
          owner: str(input.owner, 100, 'ответственный', true), format: str(input.format, 60, 'формат'),
          narrative: str(input.narrative, 1600, 'место в нарративе', true)
        };
        state.items[id] = value;
      } else if (action === 'review') {
        requireThat(validDay(input.week) && new Date(input.week).getUTCDay() === 1, 'Укажите понедельник недели');
        requireThat((state.reviews[input.week]?.version || 0) === input.version, 'Ревизия уже обновлена', 409);
        value = state.reviews[input.week] = {
          week: input.week, at: timestamp, decisions: str(input.decisions, 3500, 'решения', true),
          version: input.version + 1
        };
      } else if (action === 'observation') {
        const p = byId(model.placements, input.id);
        requireThat(p?.channel === 'telegram' && p.receipt && [24, 168, 720].includes(input.hours),
          'Выберите выпущенный Telegram-пост и окно измерения');
        const observedAt = dateTime(input.observedAt, 'дата наблюдения', true);
        const age = Date.parse(observedAt) - Date.parse(p.receipt.publishedAt);
        requireThat(age >= input.hours * hour && age < (input.hours + 12) * hour && Date.parse(observedAt) <= now(),
          'Укажите время наблюдения в пределах 12 часов после выбранного окна');
        const metrics = {};
        for (const key of ['views', 'reactions', 'forwards', 'comments', 'votes']) {
          const count = input.metrics?.[key];
          if (count == null) continue;
          requireThat(Number.isSafeInteger(count) && count >= 0, 'Метрики должны быть целыми неотрицательными числами');
          metrics[key] = count;
        }
        requireThat(Object.keys(metrics).length, 'Укажите хотя бы одно наблюдение');
        state.observations ??= {};
        const id = p.id + ':' + input.hours;
        requireThat(!state.observations[id], 'Наблюдение за это окно уже зафиксировано', 409);
        value = state.observations[id] = { id, placementId: p.id, hours: input.hours, observedAt, metrics,
          source: str(input.source, 900, 'источник агрегатов', true) };
      } else if (action === 'task') {
        const task = byId(tasksFor(state, model), input.id);
        requireThat(task && ['done', 'unresolved', 'canceled'].includes(input.status), 'Неизвестная задача или статус');
        requireThat(['open', 'unresolved'].includes(task.status), 'Задача ещё не открыта или уже завершена', 409);
        if (task.kind === 'close') requireThat(Date.parse(task.dueAt) <= now(), 'Плановый срок закрытия ещё не наступил');
        if (task.kind === 'resolve') requireThat(Date.parse(task.dueAt) <= now(), 'Срок проверки ещё не наступил');
        value = state.tasks[task.id] = { status: input.status, observation: str(input.observation, 1600, 'результат и источник', true), at: timestamp };
      } else {
        const base = byId(model.placements, input.id);
        if (action === 'create_placement') {
          requireThat(!base, 'ID размещения уже существует', 409);
          value = normalizePlacement(input, null, model);
          value = { ...value, status: 'draft', version: 1, updatedAt: timestamp };
        } else {
          requireThat(base, 'Размещение не найдено', 404);
          requireThat(base.version === input.version, 'Размещение уже изменилось. Обновите страницу.', 409);
          const status = base.status;
          value = { ...base, version: base.version + 1, updatedAt: timestamp };
          delete value.link;
          requireThat(mutable.has(status) || (status === 'uncertain' && action === 'receipt'), 'Размещение зафиксировано', 409);
          if (action === 'receipt') {
            const fromChannel = base.channel === 'telegram' ? publicTelegramReceipt(input.evidence) : null;
            const evidence = fromChannel?.evidence || https(input.evidence, 'подтверждение публикации').href;
            const old = [...model.placements.map(p => p.receipt?.evidence), ...legacy().map(p => p.evidence)];
            requireThat(!old.some(url => url && (url === evidence || (fromChannel && url.replace(/\/s\//, '/').replace(/[?#].*$/, '').replace(/\/$/, '').toLowerCase() === evidence))),
              'Это подтверждение уже связано с выпуском', 409);
            const actual = dateTime(input.publishedAt, 'фактическая дата', true);
            requireThat(Date.parse(actual) <= now(), 'Фактическая дата лежит в будущем');
            const expectedChannel = permit?.channel || base.permit?.channel;
            if (fromChannel && expectedChannel) requireThat(fromChannel.channel === expectedChannel.toLowerCase(), 'Сообщение из другого канала');
            if (fromChannel && base.replyTo) {
              const parent = byId(model.placements, base.replyTo)?.receipt;
              requireThat(parent && Date.parse(parent.publishedAt) <= Date.parse(actual), 'Ответ должен следовать за исходной публикацией');
            }
            value.receipt = { ...(fromChannel || {}), evidence, publishedAt: actual, provider: 'manual', tagged: input.tagged === true, link: base.link };
            if (fromChannel && expectedChannel) value.receipt.chatId = permit?.chatId || base.permit?.chatId;
            value.status = 'published';
          } else if (action === 'edit') {
            requireThat(status !== 'canceled', 'Сначала верните размещение в черновик', 409);
            value = {
              ...normalizePlacement(input, value, model), status: 'draft', approval: null, permit: null, attempts: 0, retryAt: null,
              verifyHistory: base.verifyHistory || (base.channel === 'telegram' && (
                (input.copy !== undefined && str(input.copy, 4096, 'текст') !== str(base.copy, 4096, 'текст')) ||
                (input.poll !== undefined && JSON.stringify(normalizePoll(input.poll)) !== JSON.stringify(normalizePoll(base.poll))) ||
                (input.media !== undefined && JSON.stringify(normalizeMedia(input.media)) !== JSON.stringify(normalizeMedia(base.media)))
              ))
            };
          } else if (action === 'reconcile') {
            requireThat(input.checked === true && base.channel === 'telegram' && ['draft', 'planned', 'blocked'].includes(status),
              'Подтвердите проверку истории канала', 409);
            value = {
              ...value, verifyHistory: false, verifiedAt: timestamp, historyEvidence: str(input.note, 900, 'как проверена история', true)
            };
          } else if (action === 'fact_check') {
            requireThat(['planned', 'draft', 'blocked'].includes(status), 'Сначала верните выпуск в черновик', 409);
            requireThat(!base.verifyHistory, 'Сначала сверьте историю канала', 409);
            value.factCheck = { at: timestamp, note: str(input.note, 900, 'источники и права', true) };
            value.status = 'fact_checked';
          } else if (action === 'approve') {
            requireThat(status === 'fact_checked' && input.confirmed === true, 'Сначала проверьте материал и явно согласуйте', 409);
            requireThat(!base.verifyHistory, 'Сначала сверьте историю канала', 409);
            if (base.channel === 'telegram') requireThat(base.copy || base.poll || base.media, 'Добавьте материал Telegram');
            value.approval = { at: timestamp, note: str(input.note, 900, 'согласование владельца', true) };
            value.status = 'approved';
          } else if (action === 'schedule') {
            requireThat(status === 'approved' && base.approval, 'Требуется ручное согласование', 409);
            checkSchedule(base, model);
            if (input.auto === true) {
              requireThat(base.channel === 'telegram' && enabled && permit?.canPost && input.confirmed === true &&
                permit.botId === input.botId && permit.chatId === input.chatId, 'Автоотправка отключена или права отправителя не подтверждены', 409);
              value.permit = { ...permit, approvedAt: timestamp };
            } else value.permit = null;
            value.status = 'scheduled';
          } else if (action === 'cancel' || action === 'reopen') {
            requireThat(status !== 'canceled' || action === 'reopen', 'Размещение уже отменено', 409);
            value = { ...value, status: action === 'cancel' ? 'canceled' : 'draft', approval: null,
              permit: null, attempts: 0, retryAt: null, note: str(input.note, 900, 'причина', true) };
          } else {
            throw new CalendarError('Неизвестное действие', 404);
          }
        }
        state.placements[value.id] = value;
      }
      state.audit = state.audit.concat({ at: timestamp, action, id: value.id || input.id || input.week }).slice(-1000);
      return { state, value };
    });
  }

  async function tick() {
    if (ticking || !enabled || !telegram?.configured) return;
    ticking = true;
    try {
      const isDue = (p, time) => p.status === 'scheduled' && p.permit && Date.parse(p.targetAt) <= time &&
        time - Date.parse(p.targetAt) <= slotWindow && (!p.retryAt || Date.parse(p.retryAt) <= time);
      if (!compose(read()).placements.some(p => isDue(p, now()))) return;
      const access = await telegram.access();
      if (!access.canPost) return;
      const claimed = safeSnapshot(directory, file, () => {
        const state = read(), model = compose(state), time = now();
        const position = model.placements
          .filter(p => isDue(p, time) && p.permit.chatId === access.chatId && p.permit.botId === access.botId)
          .sort((a, b) => a.targetAt.localeCompare(b.targetAt))
          .find(p => {
            try { ready(p, model, state); return true; } catch (error) {
              if (!(error instanceof CalendarError)) throw error;
              return false;
            }
          });
        if (!position || model.placements.some(p => p.status === 'sending')) return {};
        const claimedAt = iso(time);
        const attempt = { ...position, status: 'sending', claimedAt, version: position.version + 1, attempts: (position.attempts || 0) + 1 };
        delete attempt.link;
        state.placements[position.id] = attempt;
        const parent = byId(model.placements, position.replyTo)?.receipt;
        const reply = parent?.channel?.toLowerCase() === access.channel?.toLowerCase() && !parent.chatId
          ? { ...parent, chatId: access.chatId } : parent;
        return { state, value: { position: { ...attempt, link: position.link }, parent: reply } };
      });
      if (!claimed) return;
      const { position, parent } = claimed;
      let receipt, failure;
      try { receipt = await telegram.send(position, access, parent, now()); } catch (error) { failure = error; }
      safeSnapshot(directory, file, () => {
        const state = read(), saved = state.placements[position.id];
        if (saved?.status !== 'sending' || saved.version !== position.version) return {};
        const retry = failure?.retryAfter && saved.attempts < 3 && now() + failure.retryAfter * 1000 <= Date.parse(saved.targetAt) + slotWindow;
        const next = receipt ? 'published' : retry ? 'scheduled' : failure?.definite ? 'blocked' : 'uncertain';
        state.placements[position.id] = {
          ...saved, status: next, version: saved.version + 1, updatedAt: iso(now()), receipt: receipt ? { ...receipt, link: position.link } : null,
          retryAt: retry ? iso(now() + failure.retryAfter * 1000) : null,
          failure: failure ? (failure.definite ? 'Telegram отклонил запрос' : 'Требуется ручная сверка истории канала') : null
        };
        state.audit = state.audit.concat({ at: iso(now()), action: next, id: saved.id }).slice(-1000);
        return { state };
      });
    } finally {
      ticking = false;
    }
  }

  return { view, mutate, tick, placementIds: () => compose(read()).placements.map(p => p.id), campaigns: () => asCampaigns(compose(read())) };
}
