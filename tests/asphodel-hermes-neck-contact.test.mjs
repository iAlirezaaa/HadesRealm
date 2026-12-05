import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShadesLandscape } from '../src/shades-landscape.js';

function interval(ray, mesh) {
  const hits = ray.intersectObject(mesh, false);
  assert.ok(hits.length >= 2, mesh.name + ': expected entry and exit');
  return [hits[0].distance, hits.at(-1).distance];
}

for (const webgl of [true, false]) {
  test('Hermes neck joins shoulder and head during idle motion (' + (webgl ? 'WebGL' : 'SVG') + ')', () => {
    const scene = createShadesLandscape({ parent: new THREE.Group(), webgl });
    try {
      const hermes = scene.root.getObjectByName('Hermes-Psychopompos');
      const head = hermes.getObjectByName('Hermes-head');
      const neck = hermes.getObjectByName('Hermes-neck');
      const shoulder = hermes.children.find(o => o.isMesh && o.geometry.type === 'BoxGeometry' && o.position.y === 2.26);
      const skull = head.children.find(o => o.isMesh && o.geometry.type === 'IcosahedronGeometry');
      assert.ok(neck?.isMesh && shoulder && skull);
      assert.equal(neck.parent, hermes);
      assert.deepEqual(head.position.toArray(), [0, 2.76, 0]);
      assert.deepEqual(neck.scale.toArray(), [.13, .26, .13]);
      for (const time of [0, 1, 7, 23, 1000, 86400]) {
        scene.update(time);
        scene.root.updateMatrixWorld(true);
        for (const x of [-.035, .035]) for (const z of [-.025, .025]) {
          const origin = hermes.localToWorld(new THREE.Vector3(x, 1.9, z));
          const direction = new THREE.Vector3(0, 1, 0).transformDirection(hermes.matrixWorld);
          const ray = new THREE.Raycaster(origin, direction, 0, 2);
          const a = interval(ray, shoulder), b = interval(ray, neck), c = interval(ray, skull);
          assert.ok(c[0] - a[1] > .02, 'control: shoulder and head alone do not meet');
          assert.ok(a[1] - b[0] > .04, 'neck must overlap shoulder');
          assert.ok(b[1] - c[0] > .10, 'neck must overlap the animated skull');
        }
      }
    } finally { scene.dispose(); }
  });
}
