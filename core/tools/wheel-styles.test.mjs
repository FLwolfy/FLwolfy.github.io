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
  assert.match(css, /\.osu-container \{[^}]*grid-template-columns: 43% 57%;/);
  assert.match(css, /\.osu-container \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(css, /\.wheel-covers \{[^}]*background: linear-gradient/);
  assert.match(css, /\.wheel-covers \.wheel-hero-cover \{[^}]*transition: opacity/);
  assert.match(css, /\.wheel-covers \.wheel-hero-cover\.is-current \{\s*opacity: 1;/);
  assert.doesNotMatch(css, /\.osu-container::before|\.track-detail/);
});

test('wheel cards are slanted and selected cards are accented in both themes', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*--wheel-card-surface: linear-gradient\(105deg, var\(--grey-0\), var\(--grey-1-a7\)\);/);
  assert.match(css, /\[data-theme="dark"\] \.osu-container \{[^}]*--wheel-card-surface: linear-gradient\(105deg, var\(--grey-1\), var\(--grey-0-a7\)\);/);
  assert.match(css, /\.track::before,\s*\.track::after \{[^}]*transform: skewX\(-10deg\);/);
  assert.match(css, /\.track\.active::before \{[^}]*background: var\(--wheel-card-current\);/);
});
