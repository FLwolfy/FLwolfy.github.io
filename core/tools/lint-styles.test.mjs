import { deepEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { violations } from './lint-styles.mjs';

test('reports raw lengths, breakpoints, and colors by line', () => {
  deepEqual(violations('  padding: 5rpx -1.2rem;\n  @media (min-width: 820px)\n  color: #abc;\n  background: rgba(0, 0, 0, .5) white;'), [
    { line: 1, value: '5rpx' }, { line: 1, value: '-1.2rem' },
    { line: 2, value: '820px' }, { line: 3, value: '#abc' },
    { line: 4, value: 'rgba(' }, { line: 4, value: 'white' }
  ]);
});

test('accepts tokens, selectors, comments and asset URLs', () => {
  deepEqual(violations('#abc {\n  width: calc(100% - $space-4); /* 12px */\n  color: var(--color-blue);\n  background: url("/images/16px.svg#def");\n}'), []);
});
