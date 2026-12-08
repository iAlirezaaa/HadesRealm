import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePopulationRoute, soulPoseAt, createPopulationPlan } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';
import { auditReflectedMeetings } from '../scripts/procession-clearance-audit.mjs';

function fixture(speed = 1, lateral = 0) {
  const route = preparePopulationRoute({ id: 'straight', points: [[0,0,0],[10,0,0]], width: 4, speed });
  const records = [2, 6].map((distance, i) => ({ id: String(i), route, distance, speed, lateral: i*lateral, phase: 0 }));
  return { routes: [route], records };
}

test('Analytic reflection audit finds exact head-on overlap and replays its witness', () => {
  const plan = fixture(), row = auditReflectedMeetings(plan)[0];
  assert.equal(row.testedPairs, 1);
  assert.equal(row.closePairs, 1);
  assert.equal(row.minimum.seconds, 6);
  assert.ok(row.minimum.distance < 1e-9);
  const [a,b] = plan.records.map(p => soulPoseAt(p, row.minimum.seconds));
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z) < 1e-9);
});

test('Separated lanes, zero speed and unsynchronized input are distinguished', () => {
  assert.equal(auditReflectedMeetings(fixture(1, 1))[0].closePairs, 0);
  assert.equal(auditReflectedMeetings(fixture(0))[0].testedPairs, 0);
  const plan = fixture();
  plan.records[0].speed = 2;
  assert.throws(() => auditReflectedMeetings(plan), /synchronized/);
  assert.throws(() => auditReflectedMeetings(fixture(), 0), /clearance/);
  const same = fixture();
  same.records[1].distance = same.records[0].distance;
  assert.equal(auditReflectedMeetings(same)[0].coincidentPhasePairs, 1);
});

test('The audit covers both alternating meeting locations on bends', () => {
  const route = preparePopulationRoute({ id: 'bend', points: [[0,0,0],[10,0,0],[10,0,10]], width: 4, speed: 1 });
  const records = [2, 18].map((distance,i) => ({ id: String(i), route, distance, speed: 1, lateral: i, phase: 0 }));
  const result = auditReflectedMeetings({routes:[route], records})[0];
  const distances = [10,30].map(t => {
    const [a,b] = records.map(p => soulPoseAt(p,t));
    return Math.hypot(a.x-b.x,a.z-b.z);
  });
  assert.ok(Math.abs(result.minimum.distance-Math.min(...distances)) < 1e-9);
});

test('All six production processions produce finite deterministic replayable evidence', () => {
  for (const seed of [3173,1,20261208]) {
    // Preserve the original six-route reflection regression on its explicit baseline.
    const plan = createPopulationPlan({routes:PROCESSION_ROUTES.map(({circulation,...r})=>r),districts:CROWD_DISTRICTS,seed});
    const rows = auditReflectedMeetings(plan);
    assert.equal(rows.length,6);
    assert.equal(plan.total,4800);
    for (const row of rows) {
      assert.equal(row.testedPairs+row.coincidentPhasePairs,row.members*(row.members-1)/2);
      assert.ok(row.closePairs <= row.testedPairs);
      const w = row.minimum;
      assert.ok(w && Number.isFinite(w.distance) && w.seconds >= 0);
      const [a,b] = [w.a,w.b].map(id => soulPoseAt(plan.records.find(p=>p.id===id),w.seconds));
      assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-w.distance) < 1e-9);
    }
    assert.deepEqual(rows,auditReflectedMeetings(plan));
  }
});
