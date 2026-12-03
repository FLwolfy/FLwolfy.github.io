import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishedAssetPath, readPosts } from '../content/posts.js';
import { createTaxonomy, autoTagSlug } from '../content/taxonomy.js';
import { readPersonal, readYaml } from '../content/personal.js';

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

test('the authoring tree contains both migrated posts and drafts and has valid personal data', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const posts = readPosts(root, createTaxonomy(readYaml(root, 'blog/taxonomy.yml')));
  assert.equal(posts.find(post => post.slug === 'infinite-wheel')?.route, 'blog/infinite-wheel');
  assert.ok(posts.some(post => post.draft));
  assert.ok(readPersonal(root).cv.name);
});

test('personal content validates references, block variants and media before publishing', t => {
  const root = mkdtempSync(join(tmpdir(), 'personal-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'cv'));
  mkdirSync(join(root, 'works/sample/assets'), { recursive: true });
  const write = (file, data) => writeFileSync(join(root, file), JSON.stringify(data));
  const cv = { name: 'Name', headline: 'Headline', intro: 'Intro', selectedWorks: ['sample'] };
  const work = { title: 'Title', summary: 'Summary', role: 'Role', motif: 'Motif', tags: ['Graphics'], layout: 'exhibit', accent: 'rose',
    blocks: [{ type: 'hero', src: 'assets/cover.webp', alt: 'A cover' }] };
  write('cv/cv.yml', cv);
  write('works/sample/work.yml', work);
  assert.throws(() => readPersonal(root), /works\/sample\/work.yml: blocks\[0\].src does not exist/);
  write('works/sample/assets/cover.webp', 'fixture');
  assert.equal(readPersonal(root).works[0].slug, 'sample');
  work.blocks[0].variant = 'wrong';
  write('works/sample/work.yml', work);
  assert.throws(() => readPersonal(root), /blocks\[0\].variant is unsupported/);
  work.blocks[0].variant = 'framed';
  write('works/sample/work.yml', work);
  write('cv/cv.yml', { ...cv, selectedWorks: ['missing'] });
  assert.throws(() => readPersonal(root), /cv\/cv.yml: selectedWorks\[0\] must reference an existing work/);
});
