import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('wheel cards fade symmetrically from opaque center to faint edges, including fractional slots', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = { addEventListener() {} };
  const context = { window, document: { currentScript: { dataset: {} } } };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, 'window.getTrackOpacity = getTrackOpacity; })();'), context);
  const { getTrackOpacity: opacity } = window;

  assert.equal(opacity(0), 1);
  for (let d = 0.25; d <= 5; d += 0.25) {
    assert.equal(opacity(d), opacity(-d));
    const step = opacity(d - 0.25) - opacity(d);
    assert.ok(step > 0 && step < 0.07, `step at slot ${d}: ${step}`);
  }
  assert.ok(Math.abs(opacity(5) - 0.15) < 1e-12);
  assert.equal(opacity(6), opacity(5));
});

test('target selection changes post details and crossfades only the latest decoded cover', async () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const pending = new Map();
  class Image {
    decode() {
      return new Promise((resolve, reject) => pending.set(this.src, { resolve, reject }));
    }
  }
  const layer = (src, shown = false) => ({
    src,
    getAttribute() { return this.src; },
    classList: new Set(shown ? ['is-current'] : [])
  });
  const layers = [layer('/first', true), layer('')];
  for (const layer of layers) layer.classList.remove = layer.classList.delete;
  const summary = { replaceChildren(value) { this.value = value; } };
  const posts = ['/first', '/second', '/third', '', '/broken'].map((cover, index) => ({
    cover,
    summary: { cloneNode: () => index }
  }));
  const window = {};
  runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    window.initSelection = (layers, summary, posts) => {
      heroCovers = layers;
      heroSummary = summary;
      sourceTracks = posts;
      return syncHeroSelection;
    };
  })();`), { window, document: {}, Image });
  const select = window.initSelection(layers, summary, posts);
  const shown = () => layers.filter(layer => layer.classList.has('is-current')).map(layer => layer.src);
  async function finish(cover, ok = true) {
    pending.get(cover)[ok ? 'resolve' : 'reject']();
    await Promise.resolve();
    await Promise.resolve();
  }

  select(0);
  assert.ok(pending.has('/second'), 'adjacent cover preloaded');
  select(1);
  select(2);
  assert.equal(summary.value, 2);
  assert.deepEqual(shown(), ['/first']);
  await finish('/third');
  await finish('/second');
  assert.deepEqual(shown(), ['/third']);
  select(3);
  assert.deepEqual(shown(), []);
  select(4);
  await finish('/broken', false);
  assert.deepEqual(shown(), []);
});
