import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, soulPoseAt } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';

const input = { routes: PROCESSION_ROUTES, districts: CROWD_DISTRICTS };

test('Processions retain phase separation between successive members of each lane', () => {
  for (const seed of [3173, 1, 20261208]) {
    const plan = createPopulationPlan({ ...input, seed });
    assert.equal(plan.total, 4800);
    for (const route of plan.routes) {
      const members = plan.records.filter(p => p.route === route);
      const lanes = Math.max(1, Math.floor(route.width / 1.15));
      for (const p of members) assert.equal(p.speed, route.speed, p.id);
      for (let i = lanes; i < members.length; i++) {
        const a = members[i-lanes], b = members[i];
        const initial = b.distance - a.distance;
        for (const t of [0, 10, 60, 3600, 86400]) {
          const gap = (b.distance + t*b.speed) - (a.distance + t*a.speed);
          assert.ok(Math.abs(gap-initial) < 1e-8, route.id + ' phase gap drift');
        }
      }
    }
  }
});

test('Synchronized processions are deterministic after a time jump and retain supported paths', () => {
  const a = createPopulationPlan(input), b = createPopulationPlan(input);
  for (let i = 0; i < a.records.length; i++) {
    const p = a.records[i], q = b.records[i];
    assert.equal(p.id, q.id);
    if (!p.route) continue;
    const earlier = soulPoseAt(p, 15);
    const late = soulPoseAt(p, 86400);
    assert.deepEqual(late, soulPoseAt(q, 86400));
    assert.deepEqual(earlier, soulPoseAt(p, 15));
    assert.ok(Object.values(late).every(Number.isFinite));
  }
});
