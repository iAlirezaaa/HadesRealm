import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createUnderworldPopulation } from '../src/underworld-population.js';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls, soulPoseAt } from '../src/population-plan.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';
import { WORLD_LANDFORMS } from '../src/world-geography.js';
import { ambientSeconds } from '../src/living-clock.js';

const input = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES };
const plan = createPopulationPlan(input);
const south = WORLD_LANDFORMS.find(l => l.id === 'unified-southern-country').top;
const north = WORLD_LANDFORMS.find(l => l.id === 'unified-mainland').top;
const times = [-1,0,1].flatMap(day => [0,20,45,90,112,145,411.2].map(sec =>
  ambientSeconds(Date.UTC(2026,11,3) + day * 86400000 + sec * 1000)));

// Contact with the authored country reference plane, not proof of contact
// with every relief, road or prop in the complete world.
function check(record, time, low, high, top, oldHem) {
  const pose = soulPoseAt(record, time), scale = record.height / 1.7;
  const ground = pose.y < 2 ? south : north;
  assert.ok(low <= ground - .004 && low >= ground - .13, record.id + ' hem/reference contact: ' + (low-ground));
  assert.ok(Math.abs(high - (pose.y + top * scale)) < 3e-5, record.id + ' original head height');
  assert.ok(pose.y + oldHem * scale - ground > .15, record.id + ' old hem negative control');
}
function bounds(geometry) {
  geometry.computeBoundingBox();
  return geometry.boundingBox;
}
test('WebGL actual crowd hems meet the reference terrain, with unchanged head height and budget', () => {
  const parent = new THREE.Group(), crowd = createUnderworldPopulation({ ...input, parent, webgl:true });
  try {
    const fixed = crowd.staticRoot.children[0], moving = crowd.root.getObjectByName('walking-soul-instances');
    const fixedRecords = plan.records.filter(r => !r.route), movingRecords = plan.records.filter(r => r.route);
    const matrix = new THREE.Matrix4(), low = new THREE.Vector3(), high = new THREE.Vector3();
    function measure(mesh, records, time) {
      const box = bounds(mesh.geometry);
      assert.equal(mesh.count, records.length);
      assert.ok(Math.abs(box.min.y + .18) < 1e-6);
      assert.ok(Math.abs(box.max.y - 1.692) < 1e-6);
      records.forEach((record, index) => {
        mesh.getMatrixAt(index,matrix);
        low.set(0,box.min.y,0).applyMatrix4(matrix);
        high.set(0,box.max.y,0).applyMatrix4(matrix);
        check(record,time,low.y,high.y,1.692,.14);
      });
    }
    assert.equal(crowd.getInfo().total,4800);
    assert.equal(crowd.getInfo().animated,1630);
    assert.equal(crowd.getInfo().triangles,4800*18);
    measure(fixed,fixedRecords,0);
    measure(moving,movingRecords,0);
    for (const time of times) { crowd.update(time); measure(moving,movingRecords,time); }
  } finally { crowd.dispose(); }
});
test('SVG actual baked and moving crowd hems meet the reference terrain without extra faces', () => {
  const parent = new THREE.Group(), crowd = createUnderworldPopulation({ ...input, parent, webgl:false });
  try {
    // SVG intentionally assigns the entrance cohort to dedicated tracks.
    // Build the reference buckets from the same authored renderer plan, not
    // the native WebGL ordering. Check actual mesh coordinates below.
    const vectorPlan = createVectorPopulationPlan(plan);
    const moving = selectMovingSouls(vectorPlan), movingIDs = new Set(moving.map(r => r.id));
    const buckets = new Map();
    for (const record of vectorPlan.records.filter(r => !movingIDs.has(r.id))) {
      const key = Math.floor(record.x / 28) + ':' + Math.floor(record.z / 28);
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key).push(record);
    }
    assert.equal(crowd.staticRoot.children.length,buckets.size);
    let checked=0;
    for (const [key,records] of buckets) {
      const mesh = crowd.staticRoot.getObjectByName('soul-cohort-'+key);
      assert.ok(mesh);
      const p = mesh.geometry.getAttribute('position');
      assert.equal(p.count,records.length*12);
      records.forEach((record,index) => {
        let low=Infinity,high=-Infinity;
        for (let i=index*12;i<(index+1)*12;i++) { low=Math.min(low,p.getY(i)); high=Math.max(high,p.getY(i)); }
        check(record,0,low,high,1.7,.12);
        // Both head-tip vertices have local X=Z=0, so they identify the
        // actual baked actor anchor even when the bucket order changes.
        const pose=soulPoseAt(record,0);
        for (const tip of [6,9]) {
          const vertex=index*12+tip;
          assert.ok(Math.hypot(p.getX(vertex)-pose.x,p.getZ(vertex)-pose.z)<3e-5,record.id+' baked anchor');
        }
        checked++;
      });
    }
    assert.equal(checked,4752);
    assert.equal(crowd.motionRoots.length,48);
    assert.equal(crowd.getInfo().triangles,4800*4);
    for (const time of [0,...times]) {
      crowd.update(time);
      moving.forEach((record,index) => {
        const mesh=crowd.motionRoots[index], box=bounds(mesh.geometry);
        assert.equal(mesh.name,'walking-soul-'+record.id);
        assert.ok(Math.abs(box.min.y+.18)<1e-6);
        assert.ok(Math.abs(box.max.y-1.7)<1e-6);
        check(record,time,mesh.position.y+box.min.y*mesh.scale.y,mesh.position.y+box.max.y*mesh.scale.y,1.7,.12);
        const pose=soulPoseAt(record,time);
        assert.ok(Math.hypot(mesh.position.x-pose.x,mesh.position.z-pose.z)<3e-5,record.id+' moving anchor');
      });
    }
  } finally { crowd.dispose(); }
});
