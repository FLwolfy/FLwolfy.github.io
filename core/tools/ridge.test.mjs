import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityRows, ridgePaths } from '../content/ridge.cjs';

test('ridge buckets commits by UTC hour and Monday-started week, omitting future dates', () => {
  const { rows } = activityRows([
    '2026-11-29T23:45:00Z', '2026-11-30T14:10:00+02:00', '2026-12-04T12:00:00Z', 'bad',
  ], new Date('2026-12-03T00:00:00Z'));
  assert.equal(rows.length, 26);
  assert.equal(rows.at(-2)[23], 1);
  assert.equal(rows.at(-1)[12], 1);
  assert.equal(rows.flat().reduce((sum, count) => sum + count), 2);
  assert.equal(ridgePaths(rows).length, 26);
  assert.match(ridgePaths(rows).at(-1).fill, /^M 0 385 .* V 430 H 0 Z$/);
  assert.doesNotMatch(ridgePaths(rows).at(-1).line, /NaN/);
});
