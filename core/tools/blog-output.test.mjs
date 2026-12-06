import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { linkErrors, redirectPage } from './blog-output.cjs';

test('statistics uses the announcement date and renders all charts once the document and library are ready', async () => {
  const article = slug => readFileSync(new URL(`../../blog/${slug}/index.md`, import.meta.url), 'utf8');
  const stats = article('site-statistics');
  assert.equal(stats.match(/^date: (.+)$/m)[1], article('announce').match(/^date: (.+)$/m)[1]);
  let tag;
  runInNewContext(readFileSync(new URL('../site/hooks/echarts.js', import.meta.url), 'utf8'), {
    hexo: { extend: { tag: { register: (_, render) => { tag = render; } } } },
  });
  const scripts = [];
  const ready = [];
  const options = [];
  const charts = [...stats.matchAll(/{% echarts (\w+) %}/g)].map(match => match[1]);
  const document = {
    readyState: 'loading',
    createElement: () => ({}),
    head: { appendChild: script => scripts.push(script) },
    addEventListener: (event, callback) => { if (event === 'DOMContentLoaded') ready.push(callback); },
    documentElement: {},
    getElementById: id => ({ id, clientWidth: 400, clientHeight: 320 }),
  };
  const window = { addEventListener() {} };
  const context = {
    window, document, getComputedStyle: () => [], console,
    ResizeObserver: class { observe() {} },
    MutationObserver: class { observe() {} },
    echarts: { init: el => ({ resize() {}, setOption: option => options.push([el.id, option.label]) }) },
  };
  for (const id of charts) runInNewContext(tag([id], `{label:"${id}"}`).split('<script>')[1].split('</script>')[0], context);
  assert.deepEqual(charts, ['postCalendar', 'categoryPie', 'tagsRose']);
  assert.equal(scripts.length, 1);
  scripts[0].onload();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(options, []);
  ready.forEach(callback => callback());
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(options, charts.map(id => ['chart-' + id, id]));
});

test('published listing URLs are preserved only as direct blog redirects', () => {
  const routes = JSON.parse(readFileSync(new URL('../config/legacy-blog-routes.json', import.meta.url), 'utf8'));
  for (const section of ['archives', 'categories', 'tags']) {
    for (const prefix of ['/', '/blog/']) assert.equal(routes[prefix + section + '/'], '/blog/');
  }
  assert.equal(routes['/acg/guide/lucario-guide/'], '/blog/lucario-guide/');
  for (const previous of ['/stats/', '/statistics/']) assert.equal(routes[previous], '/blog/site-statistics/');
  assert.ok(Object.entries(routes).every(([from, to]) => !/^\/(?:blog\/)?(?:archives|categories|tags)\//.test(from) || to === '/blog/'));
});

test('legacy pages point directly to the canonical page and are not indexable', () => {
  const html = redirectPage('/blog/post/', 'https://example.com');
  assert.match(html, /http-equiv="refresh" content="0; url=\/blog\/post\/"/);
  assert.match(html, /rel="canonical" href="https:\/\/example\.com\/blog\/post\/"/);
  assert.match(html, /location\.replace\("\/blog\/post\/" \+ location.search \+ location.hash\)/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.doesNotMatch(html, /data-pagefind-body/);
});

test('published hrefs must bypass redirects and point to existing files', () => {
  const files = new Set(['blog/index.html', 'blog/post/index.html', 'blog/post/assets/photo 1.webp']);
  const redirects = new Set(['index.html', 'old/index.html']);
  assert.deepEqual(linkErrors(`
    <a href="../">Index</a><a href="#details">Details</a>
    <a href="assets/photo%201.webp">Photo</a><a href="https://example.net/missing">External</a>
    <a href="https://example.com/old/?q=1#details">Legacy</a>
    <a href="/missing/">Missing</a>`, 'blog/post/index.html', 'https://example.com', files, redirects), [
    'blog/post/index.html: href "https://example.com/old/?q=1#details" points to a redirect',
    'blog/post/index.html: href "/missing/" points to a missing file',
  ]);
});
