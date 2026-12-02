import test from 'node:test';
import assert from 'node:assert/strict';
import { anyOccluderHit } from '../src/svg-ray-any-hit.js';

const fake = {
  intersectObject(object, recursive, target) {
    assert.equal(recursive, false);
    if (object.layer && object.hit) target.push({ distance: object.hit });
    return target;
  },
  intersectObjects(objects, recursive, target) {
    for (const object of objects) this.intersectObject(object, recursive, target);
    return target.sort((a, b) => a.distance - b.distance);
  },
};

test('boolean occlusion exits at first actual hit, not the first candidate', () => {
  const objects = [{ layer: false, hit: 1 }, { layer: true, hit: 0 }, { layer: true, hit: 7 }, { layer: true, hit: 2 }];
  const scratch = [{ distance: 99 }], metrics = { candidateRaycasts: 0 };
  assert.equal(anyOccluderHit(fake, objects, scratch, metrics), true);
  assert.equal(metrics.candidateRaycasts, 3);
  assert.deepEqual(scratch, []);
});

test('no-hit and empty lists preserve false and clear reused scratch', () => {
  const scratch = [{ distance: 1 }], metrics = { candidateRaycasts: 0 };
  assert.equal(anyOccluderHit(fake, [], scratch, metrics), false);
  assert.equal(anyOccluderHit(fake, [{ layer: false, hit: 1 }, { layer: true, hit: 0 }], scratch, metrics), false);
  assert.equal(metrics.candidateRaycasts, 2);
  assert.deepEqual(scratch, []);
});

test('first-hit result matches full ordered scan for every five-candidate hit and layer pattern', () => {
  const scratch = [];
  for (let mask = 0; mask < 1024; mask++) {
    const objects = Array.from({ length: 5 }, (_, i) => ({ layer: Boolean(mask & (1 << i)), hit: mask & (1 << (i + 5)) ? i + 1 : 0 }));
    const metrics = { candidateRaycasts: 0 };
    const expected = fake.intersectObjects(objects, false, []).length > 0;
    assert.equal(anyOccluderHit(fake, objects, scratch, metrics), expected);
    assert.equal(metrics.candidateRaycasts, expected ? objects.findIndex(object => object.layer && object.hit) + 1 : 5);
    assert.deepEqual(scratch, []);
  }
});
