import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { REGIONS } from '../src/world-layout.js';
import { MYTH_LAYOUTS } from '../src/myth-episodes.js';
import { pickWorldTarget } from '../src/world-picking.js';

const hit = (id, distance) => ({ distance, object: { userData: { id } } });

function pickTargets() {
  const root = new THREE.Group(), targets = [], material = new THREE.MeshBasicMaterial();
  for (const [id, region] of Object.entries(REGIONS)) {
    const group = new THREE.Group();
    group.position.set(region.x, region.y, region.z);
    group.scale.setScalar(region.scale);
    const radius = region.radius / region.scale;
    const height = Math.max(3, (region.height - region.y) / region.scale);
    const target = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 12), material);
    target.position.y = height / 2 - 0.2;
    target.userData.id = id;
    group.add(target); root.add(group); targets.push(target);
  }
  for (const [id, layout] of Object.entries(MYTH_LAYOUTS)) {
    const target = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 10, 8), material);
    target.position.set(layout.position[0], layout.position[1] + 5, layout.position[2]);
    target.userData.id = 'myth:' + id;
    root.add(target); targets.push(target);
  }
  root.updateMatrixWorld(true);
  return {
    intersections(position, target) {
      const origin = new THREE.Vector3(...position);
      const direction = new THREE.Vector3(...target).sub(origin).normalize();
      return new THREE.Raycaster(origin, direction).intersectObjects(targets, false);
    },
    dispose() { targets.forEach(target => target.geometry.dispose()); material.dispose(); },
  };
}

test('actual nested cylinders cannot steal clicks from the focused phase-three subject', () => {
  const targets = pickTargets();
  // Preserve the rays that exposed the regression independently of later
  // camera-composition changes: broad ancestor targets are nearer in all three.
  const cases = [
    { id: 'titan-prison', parent: 'tartarus', position: [139, 21, 43], target: [139, -40, -8] },
    { id: 'sisyphus-slope', parent: 'punishments', position: [106, 30, -10], target: [101, 8, -53] },
    { id: 'tantalus-pool', parent: 'punishments', position: [176, 28, -19], target: [155, 7, -52] },
  ];
  try {
    for (const probe of cases) {
      const hits = targets.intersections(probe.position, probe.target);
      assert.equal(hits[0]?.object.userData.id, probe.parent, `${probe.id}: regression ray must hit the ancestor first`);
      assert.ok(hits.some(h => h.object.userData.id === probe.id));
      assert.equal(pickWorldTarget(hits, probe.id), probe.id);
      assert.equal(pickWorldTarget([...hits].reverse(), probe.id), probe.id, 'selection depends on distance, not array order');
      assert.equal(pickWorldTarget(hits), probe.parent, 'overview keeps the near region instead of jumping into its depths');
    }
  } finally { targets.dispose(); }
});

test('nested focus suppresses the whole ancestor chain, not siblings or independent places', () => {
  const ancestors = [hit('tartarus', 6), hit('punishments', 20)];
  assert.equal(pickWorldTarget([...ancestors, hit('sisyphus-slope', 35)], 'sisyphus-slope'), 'sisyphus-slope');
  assert.equal(pickWorldTarget([...ancestors, hit('tantalus-pool', 25), hit('sisyphus-slope', 35)], 'sisyphus-slope'), 'tantalus-pool');
  assert.equal(pickWorldTarget([...ancestors, hit('phlegethon', 25), hit('sisyphus-slope', 35)], 'sisyphus-slope'), 'phlegethon');
});

test('explicit story hits keep their distance priority without forcing a regional click into the myth player', () => {
  const ancestors = [hit('tartarus', 6), hit('punishments', 20)];
  assert.equal(pickWorldTarget([...ancestors, hit('myth:sisyphus', 30), hit('sisyphus-slope', 35)], 'sisyphus-slope'), 'myth:sisyphus');
  assert.equal(pickWorldTarget([...ancestors, hit('sisyphus-slope', 35), hit('myth:sisyphus', 42)], 'sisyphus-slope'), 'sisyphus-slope');
  assert.equal(pickWorldTarget([hit('myth:tantalus', 8), hit('tantalus-pool', 16)]), 'myth:tantalus');
});

test('focus never manufactures a hit or captures clicks outside its own target', () => {
  assert.equal(pickWorldTarget([hit('punishments', 20)], 'sisyphus-slope'), 'punishments');
  assert.equal(pickWorldTarget([hit('tartarus', 6), hit('myth:sisyphus', 30)], 'sisyphus-slope'), 'tartarus');
  assert.equal(pickWorldTarget([], 'titan-prison'), null);
  assert.equal(pickWorldTarget([hit('tartarus', 6), hit('titan-prison', 50)], 'unknown'), 'tartarus');
});
