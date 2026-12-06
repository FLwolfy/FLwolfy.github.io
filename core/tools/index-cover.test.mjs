import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

test('index layouts use one fallback image and retain explicit page covers', () => {
  const helpers = new Map();
  const covers = Array.from({ length: 6 }, (_, i) => `/covers/${i}.webp`);
  const hexo = {
    extend: {
      helper: { register: (name, helper) => helpers.set(name, helper) },
    },
    theme: { config: { index_images: covers, image_list: ['/fallback.webp'] } },
    config: {},
  };
  runInNewContext(readFileSync(new URL('../theme/scripts/helpers/engine.js', import.meta.url), 'utf8'), {
    hexo,
    require: () => ({ url_for: value => value }),
  });
  const readCover = helpers.get('_cover_index').bind({ _image_url: helpers.get('_image_url') });
  for (const path of ['index.html', 'blog/index.html', 'works/index.html']) {
    assert.ok(covers.includes(readCover({ path })));
  }
  assert.equal(readCover({ cover: '/custom.webp' }), '/custom.webp');
  assert.equal(readCover({ photos: ['/photo.webp'] }), '/photo.webp');
  hexo.theme.config.index_images = [];
  assert.equal(readCover({ path: 'index.html' }), '/fallback.webp');
});

test('blog starts with the latest available cover and rotates separately from the wheel selection', () => {
  const layout = readFileSync(new URL('../theme/layout/_partials/layout.pug', import.meta.url), 'utf8');
  const index = readFileSync(new URL('../theme/layout/index.pug', import.meta.url), 'utf8');
  const generator = readFileSync(new URL('../theme/scripts/generaters/index.js', import.meta.url), 'utf8');
  assert.match(generator, /wheelPosts: posts.sort\('-date'\)/);
  assert.match(index, /\+wheelCovers\(postCovers\[0\], 'blog-covers', postCovers.slice\(1\)\)/);
  assert.match(index, /initialPost = wheelPosts\[Math.floor\(wheelPosts.length \/ 2\)\]/);
  assert.match(index, /img\.wheel-hero-cover\(class=cover \? 'is-current'/);
  assert.doesNotMatch(layout, /cycle = covers.length|animation-delay:|each image, index in covers/);
  const wheel = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  assert.match(wheel, /panel\?\.querySelectorAll\('\.wheel-panel-covers \.wheel-hero-cover'\)/);
  const rotation = readFileSync(new URL('../theme/source/js/blog-covers.js', import.meta.url), 'utf8');
  assert.match(rotation, /motion.matches && !document.hidden/);
  assert.match(rotation, /Math.floor\(Math.random\(\) \* choices.length\)/);
});
