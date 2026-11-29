import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShadesWaters, SHADES_WATERS_VIEWS } from '../src/shades-waters.js';

const transforms = root => {
  const values = [];
  root.traverse(object => values.push(...object.matrixWorld.elements, Number(object.visible)));
  return values;
};

test('water settings retain the same bounded native geometry without WebGL', () => {
  const native = createShadesWaters({ parent: new THREE.Group(), webgl: true });
  const vector = createShadesWaters({ parent: new THREE.Group(), webgl: false });
  assert.deepEqual(native.getInfo().regions, ['styx', 'cocytus', 'unburied-shore']);
  assert.equal(native.getInfo().triangles, vector.getInfo().triangles);
  assert.ok(native.getInfo().staticTriangles < 25000);
  assert.ok(native.getInfo().staticMeshes < 40);
  assert.equal(vector.motionRoots.length, 5);
  for (const scene of [native, vector]) {
    scene.root.traverse(object => {
      if (!object.isMesh) return;
      assert.ok(!object.isInstancedMesh, 'SVG must retain ordinary geometry');
      assert.ok(Array.from(object.geometry.getAttribute('position').array).every(Number.isFinite));
    });
    scene.dispose();
  }
});

test('caller time moves each water setting and the same time preserves every transform', () => {
  const scene = createShadesWaters({ parent: new THREE.Group(), webgl: false });
  const before = scene.motionRoots.map(transforms);
  scene.update(8.3);
  scene.motionRoots.forEach((root, i) => assert.notDeepEqual(transforms(root), before[i], root.name + ' must have meaningful motion'));
  const paused = scene.motionRoots.map(transforms);
  scene.update(8.3);
  assert.deepEqual(scene.motionRoots.map(transforms), paused);
  scene.update(Number.NaN);
  assert.deepEqual(scene.motionRoots.map(transforms), paused);
  scene.dispose();
});

test('curated near views keep the named subjects clear of their own architecture', () => {
  const scene = createShadesWaters({ parent: new THREE.Group(), webgl: false });
  for (const [place, name, view] of [
    ['styx', 'Iris-bearing-oath-water', 'oath'],
    ['styx', 'Styx-at-the-source', 'source'],
    ['cocytus', 'Cocytus-standing-shade', 'echoes'],
    ['cocytus', 'Cocytus-listening-shade', 'echoes'],
    ['unburied-shore', 'Elpenor-by-the-oar', 'memorial'],
  ]) {
    const actor = scene.root.getObjectByName(name);
    const face = actor.localToWorld(new THREE.Vector3(0, 1.56, 0));
    const camera = new THREE.Vector3(...SHADES_WATERS_VIEWS[place][view].position);
    const ray = new THREE.Raycaster(camera, face.clone().sub(camera).normalize(), 0, camera.distanceTo(face) - .15);
    assert.equal(ray.intersectObject(scene.staticRoot, true).length, 0, name + ' is covered by local architecture');
  }
  scene.dispose();
});

test('teardown is idempotent and leaves the parent and unrelated resources intact', () => {
  const parent = new THREE.Group(), geometry = new THREE.BoxGeometry(), material = new THREE.MeshBasicMaterial();
  const retained = new THREE.Mesh(geometry, material); parent.add(retained);
  let disposed = 0; geometry.addEventListener('dispose', () => disposed++); material.addEventListener('dispose', () => disposed++);
  const scene = createShadesWaters({ parent });
  scene.dispose(); scene.dispose(); scene.update(20);
  assert.deepEqual(parent.children, [retained]);
  assert.equal(disposed, 0);
  assert.equal(scene.getInfo().disposed, true);
  geometry.dispose(); material.dispose();
});
