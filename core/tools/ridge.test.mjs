import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
});

test('ridge renders five smooth closed silhouettes from interleaved activity', () => {
  const snapshot = JSON.parse(readFileSync(new URL('../../home/ridge.json', import.meta.url), 'utf8'));
  const paths = ridgePaths(snapshot.rows);
  assert.equal(paths.length, 5);
  const crests = [];
  for (const { body: path, edge } of paths) {
    assert.match(path, /^M 0\.000 [\d.]+ C .* V 1000 H 0 Z$/);
    assert.equal(path, `${edge} V 1000 H 0 Z`);
    assert.doesNotMatch(edge, /[HVZ]/);
    assert.equal(path.match(/ C /g).length, 23);
    assert.doesNotMatch(path, /NaN|Infinity/);
    const segments = [...path.matchAll(/C ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)/g)]
      .map(match => match.slice(1).map(Number));
    for (let i = 1; i < segments.length; i++) {
      const [, , , endControlY, , jointY] = segments[i - 1];
      assert.ok(Math.abs(jointY - endControlY - (segments[i][1] - jointY)) < .003);
    }
    crests.push(Math.min(Number(path.split(' ')[2]), ...segments.map(segment => segment[5])));
  }
  assert.ok(crests[0] < 175 && crests.at(-1) > 700);
  assert.ok(crests.every((crest, i) => i === 0 || crest - crests[i - 1] > 90));
  const inactive = ridgePaths(snapshot.rows.map(row => row.map(() => 0)));
  assert.ok(paths.every(({ body }, i) => body !== inactive[i].body));
  const changed = snapshot.rows.map(row => [...row]);
  changed[5][0] += 50;
  const updated = ridgePaths(changed);
  assert.notEqual(paths[0].body, updated[0].body);
  assert.deepEqual(paths.slice(1), updated.slice(1));
});

test('sparse activity produces a continuous slope instead of a horizontal baseline', () => {
  const rows = [Array(24).fill(0)];
  rows[0][23] = 1;
  const [{ edge }] = ridgePaths(rows);
  const heights = [Number(edge.split(' ')[2]), ...[...edge.matchAll(/C (?:[\d.]+ ){5}([\d.]+)/g)].map(match => Number(match[1]))];
  assert.equal(heights.length, 24);
  assert.ok(heights.every((height, i) => i === 0 || height < heights[i - 1]));
  assert.ok(heights[0] - heights[5] > 5);
});

test('ridge hover data preserves unsmoothed hourly counts and interleaved week starts', () => {
  const rows = Array.from({ length: 7 }, () => Array(24).fill(0));
  rows[0][3] = 2;
  rows[5][3] = 1;
  rows[5][18] = 4;
  rows[6][3] = 5;
  const [{ activity: first }, { activity: second }] = ridgePaths(rows, '2026-06-08');
  const expected = Array(24).fill(0);
  expected[3] = 3;
  expected[18] = 4;
  assert.deepEqual(first, { counts: expected, firstWeek: '2026-06-08', lastWeek: '2026-07-13', stride: 5 });
  assert.equal(second.counts[3], 5);
  assert.equal(second.firstWeek, '2026-06-15');
  assert.equal(second.lastWeek, '2026-07-20');
});
