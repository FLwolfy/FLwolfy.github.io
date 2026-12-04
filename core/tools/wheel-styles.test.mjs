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
});

test('straight-edged cards use the article card radius and keep their cover treatment and selection strip', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /--wheel-card-height: 92px/);
  const page = fileURLToPath(new URL('../theme/source/css/page.styl', import.meta.url));
  const pageCss = stylus(readFileSync(page, 'utf8')).include(cssFolder).set('filename', page)
    .define('hexo-config', function (key) {
      return key.val === 'index.cover' || key.val === 'footer.icon.color' ? 'none' : false;
    })
    .render();
  const article = pageCss.match(/\.segments > \.item \{\s*display: flex;[^}]+\}/)[0];
  const articleRadius = [...article.matchAll(/border-radius: ([^;]+);/g)].at(-1)[1];
  assert.doesNotMatch(css, /\.wheel-card \{[^}]*clip-path:/);
  assert.equal(css.match(/\.wheel-card \{[^}]*border-radius: ([^;]+);/)[1], articleRadius);
  assert.match(css, /\.wheel-card::after \{[^}]*linear-gradient\(90deg/);
  assert.match(css, /\.wheel-card-cover \{[^}]*object-fit: cover;/);
  assert.match(css, /\.track\.active \.wheel-card::before \{[^}]*content: '›';[^}]*background: var\(--wheel-marker\)/);
  assert.doesNotMatch(css, /lazer|difficulty/);
});

test('the hero panels use mirrored frosted wedges behind the nav and matching 8px corners', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*inset: 56px 0/);
  assert.match(css, /\.wheel-post-summary,\s*\.wheel-controls \{[^}]*top: -56px;[^}]*border-radius: 8px;[^}]*background: var\(--wheel-preview\);[^}]*backdrop-filter: blur\(16px\)/);
  assert.match(css, /\.wheel-post-summary \{[^}]*clip-path: polygon\(0 0, 100% 0, 94% 100%, 0 100%\)/);
  assert.match(css, /\.wheel-controls \{[^}]*right: 0;/);
  assert.match(css, /\.wheel-controls \{[^}]*clip-path: polygon\(0 0, 100% 0, 100% 100%, 6% 100%\)/);
  assert.match(css, /\.wheel-search-row,\s*\.wheel-dropdown-row label \{[^}]*background: var\(--wheel-surface\);[^}]*border-radius: 8px;/);
  assert.match(css, /\.wheel-search-button \{[^}]*background: transparent;/);
});
