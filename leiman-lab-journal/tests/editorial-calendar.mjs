import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createEditorialCalendar } from '../editorial-calendar.mjs';
import { TelegramError, telegramTransport } from '../editorial-telegram.mjs';
import { createSeoResearch } from '../seo-research.mjs';

const fixtureTime = Date.parse('2026-12-12T00:00:00Z');
const permit = { configured: true, canPost: true, botId: 1, chatId: -1001, channel: 'aiadepts' };

export async function calendarTest(origin, password) {
  const path = '/api/admin/editorial-calendar';
  const request = (route, options) => fetch(origin + route, options);
  const html = await request('/editorial-calendar');
  assert.equal(html.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(html.headers.get('cache-control'), 'no-store');
  const shell = await html.text();
  assert.match(shell, /data-theme="paper"/);
  assert.doesNotMatch(shell, /TG-S01|Пять рублей/);
  for (const route of [path, path + '/telegram']) assert.equal((await request(route)).status, 401);
  for (const feed of ['/rss.xml', '/sitemap.xml', '/api/public/analytics']) {
    assert.doesNotMatch(await (await request(feed)).text(), /editorial-calendar|TG-S01|Пять рублей/);
  }
  const headers = { 'X-Admin-Password': password, 'Content-Type': 'application/json' };
  const response = await request(path + '?start=2026-12-14', { headers });
  assert.equal(response.status, 200);
  const initial = await response.json();
  assert.equal(initial.day28, '2027-01-10');
  assert.equal(initial.day90, '2027-03-13');
  assert.equal(initial.enabled, false);
  assert.equal(initial.items.find(i => i.id === 'GA-001').issue, '019');
  assert.equal(initial.items.find(i => i.id === 'LOCAL-AI-001').issue, '906');
  assert.equal(initial.items.find(i => i.id === 'REGULATION-001').issue, '910');
  assert.equal(initial.items.find(i => i.id === 'NEURO-001').program, 'neuro');
  assert.ok(initial.historical.some(p => p.itemId === 'FUTURE-001' && p.channel === 'journal' && p.publishedAt === '2026-12-01'));
  assert.deepEqual(initial.placements.find(p => p.id === 'tg-s01-e02').poll.options, ['5 рублей', '10 рублей', '15 рублей', '20 рублей']);
  const initialTasks = initial.tasks;
  assert.ok(initialTasks.some(t => t.kind === 'resolve' && t.dueAt === '2028-01-15T09:00:00Z'));
  assert.ok(initialTasks.some(t => t.kind === 'close' && t.dueAt === '2026-12-27T09:00:00Z'));
  assert.equal(initial.placements.find(p => p.id === 'tg-s01-e01').targetAt, '2026-12-14T09:00:00.000Z');
  assert.match(initial.placements.find(p => p.id === 'tg-s01-e01').link, /utm_source=telegram&utm_medium=messenger&utm_campaign=future-beyond-text&utm_content=tg-s01-e01/);
  assert.equal((await request(path, { method: 'POST', headers: { ...headers, Origin: 'https://another-site.test' }, body: '{}' })).status, 403);
  assert.equal((await request(path, { method: 'POST', headers, body: '{"action":"schedule","id":"tg-s01-e01","version":0,"auto":true}' })).status, 409);
  assert.equal((await request('/docs/editorial-calendar-seed.json')).status, 404);
  console.log('✓ protected editorial calendar, PAPER, S01 dates, UTM, no public schedule leak');
}

export async function calendarWorkflowTest() {
  const root = mkdtempSync(join(tmpdir(), 'editorial-calendar-'));
  let queue;
  try {
    let now = fixtureTime, attempts = 0;
    const articles = [{ issue: 'FUTURE-001', slug: 'future-beyond-text', title: 'FUTURE', date: '2026-12-01' }];
    let response = 'success';
    const telegram = {
      configured: true, access: async () => permit,
      send: async (position, access, parent) => {
        attempts++;
        if (response === 'uncertain') throw new TelegramError('timeout');
        if (response === 'rate') throw new TelegramError('rate', { definite: true, retryAfter: 20 });
        assert.equal(access.chatId, permit.chatId);
        if (position.replyTo) assert.ok(parent?.messageId);
        return { provider: 'telegram', chatId: access.chatId, messageId: attempts, publishedAt: new Date(now).toISOString(), evidence: 'https://t.me/aiadepts/' + attempts };
      }
    };
    const options = {
      canonical: path => path === '/articles/future-beyond-text' ? { lang: 'ru', slug: 'future-beyond-text' } : null,
      articles: () => articles,
      telegram, now: () => now, enabled: true
    };
    let seo;
    queue = createEditorialCalendar(root, { ...options, legacy: () => seo.baseCampaigns() });
    seo = createSeoResearch(root, {
      now: () => now, editorialCampaigns: queue.campaigns, editorialIds: queue.placementIds
    });
    function position(id) { return queue.view().placements.find(p => p.id === id); }
    function act(id, action, data = {}) { return queue.mutate({ action, id, version: position(id)?.version, ...data }); }
    function approve(id, auto = true) {
      if (position(id).verifyHistory) act(id, 'reconcile', { checked: true, note: 'Сверена история канала' });
      act(id, 'fact_check', { note: 'Проверено по партитуре' });
      act(id, 'approve', { confirmed: true, note: 'Согласование владельца' });
      if (auto) {
        const p = position(id);
        queue.mutate({ action: 'schedule', id, version: p.version, auto: true, confirmed: true, botId: 1, chatId: -1001 }, permit);
      }
    }
    const one = 'tg-s01-e01', two = 'tg-s01-e02', three = 'tg-s01-e03', four = 'tg-s01-e04';
    assert.throws(() => act(one, 'approve', { confirmed: true }), /Сначала/);
    const before = queue.view();
    assert.equal(new Set(before.items.map(x => x.id)).size, before.items.length);
    assert.equal(new Set(before.placements.map(x => x.id)).size, before.placements.length);
    assert.equal(before.items.find(x => x.id === 'TG-S01-E01').arc.next, 'TG-S01-E02');
    assert.equal(before.items.find(x => x.id === 'TG-S01-E03').arc.previous, 'TG-S01-E02');
    articles.push({ issue: '990', seriesIssue: 'MAO-003', slug: 'growth-geometry', title: 'MAO', date: '2026-12-12' });
    assert.equal(queue.view().items.filter(x => x.id === 'MAO-003').length, 1);
    assert.equal(queue.view().items.find(x => x.id === 'MAO-003').issue, '990');
    assert.equal(position('mao-003-ru').receipt.publishedAt, '2026-12-12');
    assert.throws(() => act(two, 'edit', { poll: { question: 'Вопрос?', options: ['X','X'] } }), /вариантов/);
    assert.throws(() => act(two, 'edit', { replyTo: three }), /циклическая/);
    assert.throws(() => act(two, 'edit', { targetAt: '2026-02-30T09:00+03:00' }), /дату/);
    assert.throws(() => act(four, 'receipt', { evidence: 'https://t.me/aiadepts/4105', publishedAt: '2026-12-10T17:00:00Z' }), /уже связано/);
    assert.throws(() => seo.add({ kind: 'campaign', post: one, url: 'https://leimanlab.com/articles/future-beyond-text', channel: 'telegram', title: 'Дубль', status: 'planned' }, [{ url: 'https://leimanlab.com/articles/future-beyond-text' }]), /unique/);
    approve(one);
    assert.throws(() => act(one, 'cancel', { version: 0, note: 'Устаревшее окно' }), /изменилось/);
    const oldTarget = position(one).targetAt;
    act(one, 'edit', { targetAt: '2026-12-14T14:00:00+03:00' });
    assert.equal(position(one).status, 'draft');
    assert.notEqual(position(one).targetAt, oldTarget);
    assert.equal(position(one).permit, null);
    approve(one, false);
    const dry = createEditorialCalendar(root, { ...options, enabled: false });
    assert.throws(() => dry.mutate({ action: 'schedule', id: one, version: position(one).version, auto: true, confirmed: true, botId: 1, chatId: -1001 }, permit), /отключена/);
    assert.throws(() => queue.mutate({ action: 'schedule', id: one, version: position(one).version, auto: true, confirmed: true, botId: 2, chatId: -1001 }, permit), /не подтверждены/);
    queue.mutate({ action: 'schedule', id: one, version: position(one).version, auto: true, confirmed: true, botId: 1, chatId: -1001 }, permit);
    now = Date.parse(position(one).targetAt);
    await dry.tick();
    assert.equal(attempts, 0);
    const restarted = createEditorialCalendar(root, options);
    await Promise.all([queue.tick(), restarted.tick()]);
    assert.equal(attempts, 1);
    assert.equal(position(one).receipt.evidence, 'https://t.me/aiadepts/1');
    await queue.tick();
    assert.equal(attempts, 1);
    assert.throws(() => act(one, 'edit', { copy: 'Другой текст' }), /зафиксировано/);
    assert.ok(queue.campaigns().some(c => c.id === one && c.status === 'published' && c.link.includes('utm_content')));
    const bookDate = now;
    approve(two);
    approve(three);
    now = Date.parse(position(three).targetAt);
    await queue.tick();
    assert.equal(attempts, 1, 'A reveal may not send while the parent has no receipt');
    now = Date.parse(position(two).targetAt);
    response = 'rate';
    await queue.tick();
    assert.equal(position(two).status, 'scheduled');
    await queue.tick();
    assert.equal(attempts, 2, 'Backoff must be respected');
    response = 'uncertain';
    now += 20_000;
    await queue.tick();
    assert.equal(position(two).status, 'uncertain');
    await restarted.tick();
    assert.equal(attempts, 3, 'Ambiguous delivery is not retried');
    assert.throws(() => act(two, 'reopen', { note: 'Повторить' }), /зафиксировано/);
    act(two, 'receipt', { evidence: 'https://t.me/s/aiadepts/702?single', publishedAt: new Date(now).toISOString() });
    assert.equal(position(two).receipt.evidence, 'https://t.me/aiadepts/702');
    assert.equal(queue.view().tasks.find(t => t.id === two + ':reveal').status, 'open');
    now = Date.parse(position(three).targetAt) + 21 * 60_000;
    response = 'success';
    await queue.tick();
    assert.equal(attempts, 3, 'Missed slot must not trigger a burst on restart');
    act(three, 'cancel', { note: 'Решение редакции' });
    assert.equal(position(three).status, 'canceled');
    assert.ok(bookDate < now);
    const statePath = join(root, 'editorial-calendar', 'registry.json');
    const persisted = JSON.parse(readFileSync(statePath));
    assert.ok(persisted.placements[one].receipt);
    assert.equal(persisted.placements[three].status, 'canceled');
    writeFileSync(statePath, 'corrupt');
    assert.throws(() => queue.view(), SyntaxError);
    assert.throws(() => queue.mutate({ action: 'review', week: '2026-12-14', version: 0, decisions: 'Сверка' }), SyntaxError);
    assert.equal(readFileSync(statePath, 'utf8'), 'corrupt');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }

  const checked = [];
  const transport = telegramTransport({
    token: 'sample', channel: '@aiadepts',
    fetcher: async (url, options) => {
      const method = url.split('/').at(-1);
      const payload = JSON.parse(options.body);
      checked.push({ method, payload });
      const result = {
        getMe: { id: 1, username: 'sample_bot' }, getChat: { id: -1001, username: 'aiadepts', type: 'channel' },
        getChatMember: { status: 'administrator', can_post_messages: true },
        sendPoll: { message_id: 10, date: fixtureTime / 1000, chat: { id: -1001 } }
      }[method];
      return Response.json({ ok: true, result });
    }
  });
  assert.equal((await transport.access()).canPost, true);
  assert.deepEqual(checked.map(x => x.method), ['getMe', 'getChat', 'getChatMember']);
  const message = await transport.send({ poll: { question: 'Сколько?', options: ['5', '10'], correctIndex: 0, explanation: 'Проверка', closeAt: '2026-12-12T01:00:00Z' } }, permit, null, fixtureTime);
  assert.equal(message.messageId, 10);
  assert.deepEqual(checked.at(-1).payload.correct_option_ids, [0]);
  assert.ok(checked.at(-1).payload.is_anonymous);
  console.log('✓ editorial workflow, reconciliation, cooldown, dependencies, durable idempotency and Bot API payload');
}
