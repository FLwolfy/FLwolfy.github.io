import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import stylus from 'stylus';

test('grid tiers share base-unit geometry and fit at their lower thresholds', () => {
  const cssDir = new URL('../theme/source/css/', import.meta.url);
  const read = name => readFileSync(new URL(name, cssDir), 'utf8');
  const css = stylus.render(read('_scale.styl') + read('_grid.styl'));
  assert.match(css, /--layout-width: min\(var\(--grid-container\), calc\(100% - 2 \* var\(--grid-margin\)\)\);/);
  const tiers = [...css.matchAll(/--grid-tier: (\w+);\s+--grid-columns: (\d+);\s+--grid-column: (\d+)px;\s+--grid-gutter: (\d+)px;\s+--grid-margin: (\d+)px;\s+--grid-container: (\d+)px;/g)];
  assert.deepEqual(tiers.map(([, name]) => name), ['phone', 'tablet', 'desktop', 'wide']);
  const thresholds = [344, 768, 1200, 1600];
  for (const [i, [, , count, column, gutter, margin, container]] of tiers.entries()) {
    for (const value of [column, gutter, margin, container]) assert.equal(Number(value) % 8, 0);
    assert.equal(Number(container), count * column + (count - 1) * gutter);
    assert.ok(Number(container) + 2 * margin <= thresholds[i]);
  }
  assert.deepEqual([...css.matchAll(/@media \(min-width: (\d+)px\)/g)].map(match => Number(match[1])), thresholds.slice(1));
  assert.match(css, /--grid-debug-row: 32px/);
  assert.match(css, /\.debug-grid-overlay \{[^}]*inset: 0;[^}]*--debug-grid-start: calc\(\(100% - var\(--layout-width\)\) \/ 2\);/);
});
