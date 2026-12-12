import test from 'node:test';
import assert from 'node:assert/strict';
import { PSYCHE_COFFER_LOCK as lock } from '../src/psyche-coffer-lock.mjs';

test('the coffer lock is embedded in the case without moving its visible face',()=>{
  const front=.44/2, rear=lock.z-lock.depth/2;
  assert.ok(front-rear>=.01,'positive mounting overlap');
  assert.ok(Math.abs(lock.z+lock.depth/2-.275)<1e-12);
  assert.deepEqual([lock.width,lock.height,lock.y],[.1,.12,.29]);
  assert.ok(lock.width/2<.7/2);
  assert.ok(lock.y-lock.height/2>0 && lock.y+lock.height/2<=.35+1e-12);
});
