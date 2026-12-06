import { deepEqual, throws } from 'node:assert/strict';
import { test } from 'node:test';
import { selectRules } from './select-rules.mjs';

test('combines path and tag rules without selecting unrelated topics', () => {
  deepEqual(selectRules(['--paths', 'core/theme/source/css/app.styl', '--tags', 'delivery']),
    ['architecture.md', 'delivery.md', 'styles.md', 'validation.md']);
});

test('routes authors to the content rule for all of their folders', () => {
  for (const path of ['blog/new-post/index.md', 'works/new-work/index.md', 'home/home.yml']) {
    deepEqual(selectRules(['--paths', path]), ['content.md', 'validation.md']);
  }
});

test('selects a named rule and rejects unknown names', () => {
  deepEqual(selectRules(['--rules', 'configuration']), ['configuration.md']);
  throws(() => selectRules(['--rules', 'unknown']), /Unknown rule/);
});
