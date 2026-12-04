import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import stylus from 'stylus';

const cssFolder = fileURLToPath(new URL('../theme/source/css/', import.meta.url));

test('song selection fills the hero without a popup and keeps a clipped glass wedge and crossfading cover', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.blog-wheel-hero #header \{[^}]*height: 100dvh;/);
  assert.match(css, /\.osu-container \{[^}]*position: absolute;/);
  assert.doesNotMatch(css, /\.osu-container \{[^}]*(?:border|box-shadow|background):/);
  assert.match(css, /\.wheel-hero-cover \{[^}]*filter: blur\(16px\)/);
  assert.match(css, /\.wheel-hero-cover \{[^}]*transition: opacity/);
  assert.match(css, /\.wheel-hero-cover\.is-current \{\s*opacity: 1;/);
  assert.match(css, /\.osu-wheel \{[^}]*right: 0;/);
  assert.match(css, /\.wheel-post-summary \{[^}]*left: 0;[^}]*clip-path: polygon[^}]*backdrop-filter: blur/);
});

test('only the centered card has the chevron and its expanded metadata strip', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.lazer-card \{[^}]*clip-path: polygon/);
  assert.match(css, /\.lazer-card::after \{[^}]*linear-gradient\(90deg/);
  assert.match(css, /\.track\.active \.lazer-card::before \{[^}]*content: '›'/);
  assert.match(css, /\.lazer-expanded \{[^}]*display: none;/);
  assert.match(css, /\.track\.active \.lazer-expanded \{[^}]*display: flex;/);
});
