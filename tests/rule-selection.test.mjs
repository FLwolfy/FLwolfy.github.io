import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

const select = (...args) => execFileSync(process.execPath, ['tools/select-rules.mjs', ...args], { encoding: 'utf8' })
  .trim().split('\n').map((path) => path.split('/').pop());

test('rule paths route component and content work without unrelated rules', () => {
  assert.deepEqual(select('--paths', 'src/components/PostCard.astro'), ['architecture.md', 'design.md', 'validation.md']);
  assert.deepEqual(select('--paths', 'src/content/posts/en/entry.md'), ['architecture.md', 'content.md', 'validation.md']);
});

test('work tags can opt into delivery independently of paths', () => {
  assert.deepEqual(select('--paths', 'README.md', '--tags', 'delivery'), ['delivery.md', 'validation.md']);
});
