import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import stylus from 'stylus';

const cssFolder = fileURLToPath(new URL('../theme/source/css/', import.meta.url));

test('wheel uses the page grid and preserves distinct cover treatments by theme', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*width: var\(--layout-width\);/);
  assert.match(css, /\.osu-container \{[^}]*--wheel-cover-opacity: 0;/);
  assert.match(css, /\[data-theme="dark"\] \.osu-container \{[^}]*--wheel-cover-opacity: 0\.3;/);
  assert.match(css, /\.osu-container::before \{[^}]*filter: blur\(6px\);/);
  assert.match(css, /\.osu-container\.show-bg::before \{[^}]*opacity: var\(--wheel-cover-opacity\);/);
  assert.match(css, /\.track \{[^}]*backdrop-filter: blur\(6px\);/);
  assert.match(css, /\.osu-timeline \{[^}]*background: var\(--grey-1-a5\);/);
});

test('light wheel surfaces block background imagery, while dark keeps the translucent treatment', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*--wheel-panel-surface: linear-gradient\(135deg, var\(--grey-0\), var\(--grey-1\)\);[^}]*--wheel-detail-surface: var\(--grey-0\);[^}]*--wheel-inactive-tint: var\(--grey-1-a5\);/);
  assert.match(css, /\[data-theme="dark"\] \.osu-container \{[^}]*--wheel-panel-surface: var\(--grey-1-a5\);[^}]*--wheel-detail-surface: var\(--grey-0-a7\);[^}]*--wheel-inactive-tint: rgba\(18,18,24,0\.82\);/);
  assert.match(css, /\.track-detail \{[^}]*background: var\(--wheel-detail-surface\);/);
  assert.match(css, /\.track::after \{[^}]*background: var\(--wheel-inactive-tint\);/);
});
