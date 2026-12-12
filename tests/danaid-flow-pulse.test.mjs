import test from 'node:test';
import assert from 'node:assert/strict';
import { pulseTubePositions } from '../src/danaid-flow-pulse.mjs';

test('tube pulse preserves each ring center and varies only its radius without accumulated drift', () => {
  const centers = [0, 0, 0, 5, -2, 3];
  const rest = new Float32Array([-.25,0,0,.25,0,0,-.25,0,0,4.75,-2,3,5.25,-2,3,4.75,-2,3]);
  const target = rest.slice();
  for (const factor of [.985, 1, .992, .985, 1]) {
    pulseTubePositions(target, rest, centers, 3, factor);
    for (let i = 0; i < 2; i++) {
      const v = i * 9;
      assert.ok(Math.abs((target[v] + target[v + 3]) / 2 - centers[i*3]) < 1e-6);
      assert.ok(Math.abs(target[v+3] - target[v] - .5*factor) < 1e-6);
      assert.equal(target[v+1], centers[i*3+1]);
      assert.equal(target[v+2], centers[i*3+2]);
      assert.deepEqual(target.slice(v,v+3), target.slice(v+6,v+9));
    }
  }
  assert.deepEqual(target, rest);
});
