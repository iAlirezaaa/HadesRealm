import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPopulationPlan, createVectorPopulationPlan, sampleProcession, selectMovingSouls, soulPoseAt } from '../src/population-plan.js';
import { createUnderworldPopulation } from '../src/underworld-population.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES, WORLD_BOUNDS, RIVER, riverCenterZ } from '../src/world-layout.js';

const input = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES };

test('the 4,800-soul population is repeatable and distributed over supported districts and processions', () => {
  const first = createPopulationPlan(input), second = createPopulationPlan(input);
  assert.equal(first.total, 4800);
  assert.equal(new Set(first.records.map((entry) => entry.id)).size, first.total);
  assert.deepEqual(first, second);
  assert.deepEqual(first.distribution.map((entry) => entry.count), [1650, 540, 650, 330, 160, 330, 180, 330, 380, 250]);
  assert.equal(first.records.filter((entry) => entry.route).length, 1630);
  for (const entry of first.records) {
    assert.ok(entry.x > WORLD_BOUNDS.minX && entry.x < WORLD_BOUNDS.maxX);
    assert.ok(entry.z > WORLD_BOUNDS.minZ && entry.z < WORLD_BOUNDS.maxZ);
    assert.ok(entry.height >= 1.5 && entry.height <= 1.83);
    assert.ok(Math.abs(entry.z - riverCenterZ(entry.x)) > RIVER.halfWidth, `${entry.id} should stand on a bank, not in the river.`);
    assert.ok(Math.hypot((entry.x - 139) / 43, (entry.z - 25) / 43) > 1, `${entry.id} should not stand over Tartarus.`);
  }
});

test('processions move continuously on their routes and retain finite heights through repeated turns', () => {
  const plan = createPopulationPlan(input);
  for (const route of plan.routes) {
    for (const turn of [0, route.length, route.length * 2, route.length * 3]) {
      const before = sampleProcession(route, turn - 0.01), after = sampleProcession(route, turn + 0.01);
      assert.ok(Math.hypot(after.x - before.x, after.z - before.z) <= 0.021);
    }
  }
  for (const entry of selectMovingSouls(plan)) {
    const initial = soulPoseAt(entry, 0), later = soulPoseAt(entry, 25);
    assert.notDeepEqual(initial, later);
    assert.ok([later.x, later.y, later.z, later.heading].every(Number.isFinite));
  }
});

test('fallback movement is limited but reaches all six processions without duplicating people', () => {
  const plan = createPopulationPlan(input), moving = selectMovingSouls(plan);
  assert.equal(moving.length, 48);
  assert.equal(new Set(moving.map((entry) => entry.id)).size, 48);
  assert.equal(new Set(moving.map((entry) => entry.route.id)).size, 6);
  assert.equal(selectMovingSouls(plan, 0).length, 0);
  assert.equal(selectMovingSouls(plan, 10000).length, 1630);
});

test('population options reject unsupported worlds instead of silently dropping placements', () => {
  assert.throws(() => createPopulationPlan({ total: 5 }), /at least one/);
  assert.throws(() => createPopulationPlan({ ...input, total: -1 }), /integer/);
  assert.throws(() => createPopulationPlan({ routes: [{ id: 'broken', points: [[0, 0, 0], [0, 0, 0]] }], total: 1 }), /zero-length/);
  const small = createPopulationPlan({ ...input, total: 17 });
  assert.equal(small.records.length, 17);
});

test('native population uses two instance batches and the caller controls motion and teardown', () => {
  const parent = new THREE.Group(), crowd = createUnderworldPopulation({ ...input, parent, webgl: true });
  assert.equal(crowd.getInfo().total, 4800);
  assert.equal(crowd.getInfo().animated, 1630);
  const instances = []; crowd.root.traverse((object) => { if (object.isInstancedMesh) instances.push(object); });
  assert.equal(instances.length, 2);
  assert.equal(instances.reduce((sum, object) => sum + object.count, 0), 4800);
  const moving = instances.find((object) => object.name === 'walking-soul-instances');
  const before = moving.instanceMatrix.array.slice();
  crowd.update(12);
  const updated = moving.instanceMatrix.array.slice();
  assert.notDeepEqual(updated, before);
  crowd.update(12);
  assert.deepEqual(moving.instanceMatrix.array, updated, 'Frozen elapsed time must not move the crowd.');
  assert.equal(crowd.getInfo().updates, 1);
  crowd.dispose(); crowd.dispose();
  assert.equal(parent.children.length, 0);
  assert.equal(crowd.getInfo().destroyed, true);
});

test('SVG crowd represents every soul, has a bounded moving cohort and no GPU-only instances', () => {
  const parent = new THREE.Group(), crowd = createUnderworldPopulation({ ...input, parent, webgl: false });
  const info = crowd.getInfo();
  assert.equal(info.represented, 4800); assert.equal(info.animated, 48);
  assert.equal(crowd.motionRoots.length, 48);
  assert.equal(crowd.staticRoot.children.reduce((sum, object) => sum + object.userData.population, 0), 4752);
  let instances = 0, triangles = 0;
  crowd.root.traverse((object) => {
    if (object.isInstancedMesh) instances++;
    if (object.isMesh) triangles += object.geometry.getAttribute('position').count / 3;
  });
  assert.equal(instances, 0); assert.equal(triangles, 4800 * 4);
  const vectorPlan = createVectorPopulationPlan(createPopulationPlan(input));
  const selected = selectMovingSouls(vectorPlan);
  const pilot = selected.filter(record => record.route.id === 'entrance-procession');
  assert.equal(pilot.length, 5);
  for (const record of pilot) {
    const object = crowd.motionRoots.find(object => object.name === 'walking-soul-' + record.id);
    const expected = soulPoseAt(record, 0);
    assert.ok(object.position.distanceTo(new THREE.Vector3(expected.x, expected.y, expected.z)) < 1e-9);
  }
  const walker = crowd.motionRoots[0], initial = walker.position.clone();
  crowd.update(20); assert.ok(walker.position.distanceTo(initial) > 0.1);
  for (const record of pilot) {
    const object = crowd.motionRoots.find(object => object.name === 'walking-soul-' + record.id);
    const expected = soulPoseAt(record, 20);
    assert.ok(object.position.distanceTo(new THREE.Vector3(expected.x, expected.y, expected.z)) < 1e-9);
  }
  const stopped = walker.position.clone(); crowd.update(20); assert.deepEqual(walker.position, stopped);
  crowd.dispose(); assert.equal(parent.children.length, 0);
});
