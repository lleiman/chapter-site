import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { renderEditorialVisual, renderSoundFigure } from '../editorial-visuals.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
for (const lang of ['ru', 'en']) {
  const figure = (slug, section) => renderEditorialVisual(slug, lang, section + ' /');
  const seo = figure('seo-indexation-baseline', '01');
  assert.equal(seo.match(/class="figure-bars"/g).length, 2);
  assert.deepEqual([...seo.matchAll(/<dd>(\d+)<span/g)].map(m => Number(m[1])), [46, 42, 23, 22, 22]);
  const income = figure('ai-income-opportunities', '04');
  assert.equal([...income.matchAll(/<dd>(\d+)<span/g)].reduce((sum, m) => sum + Number(m[1]), 0), 100);
  const film = figure('ai-film-competitions-2026', '06');
  assert.match(film, /4\.4%/);
  assert.match(film, /0\.22%/);
  const logic = renderEditorialVisual('future-beyond-text', lang,
    lang === 'ru' ? 'От текста к моделям' : 'From text to models');
  assert.equal(logic.match(/<details /g).length, 4);
  assert.equal(logic.match(/data-node=/g).length, 4);

  const graph = figure('attention-economy-ai-2026', '02');
  const steps = JSON.parse(graph.match(/data-steps="([^"]+)"/)[1].replaceAll('&quot;', '"'));
  assert.deepEqual(steps.map(s => s.threshold), [1, 2, 4, 8, 16]);
  assert.deepEqual(steps.map(s => s.x), [35, 112.5, 190, 267.5, 345]);
  assert.match(graph, /<strong>25\s?%<\/strong>/);
  for (const { threshold, points } of steps) {
    for (const [i, alpha] of [1.5, 2, 3].entries()) {
      const p = threshold ** -alpha;
      assert.equal(points[i].cy, 146 - 120 * p);
      assert.equal(points[i].value, p.toLocaleString(lang, { style: 'percent', maximumFractionDigits: 3 }));
    }
  }
  for (const kind of ['dimensions', 'workflow', 'space', 'film']) {
    const src = '/assets/sonic-' + kind + '-' + lang + '.svg';
    const output = renderSoundFigure({ src, caption: '<&>' });
    assert.ok(output.includes('data-figure-kind="score-' + kind + '"'));
    assert.ok(output.includes('<figcaption>&lt;&amp;&gt;</figcaption>'));
    const original = read('public' + src);
    assert.ok(output.includes(original.match(/<title>(.*?)<\/title>/)[1]));
    if (kind === 'film') assert.ok(output.includes(original.match(/<path d="([^"]+)" stroke="#b32434"/)[1]));
  }
}
for (const src of [undefined, 1, '/assets/sonic-space-ru.svg?bad', '/assets/../sonic-space-en.svg']) {
  assert.equal(renderSoundFigure({ src }), '');
}
assert.equal(renderEditorialVisual('future-beyond-text', 'es', 'From text to models'), '');

// Exercise the exact downloadable code without requiring a browser dependency.
const model = read('public/files/editorial-novelty.html');
const elements = new Map([...model.matchAll(/<[^>]+ id="([^"]+)"[^>]*>/g)].map(([tag, id]) => [
  id, {
    value: tag.match(/value="([^"]+)"/)?.[1],
    setAttribute(key, value) { this[key] = String(value); },
    addEventListener(name, callback) { this[name] = callback; }
  }
]));
const get = id => elements.get(id);
const document = { documentElement: {}, getElementById: get };
runInNewContext(model.match(/<script>([\s\S]*?)<\/script>/)[1], {
  window: {}, document, URLSearchParams, location: { search: '?lang=en' }
});
assert.equal(get('novRead').value, '12.5%');
assert.equal(get('recRead').value, '50%');
assert.equal(get('recPoint').cy, '80');
get('time').value = 10;
get('time').input();
assert.equal(get('probe').transform, 'translate(295 0)');
assert.equal(get('useRead').value, '50%');
get('language').click();
assert.equal(document.documentElement.lang, 'ru');
get('nov').value = 1;
get('time').value = 12;
get('nov').input();
assert.match(get('novRead').value, /0,0244/);
assert.match(get('novCurve').d, /^M35\.00 15\.00/);
// An unrelated frame cannot resize the article. This includes opaque origins.
const frame = { contentWindow: {}, style: {} };
const window = { addEventListener(name, listener) { this[name] = listener; } };
runInNewContext(read('public/assets/editorial-figures.js'), {
  document: { querySelectorAll: selector => selector.endsWith(' iframe') ? [frame] : [] },
  window
});
function sendHeight(height, source = frame.contentWindow) {
  window.message({ data: { type: 'll:figure-height', height }, source });
}
sendHeight(526);
assert.equal(frame.style.height, '526px');
sendHeight(334, {});
sendHeight(9000);
sendHeight(-20);
sendHeight('120');
assert.equal(frame.style.height, '526px');
console.log('✓ Article graphics, offline model, RU/EN labels and curve data');
