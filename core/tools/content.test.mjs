import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishedAssetPath, readPosts } from '../content/posts.js';
import { createTaxonomy, autoTagSlug } from '../content/taxonomy.js';
import { readWorks, readYaml, readHome, readRidge } from '../content/personal.js';

const tree = {
  categories: [{ name: '编程', slug: 'code', children: [{ name: '前端', slug: 'frontend' }] }],
  tags: { Old: 'tag_previous' },
};

test('posts use predefined category hierarchies, while new tags get deterministic slugs', () => {
  const taxonomy = createTaxonomy(tree);
  taxonomy.validatePost({ categories: ['编程', '前端'], tags: ['Old', '新标签'] }, 'blog/example/index.md');
  assert.deepEqual(taxonomy.config(), {
    category_map: { 编程: 'code', 前端: 'frontend' },
    tag_map: { Old: 'tag_previous', 新标签: autoTagSlug('新标签') },
  });
  assert.match(autoTagSlug('新标签'), /^tag_[0-9a-f]{12}$/);
  assert.throws(() => taxonomy.validatePost({ categories: ['编程', '不存在'] }, 'blog/example/index.md'),
    /blog\/example\/index.md: undeclared category "编程 > 不存在"/);
  assert.throws(() => taxonomy.validatePost({ categories: ['前端'] }, 'blog/example/index.md'), /undeclared category "前端"/);
});

test('post media uses the post URL and cannot escape the per-post asset folder', () => {
  assert.equal(publishedAssetPath('example', 'assets/my file.webp#detail'), '/blog/example/assets/my%20file.webp#detail');
  assert.throws(() => publishedAssetPath('example', 'assets/%2e%2e/private.webp'), /asset escapes its folder/);
});

test('the authoring tree contains both migrated posts and drafts and valid works data', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const posts = readPosts(root, createTaxonomy(readYaml(root, 'blog/taxonomy.yml')));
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
  const home = { title: 'Example', github: 'example', mountains: false, fish: false,
    intro: { typingDelay: 0, ink: false } };
  write('home.yml', home);
  assert.deepEqual(readHome(root), home);
  write('home.yml', { ...home, subtitle: 'A line' });
  assert.equal(readHome(root).subtitle, 'A line');
  write('home.yml', { ...home, subtitle: [] });
  assert.throws(() => readHome(root), /home\/home.yml: subtitle must be/);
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

test('portfolio supports an empty collection and validates work block variants and media', t => {
  const root = mkdtempSync(join(tmpdir(), 'personal-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'works'));
  assert.deepEqual(readWorks(root), []);
  mkdirSync(join(root, 'works/sample/assets'), { recursive: true });
  const write = (file, data) => writeFileSync(join(root, file), JSON.stringify(data));
  const work = { title: 'Title', summary: 'Summary', role: 'Role', motif: 'Motif', tags: ['Graphics'], layout: 'exhibit', accent: 'rose',
    blocks: [{ type: 'hero', src: 'assets/cover.webp', alt: 'A cover' }] };
  write('works/sample/work.yml', work);
  assert.throws(() => readWorks(root), /works\/sample\/work.yml: blocks\[0\].src does not exist/);
  write('works/sample/assets/cover.webp', 'fixture');
  assert.equal(readWorks(root)[0].slug, 'sample');
  work.blocks[0].variant = 'wrong';
  write('works/sample/work.yml', work);
  assert.throws(() => readWorks(root), /blocks\[0\].variant is unsupported/);
});
