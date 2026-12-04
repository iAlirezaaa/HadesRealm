import test from 'node:test';
import assert from 'node:assert/strict';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';
import { MYTH_LAYOUTS } from '../src/myth-episodes.js';
import { createPopulationPlan } from '../src/population-plan.js';

const district = CROWD_DISTRICTS.find(d => d.id === 'asphodel-north');
const stage = MYTH_LAYOUTS.orpheus;
const bodyClearance = .4;
const [x,,z] = stage.position;
const [w,d] = stage.footprint;
const clearance = r => Math.hypot(
  Math.max(0, Math.abs(r.x-x)-w/2),
  Math.max(0, Math.abs(r.z-z)-d/2),
) - bodyClearance;

test('Northern Asphodel district envelope stays east of the Orpheus stage', () => {
  assert.ok(district.x - district.radiusX > x + w/2 + bodyClearance);
  assert.equal(district.count, 540);
  assert.equal(district.radiusZ, 17);
  assert.equal(district.y, 3.55);
});

test('Northern shades keep their population and clear the authored stage across seeds', () => {
  for (const seed of [3173, 1, 42, 20261204, 4294967295]) {
    const options = {districts:CROWD_DISTRICTS, routes:PROCESSION_ROUTES, seed};
    const plan = createPopulationPlan(options);
    const crowd = plan.records.filter(r => r.zoneId === district.id);
    assert.equal(plan.total, 4800);
    assert.equal(crowd.length, 540);
    assert.ok(crowd.every(r => clearance(r) > 0), 'stage collision at seed '+seed);
    assert.deepEqual(plan.records, createPopulationPlan(options).records);
  }
});
