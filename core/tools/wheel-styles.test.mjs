import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import stylus from 'stylus';

const cssFolder = fileURLToPath(new URL('../theme/source/css/', import.meta.url));

test('post selection leaves the shared header height alone and keeps its crossfading cover', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.doesNotMatch(css, /#header[^\n]*\{[^}]*height:/);
  assert.match(css, /\.osu-container \{[^}]*position: absolute;/);
  assert.doesNotMatch(css, /\.osu-container \{[^}]*(?:border|box-shadow|background):/);
  assert.match(css, /\.wheel-hero-cover \{[^}]*filter: blur\(16px\)/);
  assert.match(css, /\.wheel-hero-cover \{[^}]*transition: opacity/);
  assert.match(css, /\.wheel-hero-cover\.is-current \{\s*opacity: 1;/);
  assert.match(css, /\.osu-wheel \{[^}]*right: 0;/);
  assert.match(css, /\.wheel-post-summary \{[^}]*border-radius:[^}]*backdrop-filter: blur/);
});

test('curved cards keep their cover treatment, metadata and a selection line', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /--wheel-card-height: 92px/);
  assert.match(css, /\.wheel-card \{[^}]*border-radius:/);
  assert.match(css, /\.wheel-card::after \{[^}]*linear-gradient\(90deg/);
  assert.match(css, /\.wheel-card-cover \{[^}]*object-fit: cover;/);
  assert.match(css, /\.track\.active \.wheel-card::before \{[^}]*background: var\(--wheel-line\)/);
  assert.doesNotMatch(css, /lazer|difficulty/);
});
