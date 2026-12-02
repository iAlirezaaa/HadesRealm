import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { anyOccluderHit } from '../src/svg-ray-any-hit.js';

test('first-hit SVG query agrees with Three Raycaster on real meshes, layers, near/far and misses', () => {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial();
  const make = (x, z, layer = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, 0, z);
    mesh.layers.set(layer);
    mesh.updateMatrixWorld(true);
    return mesh;
  };
  const ignored = make(0, -2, 1), miss = make(3, -3), far = make(0, -20);
  const blocker = make(0, -5), nearer = make(0, -3);
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1), 0.1, 10);
  const scratch = [];
  try {
    for (const list of [[], [ignored, miss, far], [ignored, miss, far, blocker, nearer], [nearer, blocker], [far, blocker]]) {
      const metrics = { candidateRaycasts: 0 };
      assert.equal(anyOccluderHit(ray, list, scratch, metrics), ray.intersectObjects(list, false).length > 0);
      assert.deepEqual(scratch, []);
    }
    const metrics = { candidateRaycasts: 0 };
    assert.equal(anyOccluderHit(ray, [blocker, nearer], scratch, metrics), true);
    assert.equal(metrics.candidateRaycasts, 1);
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
