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
