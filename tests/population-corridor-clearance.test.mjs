import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, sampleProcession } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';

const pairs = [['asphodel-shades', 'asphodel-walk'], ['court-gathering', 'court-procession']];
const distance = (p, route) => Math.min(...route.points.slice(1).map((b, i) => {
  const a = route.points[i], dx = b[0]-a[0], dz = b[2]-a[2];
  const t = Math.max(0, Math.min(1, ((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(p.x-a[0]-dx*t,p.z-a[2]-dz*t);
}));

for (const seed of [3173, 1, 20261208]) {
  test('Asphodel and court keep walking lanes clear; stable identity, seed '+seed, () => {
    // Isolate corridor relocation from the subsequent opt-in stationary spacing.
    // The final world is checked separately below, so neither contract masks the other.
    const fullInput = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES, seed };
    const input = {...fullInput, districts: fullInput.districts.map(d =>
      pairs.some(([id]) => id === d.id) ? {...d, staticClearance: 0} : d)};
    const before = createPopulationPlan({...input, districts: input.districts.map(d => {
      if (!pairs.some(([id]) => id === d.id)) return d;
      const {excludeRoutes, routeClearance, ...rest} = d;
      return rest;
    })});
    const after = createPopulationPlan(input);
    const changed = new Set();
    for (const [districtId, routeId] of pairs) {
      const d = input.districts.find(x => x.id === districtId);
      const route = after.routes.find(x => x.id === routeId);
      const blocked = p => distance(p, route) < route.width/2+.7;
      const conflicts = before.records.filter(p => p.zoneId === districtId && blocked(p));
      assert.ok(conflicts.length > 0);
      const local = after.records.filter(p => p.zoneId === districtId);
      assert.equal(local.length, d.count);
      assert.ok(local.every(p => !blocked(p)));
      for (const old of conflicts) {
        changed.add(old.id);
        const p = local.find(q => q.id === old.id);
        assert.deepEqual({...p, x:old.x, z:old.z}, old);
        assert.ok(((p.x-d.x)/d.radiusX)**2+((p.z-d.z)/d.radiusZ)**2 <= 1);
        assert.ok((d.exclusions || []).every(e => Math.hypot(p.x-e.x,p.z-e.z) >= e.radius));
        assert.ok(local.every(q => q.id === p.id || Math.hypot(p.x-q.x,p.z-q.z) >= .75));
      }
      for (let i=0;i<=600;i++) for (const lane of [-route.width/2,0,route.width/2]) {
        const p = sampleProcession(route, 2*route.length*i/600, lane);
        assert.ok(local.every(q => Math.hypot(p.x-q.x,p.z-q.z) >= .7-1e-9));
      }
    }
    assert.equal(after.total, 4800);
    assert.deepEqual(after.distribution,before.distribution);
    assert.deepEqual(after.records.map(p=>p.id),before.records.map(p=>p.id));
    assert.deepEqual(after.records.filter(p=>!changed.has(p.id)),before.records.filter(p=>!changed.has(p.id)));
    assert.deepEqual(createPopulationPlan(input),after);

    const final = createPopulationPlan(fullInput);
    assert.equal(final.total, after.total);
    assert.deepEqual(final.distribution, after.distribution);
    assert.deepEqual(final.routes, after.routes);
    assert.equal(final.records.length, after.records.length);
    const repaired = new Set(pairs.map(([id]) => id).filter(id =>
      fullInput.districts.find(d => d.id === id).staticClearance > 0));
    for (let i=0; i<final.records.length; i++) {
      const p=final.records[i], old=after.records[i];
      if (!repaired.has(p.zoneId)) assert.deepEqual(p,old);
      else {
        assert.deepEqual({...p,x:old.x,z:old.z},old);
        assert.ok(Math.hypot(p.x-old.x,p.z-old.z)<=1.5+1e-9);
      }
    }
    for (const [districtId,routeId] of pairs) {
      const d=fullInput.districts.find(x=>x.id===districtId);
      const route=final.routes.find(x=>x.id===routeId);
      const local=final.records.filter(p=>p.zoneId===districtId);
      assert.equal(local.length,d.count);
      for (const p of local) {
        assert.ok(distance(p,route)>=route.width/2+.7-1e-9);
        assert.ok(((p.x-d.x)/d.radiusX)**2+((p.z-d.z)/d.radiusZ)**2<=1);
        assert.ok((d.exclusions||[]).every(e=>Math.hypot(p.x-e.x,p.z-e.z)>=e.radius));
        if (d.staticClearance>0) assert.ok(local.every(q=>q.id===p.id||Math.hypot(p.x-q.x,p.z-q.z)>=d.staticClearance-1e-9));
      }
      for (let i=0;i<=600;i++) for (const lane of [-route.width/2,0,route.width/2]) {
        const p=sampleProcession(route,2*route.length*i/600,lane);
        assert.ok(local.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=.7-1e-9));
      }
    }
    assert.deepEqual(createPopulationPlan(fullInput),final);
  });
}
