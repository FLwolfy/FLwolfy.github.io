import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import stylus from 'stylus';

test('index layouts share one shuffled playlist and retain explicit page covers', () => {
  const helpers = new Map();
  const filters = new Map();
  const covers = Array.from({ length: 6 }, (_, i) => `/covers/${i}.webp`);
  const hexo = {
    extend: {
      helper: { register: (name, helper) => helpers.set(name, helper) },
      filter: { register: (name, filter) => filters.set(name, filter) },
    },
    theme: { config: { index_images: covers, image_list: ['/fallback.webp'] } },
    config: {},
  };
  runInNewContext(readFileSync(new URL('../theme/scripts/helpers/engine.js', import.meta.url), 'utf8'), {
    hexo,
    require: () => ({ url_for: value => value }),
  });
  const readCover = helpers.get('_cover_index').bind({ _image_url: helpers.get('_image_url') });
  const home = readCover({ path: 'index.html' }, true);
  assert.strictEqual(readCover({ path: 'blog/index.html' }, true), home);
  assert.strictEqual(readCover({ path: 'works/index.html' }, true), home);
  assert.deepEqual([...home].sort(), covers);
  assert.equal(readCover({ cover: '/custom.webp' }, true), '/custom.webp');
  filters.get('before_generate')();
  assert.notStrictEqual(readCover({ path: 'index.html' }, true), home);
});

test('hero cover starts fully visible and still advances every ten seconds', () => {
  const cssDir = fileURLToPath(new URL('../theme/source/css/', import.meta.url));
  const css = stylus('@import "_scale"\n@import "_common/outline/header/image"').include(cssDir).render();
  assert.match(css, /#imgs \.item:nth-child\(1\)\s*\{\s*animation-delay: -3s/);
  assert.match(css, /#imgs \.item:nth-child\(2\)\s*\{\s*animation-delay: 7s/);
  assert.match(css, /@keyframes imageAnimation[\s\S]*?5%\s*\{\s*opacity: 1/);
});
