import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import stylus from 'stylus';
import yaml from 'js-yaml';

test('landing opts out of content below the hero and fits the dynamic viewport', () => {
  const landing = readFileSync(new URL('../theme/layout/landing.pug', import.meta.url), 'utf8');
  assert.match(landing, /extends _partials\/layout\.pug\n/);
  assert.match(landing, /block head\n\s*!= _css\('post\.css'\)/);
  assert.match(landing, /if theme\.widgets\.titleTyping\n\s+script\(src=.*\/vendor\/aquainkgl\/renderer\.js'\) defer\)\n\s+script\(src=.*\/landing-ink\.js'\) defer\)/);
  assert.match(landing, /h1\.home-title.*\n\s*span\.home-title-text.*= homeName/);
  assert.doesNotMatch(landing, /a\.logo\b/);
  assert.doesNotMatch(landing, /\bsubtitle\b/);
  assert.match(landing, /^block belowHero\s*$/m);
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const css = stylus("@import '_variables'\n@import '_mixins'\n@import '_common/scaffolding/animate'\n@import '_common/outline/header/header'").include(cssDir).render();
  assert.match(css, /\.landing-only #container \{\s*height: 100vh;\s*height: 100dvh;/);
  assert.match(css, /\.landing-only,\s*\.landing-only body\.loaded \{\s*overflow: clip;/);
  assert.match(css, /\.landing-only \.hero-landscape \{[^}]*fill: var\(--landscape-ink\);/);
  assert.match(css, /\.landing-only \.hero-ink \{[^}]*width: 100%;[^}]*height: 100%;[^}]*pointer-events: none;/);
  assert.match(css, /\.landing-only #header:has\(\.hero-ink\) \{\s*touch-action: pinch-zoom;/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.landing-only\.home-intro:not\(\.home-intro-arriving\)[^{}]*\{\s*visibility: hidden;/);
  assert.match(css, /\.landing-only\.home-intro-arriving #nav \{\s*animation: landing-nav-in /);
  assert.match(css, /\.landing-only\.home-intro-arriving #waves \{\s*animation: landing-water-in /);
  assert.match(css, /\.landing-only\.home-intro-arriving \.hero-landscape \{\s*animation: landing-mountains-in /);
  assert.match(css, /\.landing-only\.home-intro-arriving \.mountain-layer \{[^}]*animation: landscape-breathe 20s/);
  const phaseDelays = [...css.matchAll(/\.mountain-layer:nth-child\(\d\) \{\s*animation-delay: ([\d.]+s);/g)];
  assert.equal(new Set(phaseDelays.map(([, delay]) => delay)).size, 5);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) and \(prefers-reduced-motion: no-preference\) \{\s*\.landing-only \.mountain-body \{\s*pointer-events: fill;/);
  assert.match(css, /\.mountain-layer:hover > \.mountain-ridge \{\s*opacity: 1;/);
});

test('the typing effect signals the entrance before the last two characters settle', () => {
  const source = readFileSync(new URL('../theme/source/js/binft.js', import.meta.url), 'utf8');
  const frames = [];
  const document = {
    createElement: () => ({ style: {} }),
    createDocumentFragment: () => ({ appendChild() {} }),
  };
  const effect = runInNewContext(source + '\nbinft;', { document, setTimeout: (fn, delay) => frames.push([fn, delay]) });
  const title = { textContent: 'Wolfiora', appendChild() {} };
  const entrances = [];
  effect(title, title.textContent, {
    delay: 37.5,
    onNearEnd: () => entrances.push(['arrival', title.textContent]),
    onComplete: () => entrances.push(['ink', title.textContent]),
  });
  while (frames.length) {
    const [frame, delay] = frames.shift();
    assert.equal(delay, 37.5);
    frame();
  }

  assert.deepEqual(entrances, [['arrival', 'Wolfi'], ['ink', 'Wolfiora']]);
  assert.equal(title.textContent, 'Wolfiora');
});

test('landing ink keeps the plain mountain entrance when motion or WebGL is unavailable', () => {
  const source = readFileSync(new URL('../theme/source/js/landing-ink.js', import.meta.url), 'utf8');
  const window = {};
  const motion = { matches: false };
  let attempts = 0;
  const canvas = {};
  window.createAquaInk = () => (++attempts, null);
  const document = { createElement: () => canvas };
  const getComputedStyle = () => ({ getPropertyValue: token => token === '--landscape-glow' ? 'rgb(255, 219, 255)' : '#b394ab' });
  runInNewContext(source, { window, document, getComputedStyle, matchMedia: () => motion });
  const scene = { getBoundingClientRect: () => ({ width: 1500, height: 900 }) };
  window.playLandingInk(scene);
  assert.equal(attempts, 0);
  motion.matches = true;
  window.playLandingInk(scene);
  assert.equal(attempts, 1);
  assert.equal(canvas.width, 900);
  assert.equal(canvas.height, 540);
});

test('landing ink scatters varied dye, accepts viewport input, and pauses while hidden', () => {
  const source = readFileSync(new URL('../theme/source/js/landing-ink.js', import.meta.url), 'utf8');
  const callbacks = new Map();
  const events = () => ({
    addEventListener: (type, fn) => callbacks.set(type, fn),
    removeEventListener: type => callbacks.delete(type),
  });
  let removed = false, disposed = false;
  const canvas = { ...events(), style: {}, setAttribute() {}, remove: () => { removed = true; } };
  const document = { ...events(), hidden: false, createElement: () => canvas };
  const dye = [];
  const fluid = {
    splat: (...args) => dye.push(args), step() {}, render() {},
    dispose: () => { disposed = true; },
  };
  const window = { ...events(), createAquaInk: () => fluid };
  const motion = { ...events(), matches: true };
  let draw, shade = 0;
  runInNewContext(source, {
    window, document, matchMedia: () => motion,
    getComputedStyle: () => ({ getPropertyValue: () => '#d7a8f2' }),
    Math: Object.assign(Object.create(Math), { random: () => (shade += .1) % 1 }),
    requestAnimationFrame: fn => { draw = fn; return 1; },
    cancelAnimationFrame: () => { draw = undefined; },
  });
  const scene = {
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 1000, height: 600 }),
    appendChild: node => assert.equal(node, canvas),
  };
  window.playLandingInk(scene);
  for (let now = 0; now <= 900; now += 34) draw(now);
  assert.equal(dye.length, 7);
  assert.ok(dye.some(([x, y]) => x < .2 && y > .6));
  assert.ok(dye.some(([x, y]) => x > .8 && y < .3));
  assert.equal(new Set(dye.map(([, , , , color]) => color.r)).size, 7);

  callbacks.get('pointermove')({ isPrimary: true, pointerId: 1, clientX: 960, clientY: 320, timeStamp: 940 });
  draw(940);
  assert.deepEqual(dye.at(-1).slice(0, 2), [.95, .5]);
  callbacks.get('pointerdown')({ isPrimary: true, pointerId: 2, clientX: 60, clientY: 20, timeStamp: 980, type: 'pointerdown' });
  draw(980);
  assert.deepEqual(dye.at(-1).slice(0, 2), [.05, 1]);
  for (let now = 1020; now <= 5000; now += 34) draw(now);
  assert.ok(dye.length > 9);
  assert.equal(removed, false);

  document.hidden = true;
  callbacks.get('visibilitychange')();
  assert.equal(draw, undefined);
  document.hidden = false;
  callbacks.get('visibilitychange')();
  assert.equal(typeof draw, 'function');
  callbacks.get('change')();
  assert.ok(removed && disposed);
  assert.equal(callbacks.size, 0);
});

test('host widgets are explicitly enabled through theme configuration', () => {
  const site = yaml.load(readFileSync(new URL('../config/theme.yml', import.meta.url), 'utf8'));
  const theme = yaml.load(readFileSync(new URL('../theme/_config.yml', import.meta.url), 'utf8'));
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  for (const widget of ['titleTyping', 'fish', 'osuWheel', 'postCalendar', 'petalsImage']) {
    assert.ok(!theme.widgets[widget] && site.widgets[widget]);
    assert.ok(layout.includes(`if theme.widgets.${widget}`));
  }
});

test('the navigation uses the brand instead of a separate home item', () => {
  const site = yaml.load(readFileSync(new URL('../config/theme.yml', import.meta.url), 'utf8'));
  const theme = yaml.load(readFileSync(new URL('../theme/_config.yml', import.meta.url), 'utf8'));
  assert.equal(site.homePath, '/');
  assert.ok(!Object.hasOwn(site.menu, 'home') && !Object.hasOwn(theme.menu, 'home'));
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

test('only detail pages opt in to the content panel', () => {
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  const outline = readFileSync(new URL('../theme/source/css/_common/outline/outline.styl', import.meta.url), 'utf8');
  assert.match(layout, /'content-detail': is_post\(\) \|\| Boolean\(page\.work\)/);
  assert.doesNotMatch(outline.match(/^#main \{[\s\S]+?^\}/m)[0], /background:|box-shadow:|border:/);
  assert.match(outline, /main\.content-detail #main \{[^}]*background:[^}]*box-shadow:/);
});

test('the sticky TOC shares the visible nav offset and the waves fade over two grid units', () => {
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const styles = stylus(`
    @import '_mixins'
    $sidebar-desktop = grid-span(var(--grid-sidebar-columns))
    @import '_common/outline/sidebar/sidebar'
    @import '_common/outline/header/waves'
  `.replace(/^    /gm, '')).include(cssDir).render();
  assert.match(styles, /#sidebar \{[^}]*position: sticky;[^}]*height: calc\(100dvh - var\(--toc-offset\)\);[^}]*top: var\(--toc-offset\);[^}]*transition: top 200ms ease-in-out/);
  assert.match(styles, /body:has\(#nav\.show\.up\) #sidebar \{\s*--toc-offset: 52px;/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\) \{\s*#sidebar \{\s*transition: none;/);
  assert.match(styles, /#waves \+ main::before \{[^}]*top: -16px;[^}]*height: 16px;[^}]*background: linear-gradient\(to bottom, transparent, var\(--grey-1\)\);/);
});
