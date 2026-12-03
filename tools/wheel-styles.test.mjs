import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import stylus from 'stylus';

test('wheel uses the page grid and preserves distinct cover treatments by theme', () => {
  const file = fileURLToPath(new URL('../source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*width: var\(--layout-width\);/);
  assert.match(css, /\.osu-container \{[^}]*--wheel-cover-opacity: 0\.2;/);
  assert.match(css, /\[data-theme="dark"\] \.osu-container \{[^}]*--wheel-cover-opacity: 0\.3;/);
  assert.match(css, /\.osu-container::before \{[^}]*filter: blur\(6px\);/);
  assert.match(css, /\.osu-container\.show-bg::before \{[^}]*opacity: var\(--wheel-cover-opacity\);/);
  assert.match(css, /\.track \{[^}]*backdrop-filter: blur\(6px\);/);
  assert.match(css, /\.osu-timeline \{[^}]*background: var\(--grey-1-a5\);/);
});
