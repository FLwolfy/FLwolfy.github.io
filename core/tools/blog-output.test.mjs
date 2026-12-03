import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blogRedirects, linkErrors, redirectPage } from './blog-output.cjs';

test('retired taxonomy URLs at both prefixes redirect directly to the blog index', () => {
  assert.deepEqual(blogRedirects({
    '/tags/test/': '/blog/tags/test/',
    '/old-post/': '/blog/post/',
  }), {
    '/tags/test/': '/blog/',
    '/blog/tags/test/': '/blog/',
    '/old-post/': '/blog/post/',
  });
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
