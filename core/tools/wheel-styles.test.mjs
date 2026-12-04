import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import stylus from 'stylus';

const cssFolder = fileURLToPath(new URL('../theme/source/css/', import.meta.url));

test('wheel uses the page grid without its popup frame and shows the hero cover separately', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*width: var\(--layout-width\);/);
  assert.match(css, /\.osu-container \{[^}]*position: absolute;/);
  assert.doesNotMatch(css, /\.osu-container \{[^}]*(?:border|box-shadow|background):/);
  assert.match(css, /\.blog-wheel-hero \.wheel-hero-cover \{[^}]*transition: opacity/);
  assert.match(css, /\.blog-wheel-hero \.wheel-hero-cover\.is-current \{\s*opacity: 1;/);
  assert.match(css, /\.osu-wheel \{[^}]*right: 0;/);
  assert.match(css, /\.track-detail \{[^}]*left: 0;/);
  assert.match(css, /\.track \{[^}]*backdrop-filter: blur\(6px\);/);
  assert.match(css, /\.osu-timeline \{[^}]*background: var\(--grey-1-a5\);/);
});

test('original light and dark card and detail surfaces are retained', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*--wheel-detail-surface: var\(--grey-0\);[^}]*--wheel-inactive-tint: var\(--grey-1-a5\);/);
  assert.match(css, /\[data-theme="dark"\] \.osu-container \{[^}]*--wheel-detail-surface: var\(--grey-0-a7\);[^}]*--wheel-inactive-tint: rgba\(18,18,24,0\.82\);/);
  assert.match(css, /\.track-detail \{[^}]*background: var\(--wheel-detail-surface\);/);
  assert.match(css, /\.track::after \{[^}]*background: var\(--wheel-inactive-tint\);/);
});
