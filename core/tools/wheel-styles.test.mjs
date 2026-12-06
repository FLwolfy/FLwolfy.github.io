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
  assert.match(css, /\.osu-container \{[^}]*--wheel-card-ink: var\(--text-color\);[^}]*--wheel-card-base: color-mix\(in srgb, var\(--grey-1\) 25%, transparent\);[^}]*--wheel-card-shadow: var\(--grey-6-a2\);[^}]*--wheel-card-scrim: color-mix\(in srgb, var\(--grey-1\) 87%, transparent\);[^}]*--wheel-card-veil: var\(--wheel-card-base\);/);
  assert.match(css, /\[data-theme="dark"\] \.osu-container \{[^}]*--wheel-card-ink: #fbfdff;[^}]*--wheel-card-base: rgba\(27,31,39,0\.87\);[^}]*--wheel-card-shadow: rgba\(17,26,48,0\.25\);[^}]*--wheel-card-scrim: rgba\(27,31,39,0\.87\);[^}]*--wheel-card-veil: rgba\(17,26,48,0\.25\);/);
  assert.match(css, /\.wheel-card \{[^}]*color: var\(--wheel-card-ink\);[^}]*background: var\(--wheel-card-base\);[^}]*box-shadow: [^;]*var\(--wheel-card-shadow\);/);
  assert.match(css, /\.wheel-card::after \{[^}]*background: linear-gradient\(90deg, var\(--wheel-card-scrim\), var\(--wheel-card-veil\) 62%, transparent\);/);
  assert.match(css, /\.wheel-card:has\(\.wheel-card-cover:not\(\[hidden\]\)\) \{[^}]*background: transparent;/);
  assert.match(css, /\.wheel-card:has\(\.wheel-card-cover:not\(\[hidden\]\)\)::after \{[^}]*background: linear-gradient\(90deg, var\(--wheel-surface\), color-mix\(in srgb, var\(--wheel-surface\) 28\.8%, transparent\) 62%, transparent\);[^}]*opacity: 0\.25;/);
  assert.match(css, /\[data-theme="dark"\] \.wheel-card:has\(\.wheel-card-cover:not\(\[hidden\]\)\) \{[^}]*--wheel-card-text-shadow: 0 0 4px var\(--landscape-ink\);/);
  assert.match(css, /\.wheel-card-text \{[^}]*text-shadow: var\(--wheel-card-text-shadow, none\);/);
  assert.equal((css.match(/--wheel-card-text-shadow:/g) || []).length, 1);
  assert.match(css, /\.wheel-card-cover \{[^}]*object-fit: cover;/);
  assert.doesNotMatch(css, /\.wheel-card-cover \{[^}]*filter:/);
  const tab = css.match(/\.track\.active \.wheel-card \.wheel-card-arrow \{([^}]+)\}/)[1];
  const more = pageCss.match(/\.segments > \.item:nth-child\(even\) \.btn \{([^}]+)\}/)[1];
  assert.match(tab, /font-size: 2em;/);
  assert.match(css, /\.wheel-card-glow \{[^}]*opacity: 0;[^}]*box-shadow: inset 0 0 0 2px var\(--landscape-glow\)/);
  assert.doesNotMatch(css, /\.track\.active \.wheel-card::before/);
  assert.match(tab, /border-radius: 0 16px 16px 0;/);
  for (const property of ['color', 'background-image']) {
    const declaration = new RegExp(`\\n  ${property}: ([^;]+);`);
    assert.equal(tab.match(declaration)[1], more.match(declaration)[1]);
  }
  assert.doesNotMatch(css, /lazer|difficulty/);
});

test('the wheel uses its panel bounds and the fish stay in the main hero', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-wheel \{[^}]*bottom: 0;/);
  assert.match(css, /\.blog-wheel-hero #waves \{[^}]*z-index: 1;[^}]*pointer-events: none;/);
  const script = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /#waves \+ main|--wheel-viewport-bottom/);
  assert.match(script, /panel.addEventListener\('browse-panel-open', startAnimation\)/);
  const fish = readFileSync(new URL('../theme/layout/_partials/third-party/fish.pug', import.meta.url), 'utf8');
  assert.match(fish, /page\.contains\('publication-hero'\) \? 'header'/);
  const fishCss = stylus("@import 'fish'").include(cssFolder).render();
  assert.match(fishCss, /\.publication-hero #jsi-flying-fish-container \{[^}]*z-index: 9;[^}]*pointer-events: none;/);
});

