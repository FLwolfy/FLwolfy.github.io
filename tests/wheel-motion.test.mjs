import assert from 'node:assert/strict';
import test from 'node:test';
import { follow, wheelPose, wrap } from '../src/lib/wheel-motion.mjs';

test('wheel indexes wrap in both directions including the recycled slots', () => {
  assert.equal(wrap(-1, 3), 2);
  assert.equal(wrap(3, 3), 0);
  assert.equal(wrap(-7, 3), 2);
});

test('interpolation is stable across frame rates and settles precisely', () => {
  assert.ok(Math.abs(follow(follow(0, 3, 8), 3, 8) - follow(0, 3, 16)) < 1e-12);
  assert.equal(follow(2.9999, 3, 16), 3);
  assert.equal(follow(0, 3, 16, true), 3);
});

test('items follow a symmetric arc and fade away from the center', () => {
  assert.deepEqual(wheelPose(0), { x: 0, y: 0, scale: 1, opacity: 1 });
  assert.equal(wheelPose(1).x, wheelPose(-1).x);
  assert.equal(wheelPose(1).y, -wheelPose(-1).y);
  assert.ok(wheelPose(1).opacity > wheelPose(2).opacity);
});
