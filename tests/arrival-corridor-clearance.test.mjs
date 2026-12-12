import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, sampleProcession } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';

const input = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES };
const baselineInput = { ...input, districts: input.districts.map(d => {
  // Isolate the arrival rule; other districts keep their independent corridors.
  if (d.id !== 'arrival-shore') return d;
  const { excludeRoutes, routeClearance, ...rest } = d;
  return rest;
}) };
const district = 'arrival-shore';
const minDistance = (point, route) => Math.min(...route.points.slice(1).map((b, i) => {
  const a = route.points[i], dx = b[0] - a[0], dz = b[2] - a[2];
  const t = Math.max(0, Math.min(1, ((point.x-a[0])*dx+(point.z-a[2])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(point.x-a[0]-t*dx, point.z-a[2]-t*dz);
}));

test('Acheron arrival district clears the entire waiting-shore walking corridor without losing people', () => {
  const before = createPopulationPlan(baselineInput), after = createPopulationPlan(input);
  const route = after.routes.find(r => r.id === 'waiting-shore');
  const isBlocked = p => minDistance(p, route) < route.width/2 + .7;
  const conflicting = before.records.filter(p => p.zoneId === district && isBlocked(p));
  assert.ok(conflicting.length > 0, 'negative control: actual old district overlaps the route');
  const stationary = after.records.filter(p => p.zoneId === district);
  assert.equal(stationary.length, 330);
  assert.ok(stationary.every(p => !isBlocked(p)));
  assert.equal(after.total, 4800);
  assert.deepEqual(after.distribution, before.distribution);
  assert.deepEqual(after.records.map(p => p.id), before.records.map(p => p.id));
  const changed = new Set(conflicting.map(p => p.id));
  assert.deepEqual(after.records.filter(p => !changed.has(p.id)), before.records.filter(p => !changed.has(p.id)));
  for (const p of stationary.filter(p => changed.has(p.id))) {
    const old = before.records.find(q => q.id === p.id);
    assert.deepEqual({...p, x: old.x, z: old.z}, old, 'identity and height retained');
    assert.ok(((p.x+175)/28)**2+((p.z-115)/17)**2 <= 1);
    assert.ok(stationary.every(q => q.id === p.id || Math.hypot(p.x-q.x,p.z-q.z) >= .75));
  }
  // Independently sample the moving lane envelope, including reflected motion.
  for (let i=0;i<=600;i++) for (const lane of [-route.width/2, 0, route.width/2]) {
    const p=sampleProcession(route, 2*route.length*i/600, lane);
    assert.ok(stationary.every(q => Math.hypot(p.x-q.x,p.z-q.z) >= .7-1e-9));
  }
  assert.deepEqual(createPopulationPlan(input), after);
});

test('Population route exclusions reject an unknown route or negative clearance', () => {
  const route = { id:'walk', points:[[0,0,0],[10,0,0]] };
  const d = { id:'district', x:20,y:0,z:20,radiusX:2,radiusZ:2,excludeRoutes:['missing'] };
  assert.throws(()=>createPopulationPlan({districts:[d],routes:[route],total:2}),/Unknown population exclusion route/);
  assert.throws(()=>createPopulationPlan({districts:[{...d,excludeRoutes:['walk'],routeClearance:-1}],routes:[route],total:2}),/must not be negative/);
});
