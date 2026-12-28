import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import stylus from 'stylus';
import yaml from 'js-yaml';

test('landing opts out of content below the hero and fits the dynamic viewport', () => {
  const landing = readFileSync(new URL('../theme/layout/landing.pug', import.meta.url), 'utf8');
  assert.match(landing, /extends _partials\/layout\.pug\n/);
  assert.match(landing, /block pageStyles\n\s*!= _css\('post\.css'\)/);
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  assert.match(layout, /if transitionInk && \(transitionEnabled \|\| \(page\.landingOnly && theme\.widgets\.titleTyping\)\)\n\s+script\(src=.*\/vendor\/aquainkgl\/renderer\.js'\) defer\)\n\s+script\(src=.*\/landing-ink\.js'\) defer\)/);
  const heroTitle = readFileSync(new URL('../theme/layout/_mixin/hero-title.pug', import.meta.url), 'utf8');
  assert.match(landing, /\+heroTitle\(homeName, page\.home\.subtitle\)\(data-typing-delay=/);
  assert.match(heroTitle, /h1\.home-title.*\n\s*span\.home-title-text.*= label/);
  assert.doesNotMatch(landing, /a\.logo\b/);
  assert.match(heroTitle, /if subtitle\n\s+p\.meta\.home-subtitle.*subtitle/);
  assert.match(landing, /^block belowHero\n\s+#waves\n\s+svg\(class="waves"/m);
  assert.match(landing, /^block landingEffects\n\s+if theme\.widgets\.fish && page\.home\.fish\n\s+!= partial\('_partials\/third-party\/fish\.pug'\)\n\s+if theme\.widgets\.petalsImage\n\s+script\(src=.*\/petals\.js'/m);
  assert.match(layout, /^\s+block landingEffects$/m);
  assert.doesNotMatch(layout, /fish\.pug|petals\.js|gentle-wave/);
  const dom = readFileSync(new URL('../theme/client/pjax/domInit.ts', import.meta.url), 'utf8');
  assert.match(dom, /const waves = document\.getElementById\('waves'\)\s+if \(waves\) \{[\s\S]*?\.observe\(waves\)/);
  const siteInit = readFileSync(new URL('../theme/client/pjax/siteInit.ts', import.meta.url), 'utf8');
  assert.match(siteInit, /if \(__shokax_fireworks__ && document\.documentElement\.classList\.contains\('landing-only'\)\) \{\s*import\('mouse-firework'\)/);
  const scripts = readFileSync(new URL('../theme/scripts/generaters/script.js', import.meta.url), 'utf8');
  assert.match(scripts, /const landingScripts = new Set\(Object\.entries\(resultApp\.metafile\.outputs\)[\s\S]*?mouse-firework/);
  assert.match(scripts, /'preloadjs'[\s\S]*?&& !landingScripts\.has\(basename\(file\.path\)\)/);
  const ridge = readFileSync(new URL('../theme/layout/_mixin/activity-ridge.pug', import.meta.url), 'utf8');
  assert.match(ridge, /data-activity=mountain\.activity/);
  assert.doesNotMatch(landing, /hero-backdrop/);
  assert.match(landing, /if page\.home\.sky\n\s*- var sky = page\.home\.sky\n\s*\.hero-sky.*--hero-sky-height:.*sky\.fadeEnd.*--hero-sky-fade-start:.*sky\.fadeStart.*--hero-sky-image:.*sky\.image/);
  assert.match(landing, /--hero-sky-light-opacity: \$\{sky\.lightOpacity == null \? 1 : sky\.lightOpacity\}/);
  assert.match(ridge, /path\.mountain-ridge-hit\(d=mountain\.edge vector-effect="non-scaling-stroke"\)/);
  assert.match(ridge, /\.ridge-tooltip-heading\n\s+strong\.ridge-tooltip-hour\n\s+if icon\n\s+i\.ic\(class='i-' \+ icon aria-hidden="true"\)/);
  assert.match(landing, /\+activityRidge\(page\.mountains, 'github'\)/);
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const css = stylus("@import '_variables'\n@import '_mixins'\n@import '_common/scaffolding/animate'\n@import '_common/outline/header/header'").include(cssDir).render();
  assert.match(css, /\.landing-only #container \{\s*height: 100vh;\s*height: 100dvh;/);
  assert.match(css, /\.landing-only #brand \.home-title,\s*\.publication-hero #brand \.home-title \{[^}]*font-size: [^;]+;[^}]*line-height: 1\.2;/);
  assert.match(css, /\.publication-hero #header \{\s*height: 100vh;\s*height: 100dvh;/);
  assert.match(css, /\.publication-hero #brand \{[^}]*height: calc\(100% - var\(--hero-title-inset\)\)/);
  assert.match(css, /\.landing-only,\s*\.landing-only body \{\s*overflow: clip;/);
  assert.match(css, /\.landing-only,\s*\.landing-only body \{[^}]*overscroll-behavior: none;/);
  assert.match(css, /\.landing-only \.hero-landscape \{[^}]*fill: var\(--landscape-ink\);/);
  assert.match(css, /\.landing-only \.hero-ink \{[^}]*width: 100%;[^}]*height: 100%;[^}]*pointer-events: none;/);
  assert.match(css, /\.landing-only\[data-theme="dark"\] \.hero-ink \{\s*filter: brightness\(var\(--landing-ink-brightness\)\);/);
  assert.match(css, /\.landing-only #imgs \{[^}]*background: linear-gradient\(var\(--landscape-sky\), var\(--landscape-mist\) 125%\);/);
  assert.match(css, /\.landing-only \.hero-sky \{[^}]*height: var\(--hero-sky-height\);[^}]*background: center top\s*\/\s*cover no-repeat var\(--hero-sky-image\);[^}]*mask-image: linear-gradient\(var\(--grey-9\) var\(--hero-sky-fade-start\), transparent\);/);
  assert.match(css, /\.landing-only:not\(\[data-theme="dark"\]\) \.hero-sky \{\s*opacity: var\(--hero-sky-light-opacity, 1\);/);
  assert.match(css, /\.landing-only:has\(\.hero-sky\) #nav:not\(\.show\) \{\s*background: color-mix\(in srgb, var\(--landscape-sky\) 75%, transparent\);\s*backdrop-filter: blur\(20px\);/);
  assert.match(css, /\.landing-only \.hero-landscape \.mountain-layer:nth-child\(2\) \.mountain-body\s*\{[^}]*filter: blur\(12px\);/);
  const mountainFills = [
    'var(--grey-7)',
    'color-mix(in srgb, var(--landscape-ink), var(--landscape-mist) 25%)',
    'color-mix(in srgb, var(--landscape-ink), var(--landscape-mist) 55%)',
    'var(--landscape-mist)',
    'color-mix(in srgb, var(--landscape-mist), var(--grey-3) 45%)',
  ];
  for (const [index, opacity] of [0.12, 0.26, 0.38, 0.5, 0.66].entries()) {
    const layer = ` .hero-landscape .mountain-layer:nth-child(${index + 1}) .mountain-body {\n`;
    assert.ok(css.split(`.landing-only${layer}`)[1]?.split('}')[0].includes(`opacity: ${opacity};`));
    assert.ok(css.includes(`.landing-only:not([data-theme="dark"])${layer}  fill: ${mountainFills[index]};`));
  }
  const typing = readFileSync(new URL('../theme/layout/_partials/third-party/binft.pug', import.meta.url), 'utf8');
  assert.doesNotMatch(typing, /onNearEnd:/);
  assert.match(typing, /onComplete: \(\) => \{\s*skip.abort\(\);\s*root.classList.add\('home-intro-typed'\);\s*const arrive = \(\) => root.classList.add\('home-intro-arriving'\);\s*if \(window.playLandingInk\) window.playLandingInk\(document.getElementById\('imgs'\), title, arrive\);\s*else arrive\(\);/);
  assert.match(typing, /document.addEventListener\('home-intro-skip', finish, \{ signal: skip.signal \}\);/);
  assert.match(css, /\.landing-only\.home-intro:not\(\.home-intro-typed\) \.home-subtitle/);
  assert.match(css, /\.landing-only\.home-intro-typed \.home-subtitle \{\s*animation: landing-fade-in /);
  const home = yaml.load(readFileSync(new URL('../../home/home.yml', import.meta.url), 'utf8'));
  assert.equal(home.intro.typingDelay, 60);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.landing-only\.home-intro:not\(\.home-intro-arriving\)[^{}]*\{\s*visibility: hidden;/);
  assert.match(css, /\.landing-only\.home-intro-arriving #nav \{\s*animation: landing-nav-in /);
  assert.match(css, /\.landing-only\.home-intro-arriving #waves \{\s*animation: landing-water-in /);
  assert.match(css, /\.landing-only\.home-intro-arriving \.hero-landscape \{\s*animation: landing-mountains-in /);
  assert.match(css, /\.landing-only\.home-intro:not\(\.home-intro-arriving\) :is\([^)]*\.hero-sky[^)]*\) \{\s*visibility: hidden;/);
  assert.match(css, /\.landing-only\.home-intro-arriving \.hero-sky \{\s*animation: landing-fade-in /);
  assert.match(css, /\.landing-only\.home-intro-arriving \.mountain-layer \{[^}]*animation: landscape-breathe 20s/);
  const phaseDelays = [...css.matchAll(/\.mountain-layer:nth-child\(\d\) \{\s*animation-delay: ([\d.]+s);/g)];
  assert.equal(new Set(phaseDelays.map(([, delay]) => delay)).size, 5);
  assert.match(css, /\.mountain-ridge-hit \{[^}]*stroke-width: 20px;\s*pointer-events: none;/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) and \(prefers-reduced-motion: no-preference\) \{\s*\.landing-only:not\(\.home-intro\) \.mountain-ridge-hit,[^{]*\.landing-only \.hero-landscape\[data-ridges-ready\] \.mountain-ridge-hit \{\s*pointer-events: stroke;/);
  assert.match(css, /\.mountain-layer\[data-ridge-active\] > \.mountain-ridge \{\s*opacity: 1;/);
  assert.match(css, /\.ridge-tooltip\[data-visible\] \{\s*opacity: 1;/);
  assert.match(css, /\.ridge-tooltip-heading \{\s*display: flex;\s*align-items: baseline;\s*justify-content: space-between;\s*gap: 8px;/);
  assert.doesNotMatch(css, /\.mountain-body \{[^}]*pointer-events: fill;/);
});

test('the typing effect signals the entrance before the last two characters settle', () => {
  const source = readFileSync(new URL('../theme/source/js/binft.js', import.meta.url), 'utf8');
  const frames = [];
  const document = {
    createElement: () => ({ style: {} }),
    createDocumentFragment: () => ({ appendChild() {} }),
  };
  const effect = runInNewContext(source + '\nbinft;', { document, clearTimeout() {}, setTimeout: (fn, delay) => frames.push([fn, delay]) });
  const title = { textContent: 'Wolfiora', appendChild() {} };
  const entrances = [];
  effect(title, title.textContent, {
    onNearEnd: () => entrances.push(['arrival', title.textContent]),
    onComplete: () => entrances.push(['ink', title.textContent]),
  });
  while (frames.length) {
    const [frame, delay] = frames.shift();
    assert.equal(delay, 75);
    frame();
  }

  assert.deepEqual(entrances, [['arrival', 'Wolfi'], ['ink', 'Wolfiora']]);
  assert.equal(title.textContent, 'Wolfiora');
});

test('skipping the typewriter cancels its pending frame and completes only once', () => {
  const source = readFileSync(new URL('../theme/source/js/binft.js', import.meta.url), 'utf8');
  const frames = new Map();
  let timer = 0;
  const document = {
    createElement: () => ({ style: {} }),
    createDocumentFragment: () => ({ appendChild() {} }),
  };
  const effect = runInNewContext(source + '\nbinft;', {
    document,
    setTimeout: fn => frames.set(++timer, fn) && timer,
    clearTimeout: id => frames.delete(id),
  });
  const title = { textContent: 'Wolfiora', appendChild() {} };
  const ended = [];
  const finish = effect(title, title.textContent, { onComplete: () => ended.push(title.textContent) });
  assert.notEqual(title.textContent, 'Wolfiora');
  assert.equal(frames.size, 1);
  finish();
  finish();
  assert.equal(frames.size, 0);
  assert.deepEqual(ended, ['Wolfiora']);
});

test('landing ink keeps the plain mountain entrance when motion or WebGL is unavailable', () => {
  const source = readFileSync(new URL('../theme/source/js/landing-ink.js', import.meta.url), 'utf8');
  const window = {};
  const motion = { matches: false };
  let attempts = 0;
  let arrivals = 0;
  const arrive = () => { arrivals++; };
  const canvas = {};
  window.createAquaInk = () => (++attempts, null);
  const document = { createElement: () => canvas };
  const getComputedStyle = () => ({ getPropertyValue: token => token === '--landscape-glow' ? 'rgb(255, 219, 255)' : '#b394ab' });
  runInNewContext(source, { window, document, getComputedStyle, matchMedia: () => motion });
  const scene = { getBoundingClientRect: () => ({ width: 1500, height: 900 }) };
  window.playLandingInk(scene, undefined, arrive);
  assert.equal(attempts, 0);
  assert.equal(arrivals, 1);
  motion.matches = true;
  window.playLandingInk(scene, undefined, arrive);
  assert.equal(attempts, 1);
  assert.equal(arrivals, 2);
  assert.equal(canvas.width, 900);
  assert.equal(canvas.height, 540);
});

test('landing ink fires simultaneous, evenly spaced jets with a random rotation and varied shades', () => {
  const source = readFileSync(new URL('../theme/source/js/landing-ink.js', import.meta.url), 'utf8');
  function simulate(hz, rotation = .37, jetCount = 10) {
    const callbacks = new Map();
    const events = () => ({
      addEventListener: (type, fn) => callbacks.set(type, fn),
      removeEventListener: type => callbacks.delete(type),
    });
    let removed = false, disposed = false, draw, randomCalls = 0;
    const canvas = { ...events(), style: { setProperty: (key, val) => { canvas.style[key] = val; } }, setAttribute() {}, remove: () => { removed = true; } };
    const document = { createElement: () => canvas };
    const dye = [], steps = [], arrivals = [];
    let renders = 0;
    const fluid = {
      splat: (x, y, dx, dy, color) => dye.push([x, y, dx, dy, { ...color }]),
      step: dt => steps.push(dt), render() { renders++; },
      dispose: () => { disposed = true; },
    };
    const window = { ...events(), createAquaInk: () => fluid };
    const motion = { ...events(), matches: true };
    runInNewContext(source, {
      window, document, matchMedia: () => motion,
      getComputedStyle: () => ({ getPropertyValue: () => '#d7a8f2' }),
      Math: Object.assign(Object.create(Math), { random: () => randomCalls++ === 0 ? rotation : (randomCalls * .37) % 1 }),
      requestAnimationFrame: fn => { draw = fn; return 1; },
      cancelAnimationFrame: () => { draw = undefined; },
    });
    const scene = {
      getBoundingClientRect: () => ({ left: 10, top: 20, width: 1000, height: 600 }),
      appendChild: node => assert.equal(node, canvas),
    };
    const title = { parentElement: {
      dataset: { inkJets: String(jetCount), inkBrightness: '0.62' },
      getBoundingClientRect: () => ({ left: 300, top: 210, width: 220, height: 100 }),
    } };
    window.playLandingInk(scene, title, () => arrivals.push([dye.length, renders]));
    assert.deepEqual(arrivals, []);
    assert.deepEqual([...callbacks.keys()].sort(), ['change', 'pagehide', 'webglcontextlost']);
    draw(0);
    assert.equal(dye.length, jetCount);
    assert.equal(canvas.style['--landing-ink-brightness'], '0.62');
    assert.equal(steps.length, 1);
    assert.deepEqual(arrivals, [[jetCount, 1]]);
    let frame = 1;
    while (draw && frame <= 6 * hz) draw(frame++ * 1000 / hz);
    assert.ok(Math.abs((frame - 1) / hz - 5) <= 1 / hz);
    assert.ok(removed && disposed);
    assert.equal(callbacks.size, 0);
    assert.deepEqual(arrivals, [[jetCount, 1]]);
    return { dye, steps };
  }

  const baseline = simulate(60);
  assert.equal(simulate(60, .37, 6).dye.length, 6);
  assert.deepEqual(simulate(30), baseline);
  assert.deepEqual(simulate(144), baseline);
  assert.equal(baseline.steps.length, 150);
  assert.equal(baseline.dye.length, 10);
  assert.equal(new Set(baseline.dye.map(([, , , , color]) => color.r)).size, 10);
  const angle = ([, , dx, dy]) => Math.atan2(dy * 600, dx * 1000);
  for (const [rotation, jets] of [[.37, baseline.dye], [.62, simulate(60, .62).dye]]) {
    jets.forEach((jet, index) => {
      const difference = angle(jet) - (rotation + index / 10) * 2 * Math.PI;
      assert.ok(Math.abs(Math.sin(difference / 2)) < 1e-10);
    });
  }
  for (const [x, y, dx, dy] of baseline.dye) {
    assert.ok(Math.abs(x - .4) < .07 && Math.abs(y - .6) < .07);
    assert.ok((x - .4) * dx > 0 && (y - .6) * dy > 0);
  }
  assert.equal(new Set(baseline.dye.map(([, , dx, dy]) => `${Math.sign(dx)},${Math.sign(dy)}`)).size, 4);
});

test('fish, water and falling petals preserve their 60 Hz pace at 30 and 144 Hz', () => {
  function simulate(name, hz, lastFrame = 2000, resume = false, pending = false, reduced = false) {
    const source = readFileSync(new URL(`../theme/source/js/${name}.js`, import.meta.url), 'utf8');
    const draws = [];
    const window = { innerWidth: 1000, innerHeight: 600, scrollY: 0, matchMedia: () => ({ matches: reduced }) };
    const container = { offsetWidth: 1000, offsetHeight: 140, appendChild() {} };
    const context = new Proxy({
      clearRect: () => { draws.length = 0; },
      translate: (...position) => draws.push(position),
      lineTo: (...position) => draws.push(position),
    }, { get: (target, key) => target[key] ?? (() => {}) });
    const canvas = { style: {}, getContext: () => context };
    const document = {
      currentScript: { dataset: { image: 'sakura.png' } },
      createElement: () => canvas,
      getElementById: () => container,
      body: container,
      documentElement: { classList: { contains: name => pending && name === 'page-transition-pending' } },
      addEventListener: (name, fn) => { if (name === 'page-transition-reveal') reveal = fn; },
    };
    const requestAnimationFrame = fn => { draw = fn; return 1; };
    let draw, ready, reveal;
    window.addEventListener = (name, fn) => { if (name === 'DOMContentLoaded') ready = fn; };
    runInNewContext(source + (name === 'fish' ? '\nRENDERER.init();' : ''), {
      window, document, requestAnimationFrame, Image: class {},
      getComputedStyle: () => ({ getPropertyValue: () => '' }),
      Math: Object.assign(Object.create(Math), { random: () => .5 }),
    });
    ready?.();
    if (pending && !reduced) {
      assert.equal(draw, undefined, 'petals do not draw before the ink reveal');
      reveal();
    }
    if (pending) {
      draw(0);
      if (reduced) assert.equal(canvas.style.opacity, 1);
      else assert(canvas.style.opacity > 0 && canvas.style.opacity < 1);
      return;
    }
    for (let i = 0; i <= hz * lastFrame / 1000; i++) draw(i * 1000 / hz);
    if (resume) draw(lastFrame + 30000);
    return { draws, opacity: canvas.style.opacity };
  }

  for (const name of ['fish', 'petals']) {
    const baseline = simulate(name, 60);
    assert.deepEqual(simulate(name, 30), baseline, name);
    assert.deepEqual(simulate(name, 144), baseline, name);
    assert.deepEqual(simulate(name, 60, 2000, true), simulate(name, 60, 2050), name);
  }
  simulate('petals', 60, 0, false, true);
  simulate('petals', 60, 0, false, true, true);
});

test('fish observe the full canvas and pause only after it leaves the viewport', () => {
  const source = readFileSync(new URL('../theme/source/js/fish.js', import.meta.url), 'utf8');
  const canvas = {};
  let callback, observed, frames = 0;
  const canceled = [];
  const renderer = runInNewContext(source + '\nRENDERER;', {
    requestAnimationFrame: () => ++frames,
    cancelAnimationFrame: id => canceled.push(id),
    IntersectionObserver: class {
      constructor(notify) { callback = notify; }
      observe(target) { observed = target; }
    },
  });
  renderer.$canvas = canvas;
  for (const method of ['setParameters', 'reconstructMethods', 'setup', 'bindEvent']) renderer[method] = () => {};
  renderer.init();
  assert.equal(observed, canvas);
  callback([{ isIntersecting: true, intersectionRatio: .001 }]);
  assert.equal(frames, 1);
  assert.deepEqual(canceled, []);
  callback([{ isIntersecting: false, intersectionRatio: 0 }]);
  assert.deepEqual(canceled, [1]);
  callback([{ isIntersecting: true, intersectionRatio: .001 }]);
  assert.equal(frames, 2);
});

test('host widgets are explicitly enabled through theme configuration', () => {
  const site = yaml.load(readFileSync(new URL('../config/theme.yml', import.meta.url), 'utf8'));
  const theme = yaml.load(readFileSync(new URL('../theme/_config.yml', import.meta.url), 'utf8'));
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  const landing = readFileSync(new URL('../theme/layout/landing.pug', import.meta.url), 'utf8');
  for (const widget of ['titleTyping', 'fish', 'osuWheel', 'postCalendar', 'petalsImage']) {
    assert.ok(!theme.widgets[widget] && site.widgets[widget]);
    const template = ['fish', 'petalsImage'].includes(widget) ? landing : layout;
    assert.ok(template.includes(`if theme.widgets.${widget}`));
  }
});

test('the navigation uses the brand instead of a separate home item', () => {
  const site = yaml.load(readFileSync(new URL('../config/theme.yml', import.meta.url), 'utf8'));
  const theme = yaml.load(readFileSync(new URL('../theme/_config.yml', import.meta.url), 'utf8'));
  assert.equal(site.homePath, '/');
  assert.ok(!Object.hasOwn(site.menu, 'home') && !Object.hasOwn(theme.menu, 'home'));
});

test('the shared header links to the configured GitHub profile and can trigger a page-specific browse panel', () => {
  const theme = relative => readFileSync(new URL(`../theme/${relative}`, import.meta.url), 'utf8');
  const header = theme('layout/_partials/header.pug');
  assert.match(header, /var github = site\.data\.home\?\.github\n\s*if github/);
  assert.match(header, /href='https:\/\/github\.com\/' \+ encodeURIComponent\(github\) target="_blank" rel="noopener" aria-label="GitHub"/);
  assert.match(header, /i-github/);
  assert.doesNotMatch(header, /pagefind/);
  assert.match(header, /if browseLabel\n\s*li\.item\.browse\n\s*button#browse-toggle\(type="button" aria-label=browseLabel aria-controls="browse-panel" aria-expanded="false" aria-haspopup="dialog" hidden\)\n\s*i\.ic\.i-search\(aria-hidden="true"\)\n\s*li\(class="item theme"\)/);
  const layout = theme('layout/_partials/layout.pug');
  assert.match(layout, /if hasHeroWheel \|\| hasFilmPanel\n\s*#browse-overlay\.browse-overlay\n\s*#browse-panel\.browse-panel\([^\n]*role="dialog" aria-modal="true" aria-label=browseLabel tabindex="-1" inert\)\n\s*if hasFilmPanel/);
  assert.match(layout, /if worksList\n\s*\+heroTitle\('Portfolio', publication\.works\)\n\s*else if blogList\n\s*\+heroTitle\('Blog', publication\.blog\)/);
  const panel = theme('source/js/browse-panel.js');
  assert.match(panel, /panel\.focus\(\{ preventScroll: true \}\)[\s\S]*trigger\.focus\(\{ preventScroll: true \}\)/);
  assert.match(panel, /event\.key === 'Escape'[\s\S]*?toggle\(false\)/);
  const menu = theme('client/pjax/domInit.ts');
  assert.match(menu, /const overflow = required > available[\s\S]*?toggleAttribute\('data-menu-overflow', overflow\)/);
  assert.match(menu, /menu\.inert = siteNav\.hasAttribute\('data-menu-overflow'\) && !open/);
  const nav = theme('source/css/_common/outline/header/nav.styl');
  assert.match(nav, /inset: 100% 0 auto;/);
  assert.match(nav, /transition: clip-path .22s ease, opacity .22s ease, visibility .22s;[\s\S]*?prefers-reduced-motion: reduce/);
  const links = theme('layout/_partials/sidebar/menu.pug');
  assert.match(links, /<span class="nav-label">/);
  const menuStyles = theme('source/css/_common/outline/header/menu.styl');
  assert.match(menuStyles, /\.nav-label \{[^}]*@extend \$hover-underline;/);
  assert.match(menuStyles, /> a:is\(:hover, :focus-visible\) \.nav-label::before \{\s*width: 100%;/);
  assert.match(menuStyles, /\.nav-label \{[^}]*&::before \{[^}]*the-transition\(\.4s\);/);
  assert.match(menuStyles, /\.item\.dropdown \.submenu \{[^&]*width: auto;/);
  assert.match(menuStyles, /&:hover, &\.active \{\s*@extend \$color-btn;/);
  assert.match(menuStyles, /&\.active > a,\s*> a:focus-visible \{\s*background-color: var\(--grey-9-a1\);/);
  assert.match(menuStyles, /&:hover > a \{\s*@extend \$color-btn;/);
  assert.doesNotMatch(theme('layout/_partials/footer.pug'), /site-search|pagefind/);
  assert.doesNotMatch(theme('layout/_partials/layout.pug'), /pagefind_mount/);
  assert.doesNotMatch(theme('client/pjax/siteInit.ts'), /initializePagefindSearch|site-search/);
  const wheel = theme('layout/_partials/third-party/track.pug');
  assert.match(wheel, /var searchIndex = theme\.pagefind[^\n]*\/pagefind\/pagefind\.js/);
  assert.match(wheel, /data-pagefind=searchIndex/);
});

test('the blog hero keeps the cover layers and the browse panel owns the only post wheel', () => {
  const theme = relative => readFileSync(new URL(`../theme/${relative}`, import.meta.url), 'utf8');
  const layout = theme('layout/_partials/layout.pug');
  const index = theme('layout/index.pug');
  assert.match(layout, /div\(id="imgs"[^\n]*\n\s+if hasListHero\n\s+include publication-hero.pug/);
  assert.match(layout, /block heroContent\n\s+if !page\.landingOnly\n\s+button\.hero-scroll-down\(type="button" aria-label=__\('skip_to_content'\) aria-controls="main" hidden\)[\s\S]*?block belowHero/);
  assert.match(layout, /#browse-panel\.browse-panel[\s\S]*?!= partial\('_partials\/third-party\/track\.pug'/);
  assert.equal((layout.match(/img\.wheel-hero-cover/g) || []).length, 4);
  assert.match(layout, /blogList \|\| is_post\(\).*site.posts.sort\('-date'\)/);
  assert.doesNotMatch(layout, /publication-ridge|landing-ridge\.js/);
  assert.match(theme('layout/landing.pug'), /landing-ridge\.js/);
  assert.match(theme('layout/_mixin/collection-empty.pug'), /= message\n\s*br\n\s*span\(aria-hidden="true"\) ☹︎/);
  assert.doesNotMatch(layout + index, /heroCovers|imageAnimation/);
  assert.doesNotMatch(theme('layout/_partials/header.pug'), /item\.wheel/);
  const track = theme('layout/_partials/third-party/track.pug');
  for (const selector of ['.wheel-post-summary', '.wheel-controls', '#wheel-search', "+dropdown('sort'", "+dropdown('group'", "+dropdown('collection'", '.wheel-card-meta', 'i.ic.i-clock', 'i.ic.i-calendar', 'i.ic.i-pen']) {
    assert.ok(track.includes(selector), selector);
  }
  assert.match(track, /input\(type=multiple \? 'checkbox' : 'radio'/);
  assert.doesNotMatch(track, /select#wheel-/);
  const options = track.split('fieldset.wheel-dropdown-menu')[1].split('\n\n')[0];
  assert.doesNotMatch(options, /\bbutton\b/);
  assert.doesNotMatch(track, /scoreboard|No records yet|Selected Mods|osu! cookie|lazer|star rating|PUBLISHED|PINNED|difficulty/i);
});

test('wheel summary places the description before stats, and the preview contains only article content', () => {
  const track = readFileSync(new URL('../theme/layout/_partials/third-party/track.pug', import.meta.url), 'utf8');
  const [, summary] = track.split(/^mixin /m).slice(1, 3);
  assert.match(summary, /post\.description[^\n]*post\.excerpt/);
  assert.match(summary, /p\.wheel-description= description\s+\.wheel-metrics\s+\+metrics\(post\)\s+p\.wheel-byline/);
  assert.match(track, /if !filmMode\n\s+\.wheel-preview-column[\s\S]*?\.track-detail\n\s+\.wheel-preview-loader\(hidden\)\n\s+\+loadingBraid\('preview-braid-fade', __\('loading'\), 'compact'\)[\s\S]*?\n    form/);
  const script = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  assert.match(script, /frame\.src = post\.preview/);
  assert.match(script, /function clearPreview[\s\S]*?previewBody\?\.remove\(\)/);
  assert.match(script, /outgoing\.animate\(\[\{ opacity \}, \{ opacity: 0 \}\], \{ duration: 180/);
  assert.match(script, /frame\.animate\(\[\{ opacity: 0 \}, \{ opacity: 1 \}\], \{ duration: 180/);
  assert.match(script, /frame\.inert = true/);
  assert.doesNotMatch(track, /track-cover|track-info-title|read_more|readmore/);
});

test('the About menu links to a blank CV page without removing site information', () => {
  const config = yaml.load(readFileSync(new URL('../config/theme.yml', import.meta.url), 'utf8'));
  const locale = yaml.load(readFileSync(new URL('../theme/languages/zh-CN.yml', import.meta.url), 'utf8'));
  const page = readFileSync(new URL('../site/static/cv/index.md', import.meta.url), 'utf8');
  assert.match(config.menu.about.aboutme, /^\/cv\/ \|\|/);
  assert.match(config.menu.about.aboutsite, /^\/aboutsite\/ \|\|/);
  assert.equal(locale.menu.aboutme, '关于我');
  const [, frontMatter, body] = page.split(/^---$/m);
  assert.equal(yaml.load(frontMatter).title, locale.menu.aboutme);
  assert.equal(body.trim(), '');
});

test('wheel previews preserve rendered Markdown and scripts but omit heading links and long tails', () => {
  const file = new URL('../theme/scripts/generaters/wheel.js', import.meta.url);
  const hexo = { extend: { filter: { register() {} }, helper: { register() {} }, generator: { register() {} } } };
  const preview = runInNewContext(readFileSync(file, 'utf8') + '\npreviewBlocks;', {
    hexo, require: createRequire(file)
  });
  const blocks = Array.from(preview(
    '<div class="note"><p>Info <strong>here</strong></p><script>omitted()</script></div>' +
    '<p><img src="assets/example.webp"></p><div id="chart-test"></div><script>drawChart()</script>' +
    '<h2><a class="anchor" href="#topic">#</a>Topic</h2><h3>Related<a class="headerlink" href="#related">#</a></h3>' +
    '<p><a href="/works/">Read more</a></p>' +
    '<p>' + 'x'.repeat(7000) + '</p><p>Tail not sent</p>'
  ));
  assert.equal(blocks[0], '<div class="note"><p>Info <strong>here</strong></p><script>omitted()</script></div>');
  assert.equal(blocks[1], '<p><img src="assets/example.webp"></p>');
  assert.deepEqual(blocks.slice(2, 7), ['<div id="chart-test"></div>', '<script>drawChart()</script>', '<h2>Topic</h2>', '<h3>Related</h3>', '<p><a href="/works/">Read more</a></p>']);
  assert.equal(blocks.length, 8);
  assert.ok(blocks.slice(0, 2).concat(blocks.at(-1)).join('').length < 4300);
  assert.ok(blocks.at(-1).length < 4200);
  assert.doesNotMatch(blocks.join(''), /Tail not sent/);
  const excerpt = readFileSync(new URL('../theme/layout/wheel-preview.pug', import.meta.url), 'utf8');
  const post = readFileSync(new URL('../theme/layout/_partials/post/post.pug', import.meta.url), 'utf8');
  assert.match(excerpt, /main\.article\(inert\)[\s\S]*?\+articleBody\(page\.post, page\.excerptHtml\)/);
  assert.match(post, /\+articleBody\(post, post\.content\)/);
});

test('wheel renders a single anchor-free card template and fetches independent data routes', () => {
  const track = readFileSync(new URL('../theme/layout/_partials/third-party/track.pug', import.meta.url), 'utf8');
  const generator = readFileSync(new URL('../theme/scripts/generaters/wheel.js', import.meta.url), 'utf8');
  assert.match(track, /data-wheel-index=url_for\(\(filmMode \? '\/wheel\/works\.json' : '\/wheel\/index\.json'\) \+ '\?v=' \+ _wheel_version\(\)\)/);
  assert.match(track, /\.wheel-scroll-surface\n\s+\.wheel-index-loader\n\s+\+loadingBraid\('wheel-index-braid-fade', __\('loading'\), 'compact'\)[\s\S]*?\n    \+braidSprite\('wheel-cover-braid', 'wheel-cover-fade'\)\n    \.osu-wheel/);
  assert.match(track, /data-wheel-status="searching" aria-hidden="true"\)\n\s+\+loadingBraid\('wheel-search-braid-fade', __\('wheel.searching'\), 'compact'\)/);
  assert.match(track, /data-wheel-status="empty" aria-hidden="true"\)\n\s+\+collectionEmpty\(filmMode \? __\('works.no_matches'\) : __\('wheel.empty'\), 'status'\)/);
  assert.doesNotMatch(track, /p\.wheel-empty/);
  assert.match(track, /\+loadingBraid\(null, null, null, 'wheel-cover-braid'\)\.wheel-card-loader\(hidden\)/);
  assert.match(track, /script\.wheel-seed\(type="application\/json"\)!= _wheel_seed\(posts\)/);
  assert.match(track, /template\.wheel-card-template\n\s+\.track/);
  assert.match(track, /span\.wheel-card-title/);
  assert.doesNotMatch(track, /each post in posts|a\.wheel-card-title|wheel-preview-template/);
  assert.match(generator, /preview: post\.duration \? undefined : url_for\.call\(context, previewPath\(post\.path\)/);
  assert.match(generator, /path: 'wheel\/index\.json'/);
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  assert.match(layout, /\/track\.css\?v=' \+ _wheel_version\(\)/);
  assert.match(layout, /\/track\.js\?v=' \+ _wheel_version\(\)/);
  assert.match(generator, /filter\.register\('before_generate', \(\) => \{\s*version = Date\.now\(\)\.toString\(36\);/);
});

test('Pages deploys on push, schedule or manual dispatch and can fall back to the saved activity', () => {
  const workflow = yaml.load(readFileSync(new URL('../../.github/workflows/pages.yml', import.meta.url), 'utf8'));
  assert.ok(workflow.on.push.branches.includes('main'));
  assert.ok(Object.hasOwn(workflow.on, 'workflow_dispatch'));
  assert.equal(workflow.on.schedule[0].cron, '23 4 * * 1');
  const steps = workflow.jobs.build.steps;
  const build = steps.findIndex(step => step.run === 'npm run build');
  const refresh = steps.findIndex(step => step.run === 'node core/tools/refresh-ridge.cjs');
  assert.ok(refresh >= 0 && refresh < build);
  assert.equal(steps[refresh].if, "github.event_name == 'schedule' || github.event_name == 'workflow_dispatch'");
  assert.equal(steps[refresh]['continue-on-error'], true);
  assert.equal(steps[refresh].env.GH_TOKEN, '${{ secrets.GITHUB_TOKEN }}');
  assert.ok(steps.slice(build + 1).some(step => step.with?.path === 'core/.generated/public'));
  assert.equal(workflow.jobs.deploy.needs, 'build');
});

test('page content is available without a startup mask or loader state', () => {
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  const theme = yaml.load(readFileSync(new URL('../theme/_config.yml', import.meta.url), 'utf8'));
  assert.doesNotMatch(layout, /_partials\/loading|id=["']loading["']/);
  assert.equal(theme.loader, undefined);

  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const styles = stylus(`
    @import '_variables'
    @import '_mixins'
    @import '_common/scaffolding/animate'
    @import '_common/scaffolding/scrollbar'
    @import '_common/scaffolding/base'
    @import '_common/components/third-party/third-party'
  `).include(cssDir).render();
  assert.match(styles, /body \{[^}]*overflow: auto;/);
  assert.match(styles, /scrollbar-width: none;/);
  assert.match(styles, /::-webkit-scrollbar[^{}]*\{\s*display: none;/);
  assert.match(styles, /\.site-scrollbar \{[^}]*position: fixed;/);
  assert.match(styles, /prefers-reduced-motion: no-preference[\s\S]*?\.site-scrollbar \{\s*transition: opacity/);
  assert.match(layout, /\/scrollbar\.js'\) defer/);
  assert.doesNotMatch(styles, /#loading\b|loading-cat|body\.loaded|slideDownIn/);
});

test('non-landing pages and their inner scrolling regions use native overscroll defaults', () => {
  for (const relative of [
    '_common/scaffolding/base.styl',
    '_common/scaffolding/tables.styl',
    '_common/outline/sidebar/sidebar.styl',
    '_common/components/tags/tabs.styl',
    '_common/components/post/expand.styl',
    'track.styl'
  ]) {
    const source = readFileSync(new URL(`../theme/source/css/${relative}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /overscroll-behavior/, relative);
  }
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  assert.match(layout, /html\(.*'landing-only': page\.landingOnly/);
});

test('only the article H1 marker number has extra space after its warning icon', () => {
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const css = stylus(
    "@import '_variables'\n@import '_mixins'\n@import '_common/components/post/expand'"
  ).include(cssDir).render();
  assert.match(css, /\.md h1 \.anchor::before \{[^}]*content: "⚠️" !important;/);
  assert.match(css, /\.article \.md h1 \.anchor::after \{\s*transform: translateX\(4px\);/);
  assert.doesNotMatch(css, /\.article \.md h[2-6] \.anchor::after \{[^}]*transform:/);
});

test('the hero cue eases into main content, can be interrupted, and honors reduced motion', () => {
  const script = readFileSync(new URL('../theme/source/js/hero-scroll.js', import.meta.url), 'utf8');
  const page = { scrollTop: 0, scrollHeight: 2000, clientHeight: 900 };
  const button = { addEventListener: (_, callback) => { button.click = callback; } };
  const main = { getBoundingClientRect: () => ({ top: 800 - page.scrollTop }), focus() {} };
  const listeners = new Map();
  const frames = new Map();
  let id = 0;
  let now = 0;
  let reduced = false;
  function tick(next) {
    now = next;
    for (const [id, callback] of [...frames]) {
      if (frames.delete(id)) callback(now);
    }
  }
  runInNewContext(script, {
    document: { querySelector: selector => selector === 'main' ? main : button,
      scrollingElement: page, documentElement: {}, getElementById: () => ({}) },
    window: { addEventListener: (type, callback) => listeners.set(type, callback),
      scrollTo: ({ top }) => { page.scrollTop = top; } },
    ResizeObserver: class { observe() {} },
    matchMedia: () => ({ matches: reduced }),
    performance: { now: () => now },
    requestAnimationFrame: callback => { frames.set(++id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id)
  });
  button.click();
  assert.equal(page.scrollTop, 0);
  tick(200);
  assert.equal(page.scrollTop, 50);
  tick(400);
  assert.equal(page.scrollTop, 400);
  tick(800);
  assert.equal(page.scrollTop, 800);
  for (const event of ['wheel', 'touchstart']) {
    page.scrollTop = 0;
    button.click();
    tick(now + 200);
    listeners.get(event)();
    tick(now + 800);
    assert.equal(page.scrollTop, 50);
  }
  reduced = true;
  button.click();
  assert.equal(page.scrollTop, 800);
  assert.equal(frames.size, 0);
});

test('back-to-top progress uses the entire page and reserves 100% for the bottom', () => {
  const source = readFileSync(new URL('../theme/client/globals/handles.ts', import.meta.url), 'utf8');
  const label = { innerText: '' };
  const page = { scrollHeight: 3142, clientHeight: 820, scrollTop: 0 };
  const update = runInNewContext(source.slice(source.indexOf('const updateScrollProgress'), source.indexOf('export const resizeHandle')) + '\nupdateScrollProgress', {
    document: { scrollingElement: page },
    backToTop: { querySelector: () => label }
  });
  for (const [position, expected] of [[-5, '0%'], [1161, '50%'], [1376, '59%'], [2321.9, '99%'], [2322, '100%'], [2330, '100%']]) {
    page.scrollTop = position;
    update();
    assert.equal(label.innerText, expected);
  }
  page.clientHeight = page.scrollHeight;
  page.scrollTop = 0;
  update();
  assert.equal(label.innerText, '0%');
});

test('overlay scrollbar maps percentages to thumb travel and handles short or overscrolled areas', () => {
  const source = readFileSync(new URL('../theme/source/js/scrollbar.js', import.meta.url), 'utf8');
  const window = {};
  runInNewContext(source.replace('    const main = axes.map', '    window.metrics = metrics; return;\n    const main = axes.map'), {
    window, document: { documentElement: {}, scrollingElement: {} }
  });
  const { metrics } = window;
  assert.deepEqual({ ...metrics(200, 400, 1200, 400) }, { maximum: 800, size: 200 / 3, travel: 200 - 200 / 3, offset: (200 - 200 / 3) / 2 });
  assert.equal(metrics(100, 100, 2000, 2500).offset, 76);
  assert.equal(metrics(100, 100, 2000, -20).offset, 0);
  assert.equal(metrics(16, 100, 100, 0).size, 16);
});

test('page scrollbar track jumps ease from the current position and can be interrupted', () => {
  const source = readFileSync(new URL('../theme/source/js/scrollbar.js', import.meta.url), 'utf8');
  const window = {};
  const frames = new Map();
  let id = 0;
  let reduced = false;
  runInNewContext(source.replace('    const main = axes.map', '    Object.assign(window, { scrollTrackTo, cancelTrackScroll }); return;\n    const main = axes.map'), {
    window, document: { documentElement: { matches: () => false }, scrollingElement: {} },
    matchMedia: () => ({ matches: reduced }), performance: { now: () => 0 },
    requestAnimationFrame: callback => { frames.set(++id, callback); return id; },
    cancelAnimationFrame: frame => frames.delete(frame), clearTimeout
  });
  const target = { scrollTop: 0 };
  const state = { axis: { scroll: 'scrollTop' }, target, track: { classList: { add() {} } }, hover: true };
  const tick = now => {
    const frame = state.scrollFrame;
    const callback = frames.get(frame);
    frames.delete(frame);
    callback(now);
  };
  window.scrollTrackTo(state, 800);
  assert.equal(target.scrollTop, 0);
  tick(180);
  assert.equal(target.scrollTop, 700);
  const pending = state.scrollFrame;
  window.cancelTrackScroll(state);
  assert.equal(state.scrollFrame, 0);
  assert.equal(frames.has(pending), false);
  window.scrollTrackTo(state, 100);
  tick(360);
  assert.equal(target.scrollTop, 100);
  reduced = true;
  window.scrollTrackTo(state, 900);
  assert.equal(target.scrollTop, 900);
  assert.equal(state.scrollFrame, 0);
});

test('page transitions warm eligible links, wait for the body, and clear the leave state on bfcache restore', async () => {
  const source = readFileSync(new URL('../theme/source/js/page-transition.js', import.meta.url), 'utf8');
  const classes = new Set();
  const values = new Map();
  const timers = new Map();
  const frames = [];
  const listeners = {};
  const motion = { matches: true };
  const origin = 'https://site.example';
  const opened = [];
  const requests = [];
  let finishBody;
  const flush = () => new Promise(resolve => setImmediate(resolve));
  const loader = { hidden: true };
  const braid = { getAnimations: () => [{ startTime: 20 }] };
  runInNewContext(source, {
    URL, matchMedia: () => motion,
    navigator: {},
    AbortController,
    fetch: (href, options) => {
      requests.push({ href, options });
      return Promise.resolve({
        ok: true,
        headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
        arrayBuffer: () => new Promise(resolve => { finishBody = resolve; }),
      });
    },
    location: { origin, href: origin + '/', assign: url => opened.push(url) },
    performance: { timeOrigin: 1000 },
    window: { addEventListener: (name, handler) => { listeners[name] = handler; } },
    document: {
      documentElement: {
        classList: { add: name => classes.add(name), contains: name => classes.has(name),
          remove: (...names) => names.forEach(name => classes.delete(name)) },
        style: { setProperty() {}, removeProperty() {} },
      },
      querySelector: () => null,
      getElementById: () => ({ classList: { remove() {} },
        querySelector: name => name === '.braid-strip' ? braid : loader }),
      addEventListener: (name, handler) => { listeners[name] = handler; },
    },
    sessionStorage: { getItem: key => values.get(key) ?? null, removeItem: key => values.delete(key),
      setItem: (key, value) => values.set(key, value) },
    requestAnimationFrame: callback => frames.push(callback),
    setTimeout: (callback, ms) => { timers.set(ms, callback); return ms; },
    clearTimeout: timer => timers.delete(timer),
  });

  const click = ({ href = '/blog/', target = '', download = false, ...options } = {}) => {
    let prevented = false;
    const link = { href: new URL(href, origin).href, target,
      hasAttribute: () => download, getAttribute: () => href };
    listeners.click({
      button: 0, ...options, target: { closest: () => link },
      preventDefault: () => { prevented = true; }, stopImmediatePropagation() {},
    });
    return prevented;
  };
  for (const ignored of [{ button: 1 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true },
    { altKey: true }, { defaultPrevented: true }, { target: '_blank' }, { download: true },
    { href: '#section' }, { href: '/#section' }, { href: 'https://other.example/' }]) {
    assert.equal(click(ignored), false, JSON.stringify(ignored));
  }
  motion.matches = false;
  assert.equal(click(), false);
  motion.matches = true;
  const hover = href => listeners.pointerover({ target: { closest: () => ({
    href: new URL(href, origin).href, hasAttribute: () => false, getAttribute: () => href,
  }) } });
  hover('https://other.example/');
  assert.equal(requests.length, 0);
  hover('/blog/');
  hover('/works/');
  assert.equal(requests.length, 1);
  assert.equal(click({ href: '/blog/#section' }), true);
  assert.equal(classes.has('page-transition-leaving'), true);
  assert.deepEqual(opened, []);
  timers.get(200)();
  assert.equal(classes.has('page-transition-navigating'), true);
  assert.equal(loader.hidden, false);
  assert.deepEqual(opened, []);
  frames.shift()();
  assert.deepEqual(opened, []);
  frames.shift()();
  await flush();
  assert.deepEqual(opened, []);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].href, origin + '/blog/');
  assert.equal(requests[0].options.mode, 'same-origin');
  assert.equal(requests[0].options.credentials, 'same-origin');
  finishBody();
  await flush();
  assert.deepEqual(JSON.parse(values.get('page-transition')), { url: origin + '/blog/', time: 1020 });
  assert.deepEqual(opened, [origin + '/blog/#section']);
  listeners.pageshow({ persisted: true });
  assert.equal(classes.size, 0);

  assert.equal(click({ href: '/works/' }), true);
  timers.get(200)();
  frames.shift()();
  frames.shift()();
  timers.get(4000)();
  await flush();
  assert.equal(requests[1].options.signal.aborted, true);
  assert.equal(opened.at(-1), origin + '/works/');
});

test('a ready destination dismisses the loader heading just before ink and unlocks at the burst', async () => {
  const source = readFileSync(new URL('../theme/source/js/page-transition.js', import.meta.url), 'utf8');
  function start() {
    const classes = (...names) => {
      const set = new Set(names);
      return {
        add: (...names) => names.forEach(name => set.add(name)),
        remove: (...names) => names.forEach(name => set.delete(name)),
        contains: name => set.has(name),
        replace: (from, to) => { if (set.delete(from)) set.add(to); },
      };
    };
    const root = classes('page-transition-pending');
    const overlay = classes();
    const listeners = {}, calls = [];
    const timers = new Map();
    const title = { parentElement: { dataset: { inkJets: '10' } } };
    const loader = { addEventListener() {} };
    const motion = { matches: true, addEventListener: (name, callback) => { listeners[name] = callback; } };
    const scene = { classList: overlay, querySelector: selector => selector.endsWith('span') ? title : loader };
    runInNewContext(source, {
      matchMedia: () => motion,
      document: {
        documentElement: { classList: root, style: { removeProperty() {} } },
        getElementById: () => scene,
        addEventListener: (name, callback) => { listeners[name] = callback; },
        dispatchEvent: event => calls.push(event.type),
      },
      window: {
        addEventListener() {},
        playLandingInk: (_scene, _title, reveal) => { calls.push('ink'); listeners.burst = reveal; },
      },
      Event,
      requestAnimationFrame: callback => callback(),
      setTimeout: (callback, delay) => { timers.set(delay, callback); return delay; },
      clearTimeout: delay => timers.delete(delay),
    });
    return { root, overlay, listeners, calls, timers, motion };
  }

  const ready = start();
  ready.listeners.DOMContentLoaded();
  await Promise.resolve();
  assert.equal(ready.overlay.contains('page-transition-heading-leaving'), true);
  assert.equal(ready.overlay.contains('page-transition-revealed'), false);
  assert.equal(ready.root.contains('page-transition-pending'), true);
  assert.deepEqual(ready.calls, []);
  assert.deepEqual([...ready.timers.keys()], [80]);
  ready.timers.get(80)();
  assert.deepEqual(ready.calls, ['ink']);
  assert.equal(ready.root.contains('page-transition-pending'), true);
  ready.listeners.burst();
  assert.deepEqual(ready.calls, ['ink', 'page-transition-reveal']);
  assert.equal(ready.root.contains('page-transition-pending'), false);
  assert.equal(ready.root.contains('page-transition-arriving'), true);

  const timeout = start();
  timeout.timers.get(2500)();
  assert.equal(timeout.overlay.contains('page-transition-heading-leaving'), true);
  timeout.motion.matches = false;
  timeout.listeners.change();
  assert.equal(timeout.overlay.contains('page-transition-heading-leaving'), false);
  assert.deepEqual([...timeout.timers.keys()], []);
  assert.deepEqual(timeout.calls, ['page-transition-reveal']);
});

test('the animated loader is opt-in and initial visibility requires transition state', () => {
  const loader = readFileSync(new URL('../theme/layout/_partials/page-transition.pug', import.meta.url), 'utf8');
  assert.match(loader, /#page-transition\(aria-hidden="true"\)/);
  assert.match(loader, /\+loadingBraid\('page-braid-fade'\)/);
  const braid = readFileSync(new URL('../theme/layout/_mixin/braid.pug', import.meta.url), 'utf8');
  assert.match(braid, /mixin loadingBraid\(fadeId, label, size, spriteId\)[\s\S]*loading-braid--compact[\s\S]*if label\n\s+span\.loading-braid-label\(role="status"\)= label/);
  assert.match(braid, /\.braid-strip\(style=[^\n]*--braid-steps: [^\n]*\n\s+svg\(viewBox=[\s\S]*each base, strand in \[10, 17, 24\][\s\S]*path\(d=curve stroke=`url\(#\$\{fadeId\}\)`\)/);
  assert.match(braid, /linearGradient\(id=fadeId gradientUnits="userSpaceOnUse" x1="0" x2="180"\)\n\s+stop\(offset="20%" stop-color="currentColor" stop-opacity="0"\)\n\s+stop\(offset="36%" stop-color="currentColor"\)\n\s+stop\(offset="64%" stop-color="currentColor"\)\n\s+stop\(offset="80%" stop-color="currentColor" stop-opacity="0"\)/);
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  assert.match(layout, /root\.classList\.add\('page-transition-pending'\)[\s\S]*script\(src=.*\/page-transition\.js\?v=' \+ _page_transition_version\(\)\) defer onerror="[^"]*classList\.remove\('page-transition-pending'\)/);
  assert.match(layout, /\n        style!= _page_transition_styles\(\)\n        if transitionEnabled/);
  assert.match(layout, /style!= _page_transition_styles\(\)[\s\S]*root\.dataset\.pageTransitionStart = mark\.time;[\s\S]*_partials\/page-transition\.pug[\s\S]*--page-transition-braid-delay', Math\.min\(0, start - now\)/);
  assert.match(layout, /sync\(Date\.now\(\)\);[\s\S]*sync\(Date\.now\(\) - \(animation\?\.currentTime \?\? 0\)\);[\s\S]*addEventListener\('pagereveal', align/);
  const client = readFileSync(new URL('../theme/source/js/page-transition.js', import.meta.url), 'utf8');
  assert.doesNotMatch(client, /setAttribute\('d'|animateBraid/);
  assert.match(layout, /link\(rel="preload" as="font" type="font\/woff2" href=url_for\(transitionFont\) crossorigin="anonymous"\)[\s\S]*font-display: swap;/);
  const analytics = readFileSync(new URL('../theme/layout/_partials/third-party/google-analytics.pug', import.meta.url), 'utf8');
  assert.match(analytics, /classList\.contains\('page-transition-pending'\)\) \{\s*document\.addEventListener\('page-transition-reveal', load, \{ once: true \}\);/);
  const defaults = yaml.load(readFileSync(new URL('../theme/_config.yml', import.meta.url), 'utf8'));
  assert.equal(defaults.widgets.pageTransition, false);
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const css = stylus("@import '_variables'\n@import '_mixins'\n@import '_common/scaffolding/animate'\n@import '_common/outline/header/header'").include(cssDir).render();
  const critical = stylus("@import '_page-transition-loader'").include(cssDir).render();
  assert.match(critical, /#page-transition \{[^}]*display: none;/);
  assert.match(critical, /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.page-transition-pending #page-transition,\s*\.page-transition-navigating #page-transition/);
  assert.doesNotMatch(critical, /@view-transition|::view-transition-/);
  assert.match(layout, /_partials\/page-transition\.pug[\s\S]*delete root\.dataset\.pageTransitionStart;[\s\S]*track\.css[\s\S]*block pageStyles[\s\S]*div\(id="container"\)/);
  assert.doesNotMatch(layout.split(/^    body/m)[0], /track\.css|_css\('post\.css'\)/);
  assert.doesNotMatch(critical, /landing-fade-in|visibility: hidden;/);
  assert.match(braid, /svg\(viewBox=\x6036 0 108 /);
  assert.match(critical, /\.braid-window \{[^}]*aspect-ratio: 108\/34;\s*overflow: hidden;\s*clip-path: inset\(0\);/);
  assert.match(critical, /\.braid-window \.braid-strip \{\s*position: absolute;\s*top: 0;\s*left: 0;/);
  assert.match(critical, /\.loading-braid--compact \{\s*width: 72px;/);
  assert.match(css, /#page-transition\.page-transition-heading-leaving \.page-transition-heading \{\s*opacity: 0;\s*transition: opacity 0\.26s ease-out;/);
  assert.match(critical, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.loading-braid \.braid-strip \{\s*animation: braid-travel 0\.9s steps\(var\(--braid-steps\)\) var\(--page-transition-braid-delay, 0ms\) infinite alternate;\s*will-change: transform;/);
  assert.match(critical, /@keyframes braid-travel \{\s*to \{\s*transform: translate3d\(0, var\(--braid-offset\), 0\);/);
  assert.match(css, /\.page-transition-pending body \*,[\s\S]*?\.home-intro:not\(\.home-intro-arriving\) body \* \{\s*pointer-events: none !important;/);
  const typing = readFileSync(new URL('../theme/layout/_partials/third-party/binft.pug', import.meta.url), 'utf8');
  assert.match(typing, /if \(!motion.matches \|\| root.classList.contains\('page-transition-pending'\)\) return;/);
});

test('the image viewer reuses the loading braid until the image settles', () => {
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  assert.match(layout, /if is_post\(\) \|\| workDetail\n\s+template#image-viewer-loading\n\s+\+loadingBraid\('image-viewer-braid-fade', __\('loading'\), 'compact'\)\(hidden\)/);
  const viewer = readFileSync(new URL('../theme/client/page/imageviewer.ts', import.meta.url), 'utf8');
  assert.match(viewer, /classList\.add\('is-loading'\)\n\s+if \(viewerLoading\) viewerLoading\.hidden = false/);
  assert.match(viewer, /loadingTemplate\.content\.cloneNode\(true\)/);
  assert.match(viewer, /if \(viewerLoading\) viewerLoading\.hidden = true[\s\S]*addEventListener\('load', finishLoading\)[\s\S]*addEventListener\('error', finishLoading\)/);
});

test('intro input blocks global listeners and allows only the primary tap to skip typing', () => {
  const source = readFileSync(new URL('../theme/source/js/intro-input.js', import.meta.url), 'utf8');
  const handlers = new Map();
  const body = { inert: false };
  const state = { loading: true, typing: true };
  const motion = { matches: true, addEventListener() {} };
  let update, skips = 0;
  const listen = (type, fn) => handlers.set(type, fn);
  runInNewContext(source, {
    document: {
      body, documentElement: { matches: selector => selector.startsWith('.home-intro-typing') ? state.typing : state.loading },
      addEventListener: listen, dispatchEvent: event => {
        assert.equal(event.type, 'home-intro-skip');
        skips++;
      },
    },
    window: { addEventListener: listen },
    matchMedia: () => motion, Event,
    MutationObserver: class {
      constructor(callback) { update = callback; }
      observe() {}
    },
  });
  const send = (type, fields = {}) => {
    const event = { type, cancelable: true, preventDefault() { this.prevented = true; },
      stopImmediatePropagation() { this.stopped = true; }, ...fields };
    handlers.get(type)(event);
    return Boolean(event.prevented && event.stopped);
  };
  handlers.get('readystatechange')();
  assert.equal(body.inert, true);
  for (const type of ['pointerover', 'click', 'wheel', 'touchstart', 'keydown']) assert.equal(send(type), true);
  assert.equal(send('pointerdown', { isPrimary: true, button: 2 }), true);
  assert.equal(skips, 0);
  assert.equal(send('pointerdown', { isPrimary: true, button: 0, pointerId: 1 }), true);
  assert.equal(skips, 1);
  state.loading = false;
  update();
  assert.equal(body.inert, false);
  assert.equal(send('click', { pointerId: 1 }), true);
  assert.equal(send('click', { pointerId: 1 }), false);
  motion.matches = false;
  state.loading = true;
  update();
  assert.equal(send('keydown'), false);
  assert.equal(body.inert, false);
});

test('only detail pages opt in to the content panel', () => {
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  const outline = readFileSync(new URL('../theme/source/css/_common/outline/outline.styl', import.meta.url), 'utf8');
  assert.match(layout, /'content-detail': is_post\(\) \|\| workDetail/);
  assert.doesNotMatch(outline.match(/^#main \{[\s\S]+?^\}/m)[0], /background:|box-shadow:|border:/);
  assert.match(outline, /main\.content-detail #main \{[^}]*background:[^}]*box-shadow:/);
  assert.match(outline, /^main \{[\s\S]*?>\.inner \{[\s\S]*?\+mobile\(\) \{\s*width: 100%;/m);
  assert.match(outline, /\+mobile\(\) \{\s*> \.wrap \{\s*padding: \$content-mobile-padding \$space-16;\s*> \.post\.block \{\s*padding-inline: 0;/);
});

test('the sticky TOC shares the visible nav offset', () => {
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const styles = stylus(`
    @import '_mixins'
    $sidebar-desktop = grid-span(var(--grid-sidebar-columns))
    hexo-config(key)
      return 'left'
    @import '_common/outline/sidebar/sidebar'
    @import '_common/outline/header/tool'
  `.replace(/^    /gm, '')).include(cssDir).render();
  assert.match(styles, /#sidebar \{[^}]*position: sticky;[^}]*height: calc\(100dvh - var\(--toc-offset\)\);[^}]*top: var\(--toc-offset\);[^}]*transition: top 200ms ease-in-out/);
  assert.match(styles, /body:has\(#nav\.show\.up\) #sidebar \{\s*--toc-offset: 52px;/);
  assert.match(styles, /#sidebar \{\s*position: fixed;\s*top: auto;\s*right: 24px;\s*bottom: 96px;[^}]*height: auto;[^}]*max-height: calc\(100dvh - var\(--toc-offset\) - 112px\)/);
  assert.match(styles, /#tool\.affix \{[^}]*right: 24px;\s*bottom: 16px;/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\) \{\s*#sidebar \{\s*transition: none;/);
  assert.match(styles, /\.contents \.toc-link \{[^}]*display: flex;/);
  assert.match(styles, /\.contents \.toc-number \{[^}]*flex: none;/);
  assert.match(styles, /\.contents \.toc-text \{[^}]*-webkit-line-clamp: 2;[^}]*overflow: hidden;[^}]*overflow-wrap: anywhere;/);
});
