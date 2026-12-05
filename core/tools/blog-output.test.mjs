import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { linkErrors, redirectPage } from './blog-output.cjs';

test('published listing URLs are preserved only as direct blog redirects', () => {
  const routes = JSON.parse(readFileSync(new URL('../config/legacy-blog-routes.json', import.meta.url), 'utf8'));
  for (const section of ['archives', 'categories', 'tags']) {
    for (const prefix of ['/', '/blog/']) assert.equal(routes[prefix + section + '/'], '/blog/');
  }
  assert.equal(routes['/acg/guide/lucario-guide/'], '/blog/lucario-guide/');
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
