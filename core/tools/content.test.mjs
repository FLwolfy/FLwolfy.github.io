import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import pug from 'pug';
import stylus from 'stylus';
import { publishedAssetPath, readPosts, stagePost } from '../content/posts.js';
import { readWorks, readHome, readRidge } from '../content/personal.js';
import { centeredFilmPosition, centeredFilmSlot, filmHeightPerWidth, filmPixelRatio, filmWindow, projectFilm, projectFilmShowcase } from '../theme/source/js/works-film-scene.js';

test('posts discover flat categories and tags without a registry', t => {
  const root = mkdtempSync(join(tmpdir(), 'taxonomy-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'blog/example'), { recursive: true });
  const write = meta => writeFileSync(join(root, 'blog/example/index.md'), `---\n${yaml.dump({ title: 'Example', ...meta })}---\n`);
  write({ categories: ['前端', '游戏开发', '前端'], tags: ['New tag', '新标签'] });
  const [post] = readPosts(root);
  assert.deepEqual(post.frontMatter.categories, ['前端', '游戏开发']);
  assert.deepEqual(post.frontMatter.tags, ['New tag', '新标签']);
  stagePost(post, root, { root: '/' });
  const staged = yaml.load(readFileSync(join(root, '_posts/blog/example.md'), 'utf8').split('---')[1]);
  assert.deepEqual(staged.categories, [['前端'], ['游戏开发']]);
  assert.deepEqual(staged.tags, post.frontMatter.tags);
  write({ categories: [['编程', '前端']] });
  assert.throws(() => readPosts(root), /blog\/example\/index.md: categories must contain flat, non-empty labels/);
  write({ tags: [['Parent', 'Child']] });
  assert.throws(() => readPosts(root), /blog\/example\/index.md: tags must contain flat, non-empty labels/);
});

test('post media uses the post URL and cannot escape the per-post asset folder', () => {
  assert.equal(publishedAssetPath('example', 'assets/my file.webp#detail'), '/blog/example/assets/my%20file.webp#detail');
  assert.throws(() => publishedAssetPath('example', 'assets/%2e%2e/private.webp'), /asset escapes its folder/);
});

test('the authoring tree contains both migrated posts and drafts and valid works data', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const posts = readPosts(root);
  assert.equal(posts.find(post => post.slug === 'infinite-wheel')?.route, 'blog/infinite-wheel');
  assert.ok(posts.some(post => post.draft));
  assert.ok(Array.isArray(readWorks(root)));
  assert.ok(readHome(root).title);
  assert.equal(readRidge(root).rows.length, 26);
});

test('homepage settings validate intro options and activity data', t => {
  const root = mkdtempSync(join(tmpdir(), 'home-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'home'));
  const write = (name, data) => writeFileSync(join(root, 'home', name), JSON.stringify(data));
  const home = { title: 'Example', github: 'example', mountains: false,
    intro: { typingDelay: 0, ink: false } };
  write('home.yml', home);
  assert.deepEqual(readHome(root), home);
  write('home.yml', { ...home, subtitle: 'A line' });
  assert.equal(readHome(root).subtitle, 'A line');
  write('home.yml', { ...home, subtitle: [] });
  assert.throws(() => readHome(root), /home\/home.yml: subtitle must be/);
  write('home.yml', { ...home, publication: { works: 'Projects', blog: 'Notes' } });
  assert.deepEqual(readHome(root).publication, { works: 'Projects', blog: 'Notes' });
  write('home.yml', { ...home, publication: { works: [] } });
  assert.throws(() => readHome(root), /publication.works must be/);
  const sky = { image: 'assets/sky.webp', fadeStart: 22, fadeEnd: 58 };
  write('home.yml', { ...home, sky });
  assert.throws(() => readHome(root), /home\/home.yml: sky.image does not exist/);
  mkdirSync(join(root, 'home/assets'));
  writeFileSync(join(root, 'home', sky.image), 'fixture');
  assert.deepEqual(readHome(root).sky, sky);
  write('home.yml', { ...home, sky: { ...sky, fadeEnd: 22 } });
  assert.throws(() => readHome(root), /home\/home.yml: sky.fadeEnd must be a percentage greater than sky.fadeStart/);
  write('home.yml', { ...home, sky: { ...sky, lightOpacity: .6 } });
  assert.equal(readHome(root).sky.lightOpacity, .6);
  write('home.yml', { ...home, sky: { ...sky, lightOpacity: 1.1 } });
  assert.throws(() => readHome(root), /home\/home.yml: sky.lightOpacity must be a number between 0 and 1/);
  write('home.yml', { ...home, intro: { typingDelay: 75, ink: { jets: 0, darkBrightness: .62 } } });
  assert.throws(() => readHome(root), /home\/home.yml: intro.ink.jets must be an integer/);
  write('ridge.json', { since: '2026-06-08', rows: [[-1]] });
  assert.throws(() => readRidge(root), /home\/ridge.json: rows must have 26 weeks/);
});

test('portfolio supports an empty collection and validates Markdown periods and covers', t => {
  const root = mkdtempSync(join(tmpdir(), 'personal-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'works'));
  assert.deepEqual(readWorks(root), []);
  mkdirSync(join(root, 'works/sample/assets'), { recursive: true });
  const write = (end, sticky = true, production = 'team') => writeFileSync(join(root, 'works/sample/index.md'),
    `---\ntitle: Title\nstart: '2025-10'\nend: '${end}'\ncover: assets/cover.webp\nsticky: ${sticky}\nproduction: ${production}\n---\n## Markdown body`);
  write('2025-09');
  assert.throws(() => readWorks(root), /end must be present or use the same precision as start and be no earlier/);
  write('present');
  assert.throws(() => readWorks(root), /cover does not exist/);
  writeFileSync(join(root, 'works/sample/assets/cover.webp'), 'fixture');
  const [work] = readWorks(root);
  assert.equal(work.frontMatter.duration, '2025.10 – 至今');
  assert.equal(work.slug, 'sample');
  stagePost(work, join(root, 'staged'), { root: '/' }, 'works');
  const page = readFileSync(join(root, 'staged/works/sample/index.md'), 'utf8');
  assert.match(page, /layout: work/);
  assert.match(page, /sticky: true/);
  assert.match(page, /production: team/);
  assert.match(page, /cover: \/works\/sample\/assets\/cover.webp/);
  assert.match(page, /## Markdown body/);
  write('present', '"yes"');
  assert.throws(() => readWorks(root), /sticky must be true or false/);
  write('present', true, 'other');
  assert.throws(() => readWorks(root), /production must be solo or team/);

  const writePeriod = period => writeFileSync(join(root, 'works/sample/index.md'),
    `---\ntitle: Title\n${period}\ncover: assets/cover.webp\n---\n`);
  writePeriod("start: '2023'\nend: '2026'");
  assert.equal(readWorks(root)[0].frontMatter.duration, '2023 – 2026');
  assert.equal(readWorks(root)[0].frontMatter.workSortDate, '2026-00:2023-00');
  writePeriod("start: '2023'\nend: '2023'");
  assert.equal(readWorks(root)[0].frontMatter.duration, '2023');
  writePeriod("start: '2023'\nend: '2023-01'");
  assert.throws(() => readWorks(root), /same precision/);
  writePeriod("duration: '6 天（Game Jam）'");
  const { duration, date, workSortDate } = readWorks(root)[0].frontMatter;
  assert.deepEqual({ duration, date, workSortDate }, { duration: '6 天（Game Jam）', date: undefined, workSortDate: '0000' });
});

test('Works uses Blog segment cards with duration and production metadata', () => {
  const file = fileURLToPath(new URL('../theme/layout/_mixin/segment.pug', import.meta.url));
  const card = pug.render(readFileSync(file, 'utf8') + '\n+SMRender(work, false)', {
    filename: file,
    work: { layout: 'work', path: '/works/demo/', cover: '/cover.webp', title: 'Demo', description: 'Excerpt',
      duration: '2025.01 – 至今', production: 'team' },
    theme: { homeConfig: {} },
    _cover: work => work.cover,
    _url: (href, text, attrs) => `<a href="${href}" class="${attrs.class || ''}">${text}</a>`,
    __: key => key === 'works.team' ? '团队' : key,
  });
  assert.match(card, /class="item".*class="cover".*href="\/works\/demo\/".*src="\/cover.webp"/);
  assert.match(card, /class="meta work-meta".*i-calendar.*2025\.01 – 至今.*i-address-card.*团队/);
  assert.match(card, /<h3>.*Demo.*<div class="excerpt">Excerpt<\/div>.*class="btn">more/);
});

test('the works film links to Markdown work pages and contains no large sprocket bands', () => {
  const file = fileURLToPath(new URL('../theme/layout/_partials/works-film.pug', import.meta.url));
  const locals = {
    pinnedWorks: [
      { path: 'works/demo/', title: 'Demo', cover: '/works/demo/assets/cover.webp', sticky: true },
      { path: 'works/other/', title: 'Other', cover: '/works/other/assets/cover.webp' },
    ],
    url_for: value => '/' + value,
    _image_url: value => value,
    __: value => value,
  };
  const work = pug.renderFile(file, locals);
  assert.match(work, /href="\/works\/demo\/".*src="\/works\/demo\/assets\/cover\.webp"/);
  assert.match(work, /aria-label="Demo · post.sticky".*class="works-film-pin"/);
  assert.doesNotMatch(work, /works-film-stock|data-film-number|works-film-marks/);
  assert.doesNotMatch(work, /data-film-step/);
  const showcase = pug.renderFile(file, { ...locals, heroFilm: true });
  assert.match(showcase, /class="works-film-area works-film-showcase"/);
  assert.match(showcase, /aria-label="Demo · post.sticky".*class="works-film-pin"/);
  assert.match(showcase, /data-film-step="-1" aria-label="post.prev".*data-film-step="1" aria-label="post.next"/);
  assert.doesNotMatch(showcase, /works-film-empty|works-film-stock/);
});

test('the inset film preserves the original outer corners and loops with transparent gaps', () => {
  const expected = [
    [[148, 131], [132, 391], [416, 155], [392, 471]],
    [[423, 155], [398, 472], [917, 178], [901, 516]],
    [[925, 180], [909, 516], [1320, 243], [1299, 533]],
  ];
  const window = position => filmWindow(position, 6);
  const initial = window(1);
  const start = projectFilm(initial[1].left, 0, 1512);
  const end = projectFilm(initial[3].left - 2.1, 1, 1512);
  const referenceDx = 1299 - 148, referenceDy = 533 - 131;
  const lengthSquared = referenceDx ** 2 + referenceDy ** 2;
  const a = ((end.x - start.x) * referenceDx + (end.y - start.y) * referenceDy) / lengthSquared;
  const b = ((end.y - start.y) * referenceDx - (end.x - start.x) * referenceDy) / lengthSquared;
  assert.ok(b < 0);
  for (const [{ left }, corners] of initial.slice(1, -1).map((card, i) => [card, expected[i]])) {
    const actual = [left, left - 2.1].flatMap(s => [0, 1].map(v => projectFilm(s, v, 1512)));
    for (const [i, { x, y }] of actual.entries()) {
      const dx = corners[i][0] - 148, dy = corners[i][1] - 131;
      assert.ok(Math.hypot(x - start.x - (a * dx - b * dy), y - start.y - (b * dx + a * dy)) < 4 * Math.hypot(a, b));
    }
  }
  assert.deepEqual(window(7).map(card => card.index), initial.map(card => card.index));
  assert.deepEqual(window(-5).map(card => card.index), initial.map(card => card.index));
  for (const position of [-6.2, .25, 1, 25.6]) {
    const visible = window(position);
    assert.equal(new Set(visible.map(card => card.index)).size, visible.length);
    assert.equal(visible[0].from, initial[0].from);
    assert.equal(visible.at(-1).to, initial.at(-1).to);
    visible.slice(1).forEach(({ from }, i) => assert.ok(Math.abs(visible[i].to - from - .03) < .00001));
  }
});

test('the film fills the viewport width and keeps its intrinsic projected height', () => {
  for (const width of [1512, 1440, 1920, 900, 390]) {
    for (const position of [1, 1.5]) {
      const points = filmWindow(position, 6).flatMap(({ from, to }) => Array.from({ length: 29 }, (_, i) => {
        const s = from + (to - from) * i / 28;
        return [0, 1].map(v => projectFilm(s, v, width));
      }).flat());
      const left = Math.min(...points.map(({ x }) => x)), right = width - Math.max(...points.map(({ x }) => x));
      const top = Math.min(...points.map(({ y }) => y));
      const bottom = Math.max(...points.map(({ y }) => y));
      const filmHeight = width * filmHeightPerWidth;
      assert.ok(Math.max(left, right) <= 0, `${width}: ${left}, ${right}`);
      assert.ok(Math.abs(bottom - top - filmHeight) < 1, `${width}: ${bottom - top} vs ${filmHeight}`);
      assert.ok(top >= 0 && top < 1, `${width}: top ${top}`);
    }
  }
});

test('the hero projects one full-width card at each snap without losing the curved rims', () => {
  for (const [width, height] of [[1512, 396], [1440, 636], [900, 556], [390, 265]]) {
    for (let slot = 0; slot < 6; slot++) {
      for (const { index, from, to } of filmWindow(centeredFilmPosition(slot), 6)) {
        const points = Array.from({ length: 29 }, (_, i) =>
          [0, 1].map(v => projectFilmShowcase(from + (to - from) * i / 28, v, width, height))).flat();
        const left = Math.max(0, Math.min(...points.map(({ x }) => x)));
        const right = Math.min(width, Math.max(...points.map(({ x }) => x)));
        if (index === slot) {
          assert.ok(right - left >= width * .99);
          assert.ok(points.every(({ y }) => y >= 0 && y <= height));
          assert.notEqual(points[0].y, points.at(-2).y);
        } else {
          assert.ok(right - left <= width * .05);
        }
      }
    }
  }
});

test('film backing resolution follows display density up to DPR 3 and respects GPU limits', () => {
  for (const ratio of [1, 1.5, 2, 3]) {
    assert.equal(filmPixelRatio(1440, 400, ratio, [8192, 8192]), ratio);
  }
  assert.equal(filmPixelRatio(390, 212, 4, [8192, 8192]), 3);
  assert.equal(filmPixelRatio(2560, 600, 3, [4096, 4096]), 1.6);
  assert.equal(filmPixelRatio(1440, 900, 3, [8192, 2048]), 2048 / 900);
});

test('the two film rims cross the viewport sides at matching heights', () => {
  for (const width of [1512, 1440, 900, 390]) {
    for (const v of [0, 1]) {
      const points = Array.from({ length: 513 }, (_, i) => projectFilm(51.51 + (42.52 - 51.51) * i / 512, v, width));
      const atEdge = edge => {
        const index = points.findIndex((point, i) => i > 0 && (points[i - 1].x - edge) * (point.x - edge) <= 0);
        assert.ok(index > 0, `${width}: rim ${v} does not reach x=${edge}`);
        const [a, b] = points.slice(index - 1, index + 1);
        return a.y + (b.y - a.y) * (edge - a.x) / (b.x - a.x);
      };
      assert.ok(Math.abs(atEdge(0) - atEdge(width)) < 4, `${width}: rim ${v}`);
    }
  }
});

test('snapping centers the nearest film card, including across the loop seam', () => {
  for (let slot = -7; slot <= 7; slot++) {
    const position = centeredFilmPosition(slot);
    assert.equal(centeredFilmSlot(position), slot);
    for (const step of [-.51, -.49, .49, .51]) {
      const closest = filmWindow(position + step, 6).map(card => ({
        index: card.index,
        distance: Math.abs(projectFilm(card.left - 2.1 / 2, .5, 1).x - .5),
      })).sort((a, b) => a.distance - b.distance)[0];
      const selected = centeredFilmSlot(position + step);
      assert.equal((selected % 6 + 6) % 6, closest.index);
    }
    const card = filmWindow(position, 6).find(({ index }) => index === (slot % 6 + 6) % 6);
    for (const width of [390, 900, 1512]) {
      assert.ok(Math.abs(projectFilm(card.left - 2.1 / 2, .5, width).x - width / 2) < .001);
    }
  }
});

test('the search and hero reuse the film while only work details have the large sprocket bands', () => {
  const file = fileURLToPath(new URL('../theme/source/css/works-film.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).set('filename', file).render();
  assert.match(css, /\.works-film-area\s*\{[^}]*inset: auto 0 0;/);
  assert.match(css, /\.works-film-showcase\s*\{\s*--film-frame-width: 100vw;\s*--film-frame-height: min\(68vw, max\(160px, 100dvh - 200px - 64px\)\);/);
  assert.match(css, /\.works-film-stock-top\s*\{\s*top: 0;/);
  assert.match(css, /\.works-film-detail \.hero-scroll-down\s*\{\s*bottom: calc\(var\(--film-band-height\) \+ 8px\);/);
  assert.match(css, /\.works-film-detail #brand\s*\{\s*position: absolute;/);
  assert.match(css, /\.works-film-body > \.works-film-stock-bottom\s*\{\s*bottom: 100%;/);
  assert.match(css, /\.works-film\s*\{[^}]*inset: 50% auto auto 50%;\s*transform: translate\(-50%, -50%\);/);
  assert.match(css, /\.works-film\[data-depth\]\s*\{\s*width: var\(--film-fit-width, 100%\);\s*max-width: 100%;\s*height: var\(--film-depth-height, var\(--film-frame-height\)\);/);
  assert.match(css, /\.works-film-stock\s*\{[^}]*background-color: var\(--grey-1\);\s*mask: url\("data:image\/svg\+xml/);
  assert.match(css, /\[data-theme="dark"\] \.works-film-stock\s*\{\s*background-color: #000;/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.works-film-stock\s*\{\s*transition: background-color 240ms ease-in-out;/);
  assert.match(css, /\.works-film\s*\{\s*position: absolute;\s*z-index: 1;/);
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  assert.match(layout, /if workDetail\n\s*\.works-film-stock\.works-film-stock-top/);
  assert.match(layout, /if worksList && hasFilmPanel\n\s*!= partial\('_partials\/works-film.pug', \{ pinnedWorks, heroFilm: true \}\)/);
  assert.match(layout, /main\(class=.*'works-film-body': workDetail[^\n]*\n\s+if workDetail\n\s+\.works-film-stock\.works-film-stock-bottom/);
  assert.match(layout, /#browse-panel\.browse-panel[\s\S]*filmMode: true[^\n]*\n\s*include works-film.pug/);
});

test('the modal reel waits for initial geometry and fades without moving', () => {
  const file = fileURLToPath(new URL('../theme/source/css/works-film.styl', import.meta.url));
  const css = stylus(readFileSync(file, 'utf8')).set('filename', file).render();
  assert.match(css, /\.works-film-pending \.works-film\s*\{\s*visibility: hidden;\s*opacity: 0;/);
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const chrome = stylus("@import '_variables'\n@import '_mixins'\n@import '_common/scaffolding/animate'\n@import '_common/outline/header/header'").include(cssDir).render();
  assert.match(chrome, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.page-transition-pending,[\s\S]*?\.publication-hero #brand,\s*\.works-film-ready \.browse-panel\[data-visited\] \.works-film \{\s*animation: landing-fade-in 1\.55s cubic-bezier\(0\.42, 0, 0\.16, 1\);\s*\}\s*\}/);
  assert.match(chrome, /@keyframes landing-fade-in\s*\{\s*from\s*\{\s*opacity: 0;\s*\}\s*\}/);
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  assert.match(layout, /classList.add\('works-film-pending'\);\s*script\(src=[^\n]*works-film\.js[^\n]*defer onerror=[^\n]*classList.remove\('works-film-pending'\)/);
  const script = readFileSync(new URL('../theme/source/js/works-film.js', import.meta.url), 'utf8');
  assert.match(script, /const foreground = waitForForeground\(\);\s*Promise.all\(films.map\(film => initFilm\(film, foreground\)\)\).finally\(\(\) => \{\s*root.classList.replace\('works-film-pending', 'works-film-ready'\)/);
  assert.match(script, /await Promise.all\(\[updateDepth\(\), foreground\]\);\s*resize\(\);/);
});


test('the works reel uses the same selection stroke and inset glow as the blog wheel', () => {
  const compile = name => {
    const file = fileURLToPath(new URL(`../theme/source/css/${name}.styl`, import.meta.url));
    return stylus(readFileSync(file, 'utf8')).set('filename', file).render();
  };
  const track = compile('track');
  const wheelShadow = track.match(/\.wheel-card-glow\s*\{[^}]*box-shadow: ([^;]+);/)[1];
  const wheelLine = track.match(/--wheel-line: ([^;]+);/)[1];
  const css = compile('works-film');
  const reelShadow = css.match(/\.works-film-cover::after\s*\{[^}]*box-shadow: ([^;]+);/)[1]
    .replace(/var\((--film-glow-[a-z-]+)\)/g, (_, property) => css.match(new RegExp(`${property}: ([^;]+);`))[1]);
  assert.equal(reelShadow, wheelShadow.replace('var(--wheel-line)', wheelLine));
});
