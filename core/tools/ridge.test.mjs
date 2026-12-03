import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import yaml from 'js-yaml';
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

test('Pages refreshes the ridge before scheduled or manual deployments without blocking builds on failure', () => {
  const workflow = yaml.load(readFileSync(new URL('../../.github/workflows/pages.yml', import.meta.url), 'utf8'));
  assert.ok(workflow.on.push.branches.includes('main'));
  assert.ok(workflow.on.schedule.length);
  assert.ok(Object.hasOwn(workflow.on, 'workflow_dispatch'));

  const steps = workflow.jobs.build.steps;
  const refresh = steps.findIndex(step => step.run === 'node core/tools/refresh-ridge.cjs');
  const build = steps.findIndex(step => step.run === 'npm run build');
  assert.ok(refresh >= 0 && refresh < build);
  assert.equal(steps[refresh].if, "github.event_name == 'schedule' || github.event_name == 'workflow_dispatch'");
  assert.equal(steps[refresh]['continue-on-error'], true);
  assert.equal(steps[refresh].env.GH_TOKEN, '${{ secrets.GITHUB_TOKEN }}');
  assert.ok(steps.slice(build + 1).some(step => step.with?.path === 'core/.generated/public'));
  assert.equal(workflow.jobs.deploy.needs, 'build');
});
