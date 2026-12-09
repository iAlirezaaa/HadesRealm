import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePopulationRoute, sampleProcession, createPopulationPlan, soulPoseAt } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS, RIVER, riverCenterZ } from '../src/world-layout.js';

test('Every authored procession lane is continuous at internal joints in both directions', () => {
  let joints = 0;
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    for (const distance of route.cumulative.slice(1, -1)) {
      joints++;
      for (const d of [distance, 2 * route.length - distance]) {
        for (const lateral of [-route.width * .44, 0, route.width * .44]) {
          const a = sampleProcession(route, d - 1e-7, lateral);
          const b = sampleProcession(route, d + 1e-7, lateral);
          assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < 1e-5, definition.id + ' lateral lane jumps at a joint');
        }
      }
    }
  }
  // The five-point Sacred Way adds one internal joint; keep the full count strict.
  assert.equal(joints, 11);
});

test('Shared lane sections preserve route endpoints, centreline and bounded lateral envelope', () => {
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    for (const [i, distance] of route.cumulative.entries()) {
      const p = sampleProcession(route, distance);
      assert.ok(Math.hypot(p.x - definition.points[i][0], p.y - definition.points[i][1], p.z - definition.points[i][2]) < 1e-8);
    }
    for (let i = 0; i <= 200; i++) {
      const d = 2 * route.length * i / 200, lateral = route.width * .44;
      const p = sampleProcession(route, d), a = sampleProcession(route, d, lateral), b = sampleProcession(route, d, -lateral);
      assert.ok(Math.hypot(a.x - p.x, a.z - p.z) <= lateral + 1e-8);
      assert.ok(Math.hypot(b.x - p.x, b.z - p.z) <= lateral + 1e-8);
      assert.ok(Math.hypot(a.x + b.x - 2*p.x, a.z + b.z - 2*p.z) < 1e-8);
      assert.ok(a.y === p.y && b.y === p.y);
    }
    for (const d of [0, route.length, 2 * route.length]) {
      const a = sampleProcession(route, d - 1e-7, route.width * .44);
      const b = sampleProcession(route, d + 1e-7, route.width * .44);
      assert.ok(Math.hypot(b.x-a.x,b.z-a.z) < 1e-5);
    }
  }
});

test('The authored crowd remains repeatable, on its original river banks and unchanged in count', () => {
  const input = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES };
  const a = createPopulationPlan(input), b = createPopulationPlan(input);
  assert.equal(a.total, 4800);
  assert.equal(a.records.filter(r => r.route).length, 1630);
  assert.deepEqual(a, b);
  for (const record of a.records.filter(r => r.route)) {
    for (const time of [0, 20, 45, 90, 115, 145, 86400]) {
      const p = soulPoseAt(record, time);
      assert.ok([p.x, p.y, p.z, p.heading].every(Number.isFinite));
      assert.ok(Math.abs(p.z - riverCenterZ(p.x)) > RIVER.halfWidth, record.id + ' crosses river bank');
    }
  }
});