test('cover loaders compensate for card transforms and keep a fixed viewport-right gap', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.wheel-card-loader \{[^}]*right: calc\(\(var\(--wheel-card-x\) \+ 12px\) \/ var\(--wheel-card-scale\)\);[^}]*bottom: 8px;/);
  assert.match(css, /\.wheel-card-text \{[^}]*padding: 0 var\(--wheel-card-padding-inline\);/);
  assert.match(css, /\.osu-container \{[^}]*--wheel-card-padding-inline: 24px;/);
  assert.match(css, /\.osu-container \{[^}]*--wheel-card-height: 72px;[^}]*--wheel-card-padding-inline: 16px;/);
  const script = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  assert.match(script, /setProperty\('--wheel-card-x', visual\.x \+ 'px'\);\s*track\.style\.setProperty\('--wheel-card-scale', visual\.scale\);/);
});

test('desktop wedges share the same slant and phones stack only the controls and wheel', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.osu-container \{[^}]*inset: 0;/);
  assert.doesNotMatch(css, /\.osu-container \{[^}]*bottom:/);
  assert.match(css, /\.wheel-preview-column,\s*\.wheel-controls \{[^}]*top: 0;/);
  assert.match(css, /\.wheel-post-summary \{[^}]*padding: 16px 14% 16px 20px;/);
  assert.match(css, /\.wheel-controls \{[^}]*padding: 4px 8px 8px;/);
  assert.match(css, /--wheel-panel-angle: 11deg;[^}]*--wheel-panel-slant: skewX\(calc\(0deg - var\(--wheel-panel-angle\)\)\)/);
  assert.match(css, /\.wheel-dropdown-row \{[^}]*translate: var\(--wheel-filter-row-shift, 0\) 0;/);
  assert.match(css, /\.wheel-post-summary::before,\s*\.wheel-panel-backdrop::before \{[^}]*border-radius: 8px;[^}]*background: var\(--wheel-preview\);[^}]*backdrop-filter: blur\(16px\);[^}]*transform: var\(--wheel-panel-slant\)/);
  assert.match(css, /\.wheel-post-summary::before \{[^}]*transform-origin: top right;/);
  assert.match(css, /\.wheel-controls \{[^}]*right: 0;/);
  assert.match(css, /\.wheel-panel-backdrop::before \{[^}]*transform-origin: top left;/);
  assert.match(css, /\.wheel-search-row::before,\s*\.wheel-dropdown-trigger::before,\s*\.wheel-dropdown-name::before \{[^}]*border-radius: 8px;[^}]*transform: var\(--wheel-panel-slant\)/);
  assert.match(css, /\.wheel-dropdown-menu \{[^}]*background: var\(--wheel-surface\);[^}]*border-radius: 8px;/);
  assert.match(css, /--wheel-panel-slant: none/);
  assert.match(css, /\.wheel-search-button \{[^}]*background: transparent;/);
  assert.match(css, /@media not all and \(min-width: 768px\) \{\s*\.osu-container \{[^}]*\}\s*\.wheel-preview-column \{\s*display: none;/);
  assert.match(css, /--wheel-viewport-top: var\(--wheel-controls-bottom, var\(--wheel-controls-height\)\);/);
  assert.doesNotMatch(css, /--wheel-mobile-preview-height/);
  assert.match(css, /\.wheel-preview-column \{[^}]*left: 0;[^}]*bottom: 0;/);
  assert.match(css, /\.wheel-preview-column \{[^}]*width: 50vw;[^}]*max-width: 60%;/);
  assert.match(css, /\.wheel-description \{[^}]*-webkit-line-clamp: 2;/);
  assert.match(css, /\.wheel-description:empty \{\s*display: none;/);
  assert.match(css, /\.wheel-info \{\s*overflow: clip;/);
  assert.match(css, /\.track-detail \{[^}]*width: 81\.4%;[^}]*align-self: flex-start;[^}]*border-radius: 0 8px 0 0;[^}]*background: var\(--grey-0-a7\);/);
  assert.doesNotMatch(css, /\.track-detail \{[^}]*\bborder(?:-(?!radius)[\w-]+)?:/);
  assert.match(css, /\.track-detail \{[^}]*overflow: clip;/);
  assert.doesNotMatch(css, /\.track-detail::before|\.track-detail \{[^}]*\btransform:/);
  assert.match(css, /\.track-detail \{[^}]*overflow: clip;[^}]*mask-image: linear-gradient\(to bottom,[^}]*86%, transparent\)/);
  assert.match(css, /\.wheel-preview-frame \{[^}]*position: absolute;[^}]*pointer-events: none;/);
  assert.doesNotMatch(css, /\[data-theme="(?:light|dark)"\] \.track-detail \{[^}]*background:/);
  assert.doesNotMatch(css, /translateX\(-101%\)/);
  assert.match(css, /\.wheel-preview-loader \{[^}]*justify-content: center;[^}]*align-items: center;/);
  assert.match(css, /\.osu-timeline \{\s*display: flex;[^}]*translate: var\(--wheel-timeline-row-shift, 0\) 0;/);
  assert.match(css, /\.wheel-controls \{\s*left: 0;[^}]*padding-inline: 16px;/);
  assert.match(css, /--wheel-card-indent: 15%;\s*--wheel-card-gutter: 0%;/);
  assert.match(css, /--wheel-card-gutter: 16px;/);
  assert.match(css, /\.wheel-card \{[^}]*margin-left: calc\(var\(--wheel-card-indent\) \+ var\(--wheel-card-gutter\)\);/);
  assert.match(css, /\.track\.active \.wheel-card \{\s*margin-left: var\(--wheel-card-gutter\);/);
  assert.match(css, /\.wheel-panel-backdrop::before \{\s*inset: 0;\s*transform: none;/);
});

test('the read-only article preview uses the compact wheel typography', () => {
  const file = fileURLToPath(new URL('../theme/source/css/post.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file)
    .define('hexo-config', function (key) {
      return key.val === 'index.cover' || key.val === 'footer.icon.color' ? 'none' : false;
    })
    .render();
  assert.match(css, /\.wheel-preview-document \.article \.md \{[^}]*font-size: 0\.9em;[^}]*line-height: 1\.42;/);
  assert.match(css, /\.wheel-preview-document \.article \.md :is\(h1,[^}]*margin: 4px 0;[^}]*font-size: 0\.92em;/);
  assert.match(css, /\.wheel-preview-document \.article \.md p \{\s*margin: 0 0 4px;/);
});

test('the slanted frosted wheel surface owns pointer scrolling without clipping cards', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.wheel-scroll-surface \{[^}]*top: var\(--wheel-viewport-top\);[^}]*bottom: 0;[^}]*clip-path: polygon\([^;]*0?\.076% 45\.3%, 0?\.044% 45\.15%, 0?\.032% 45%, 0?\.034% 44\.85%, 0?\.053% 44\.7%\);[^}]*backdrop-filter: blur\(4px\);[^}]*pointer-events: auto;/);
  assert.match(css, /\.wheel-scroll-surface \{[^}]*background: color-mix\(in srgb, var\(--grey-0\) 24%, transparent\);/);
  assert.match(css, /\[data-open\] \.is-wheel-revealed \.osu-wheel\.is-wheel-ready,\s*\[data-open\] \.is-wheel-revealed \.wheel-scroll-surface \{\s*animation: wheel-enter-right 0?\.38s ease-out both;/);
  assert.match(css, /\.osu-container:not\(\.is-wheel-revealed\) \.wheel-scroll-surface \{\s*opacity: 0;/);
  assert.match(css, /\.wheel-index-loader,\s*\.wheel-search-status \{[^}]*place-items: center;/);
  assert.match(css, /\.wheel-index-loader\[hidden\] \{\s*display: none;\s*opacity: 0;/);
  assert.match(css, /\.wheel-index-loader \{\s*transition: opacity 0?\.18s ease-out, display 0?\.18s allow-discrete;/);
  assert.match(css, /@keyframes wheel-enter-right \{\s*from \{[^}]*translateX\(16px\)/);
  assert.match(css, /@keyframes wheel-enter-top \{\s*from \{[^}]*translateY\(-16px\)/);
  assert.match(css, /\[data-open\] \.is-wheel-revealed \.track-detail \{\s*animation: wheel-enter-left /);
  assert.match(css, /\.is-wheel-moving \.wheel-info \{\s*opacity: 0;\s*\}\s*\.wheel-info \{\s*transition: opacity 0?\.18s ease-out;/);
  assert.match(css, /\.wheel-dropdown-row \{\s*z-index: 1;[^}]*translate: var\(--wheel-filter-row-shift, 0\) 0;/);
  assert.match(css, /\.wheel-dropdown-menu \{[^}]*position: absolute;[^}]*pointer-events: auto;/);
  assert.match(css, /\.osu-timeline input \{[^}]*width: 100%;[^}]*center\s*\/\s*100% 1px no-repeat;[^}]*cursor: pointer;[^}]*outline: none;/);
  assert.match(css, /\.osu-timeline input::-webkit-slider-thumb \{[^}]*cursor: pointer;/);
  assert.match(css, /\.osu-timeline input::-moz-range-thumb \{[^}]*cursor: pointer;/);
  assert.match(css, /\.osu-timeline input:focus-visible::-webkit-slider-thumb \{[^}]*outline: 1px solid var\(--wheel-line\);/);
  assert.match(css, /\.osu-timeline input:focus-visible::-moz-range-thumb \{[^}]*outline: 1px solid var\(--wheel-line\);/);
  assert.match(css, /\.wheel-card \{[^}]*cursor: default;/);
  assert.match(css, /\.track\.is-selected \.wheel-card \{\s*cursor: pointer;/);
  assert.match(css, /\.osu-wheel \{[^}]*pointer-events: none;/);
  assert.match(css, /\.wheel-card \{[^}]*pointer-events: auto;/);
  const script = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const markup = readFileSync(new URL('../theme/layout/_partials/third-party/track.pug', import.meta.url), 'utf8');
  assert.match(markup, /^ {8}\.wheel-dropdown-row\n(?: {12}[^\n]+\n)+ {8}\.osu-timeline\(hidden\)\n {12}input#osu-timeline-slider[^\n]+\n {4}\.wheel-scroll-surface/m);
  assert.match(script, /clientX - rect\.left - thumbWidth \/ 2/);
  assert.match(script, /timelineSlider\.addEventListener\('keydown', handleKey\)/);
  assert.match(script, /timelineSlider\.addEventListener\('pointerdown', \(e\) => \{[\s\S]*?e\.preventDefault\(\);\s*timelineSlider\.blur\(\);[\s\S]*?else scrollToSelection\(Math\.round\(sliderOffset\(point, travel\)\)\);/);
  assert.match(script, /elementsFromPoint\(x, y\)\.includes\(scrollSurface\)/);
  assert.match(script, /function handleWheel\(e\)[\s\S]*?if \([^;]*!isOverScrollSurface\(e\.clientX, e\.clientY\)\) return;\s*e\.preventDefault\(\)/);
});

test('hero search replaces native field decoration and highlights with themed styles', () => {
  const file = fileURLToPath(new URL('../theme/source/css/track.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).include(cssFolder).set('filename', file).render();
  assert.match(css, /\.wheel-search input \{[^}]*appearance: none;[^}]*outline: none;/);
  assert.match(css, /\.wheel-search input::-webkit-search-decoration,\s*\.wheel-search input::-webkit-search-cancel-button \{\s*display: none;/);
  assert.match(css, /\.wheel-search-row:focus-within::before \{[^}]*border-color: var\(--wheel-line\);/);
  assert.match(css, /\.wheel-search-row::before,\s*\.wheel-dropdown-trigger::before \{[^}]*border: [^;]+var\(--wheel-line\)/);
  assert.match(css, /\.wheel-card-excerpt mark \{[^}]*background: color-mix\(in srgb, var\(--wheel-line\)[^}]*color: var\(--grey-9\);/);
});
