import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';
import { createPopulationPlan } from '../src/population-plan.js';

const source = readFileSync(new URL('../src/shades-landscape.js', import.meta.url), 'utf8');
const district = CROWD_DISTRICTS.find(d => d.id === 'asphodel-shades');
const seeds = [3173, 1, 42, 20261204, 4294967295];
const guide = source.match(/guide\.position\.set\((-?\d+),\s*[\d.]+,\s*(-?\d+)\)/);
const listeners = source.match(/for \(const \[i, x, z, facing\] of (\[\[.*?\]\])\)/);
const silent = source.match(/for \(const \[x, z\] of (\[\[.*?\]\])\) shade\(meadow, 'Meadow-silent-shade'/);
const actorPositions = () => {
  assert.ok(guide && listeners && silent, 'authored Hermes and six shades must be found');
  const listeningPositions = [...listeners[1].matchAll(/\[(\d+),\s*(-?\d+),\s*(-?\d+),[^\]]+\]/g)].map(m => [Number(m[2]),Number(m[3])]);
  return [[Number(guide[1]),Number(guide[2])], ...listeningPositions, ...JSON.parse(silent[1])];
};
const clearance = (r, exclusions) => Math.min(...exclusions.map(a => Math.hypot(r.x-a.x,r.z-a.z)-a.radius));
const options = seed => ({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});

test('Asphodel stationary-crowd exclusion centers match the seven authored actors', () => {
  assert.equal(actorPositions().length,7);
  assert.deepEqual(district.exclusions.map(a=>[a.x,a.z]),actorPositions());
  assert.ok(district.exclusions[0].radius >= 2.2);
  assert.ok(district.exclusions.slice(1).every(a=>a.radius>=1.05));
});
test('1650 stationary Asphodel shades respect authored actor clearance across five seeds', () => {
  for (const seed of seeds) {
    const plan = createPopulationPlan(options(seed));
    const crowd = plan.records.filter(r=>r.zoneId===district.id);
    assert.equal(plan.total,4800);
    assert.equal(crowd.length,1650);
    assert.ok(crowd.every(r=>clearance(r,district.exclusions)>=0),'actor overlap at seed '+seed);
    assert.deepEqual(plan.records,createPopulationPlan(options(seed)).records);
  }
});
test('Only colliding stationary placements move; unrelated seeded records stay identical', () => {
  for (const seed of seeds) {
    // Isolate authored actors from the subsequent route-relocation pass.
    // Otherwise removing an actor changes the free destinations of route conflicts.
    const actorOnly = {...options(seed),districts:CROWD_DISTRICTS.map(d=>{
      if (d.id!==district.id) return d;
      const {excludeRoutes,routeClearance,...rest}=d;
      return rest;
    })};
    const current = createPopulationPlan(actorOnly);
    const unreserved = createPopulationPlan({...actorOnly,districts:actorOnly.districts.map(d=>d.id===district.id?{...d,exclusions:[]}:d)});
    let collisions=0;
    for (let i=0;i<current.records.length;i++) {
      const before=unreserved.records[i], after=current.records[i];
      if (before.zoneId!==district.id || clearance(before,district.exclusions)>=0) assert.deepEqual(after,before);
      else {
        collisions++;
        assert.notDeepEqual([before.x,before.z],[after.x,after.z]);
        assert.deepEqual({...after,x:before.x,z:before.z},before);
      }
    }
    assert.ok(collisions>0,'negative control must contain actual overlap at seed '+seed);
  }
});

test('Composed Asphodel actor and corridor rules preserve all unrelated records across five seeds', () => {
  for (const seed of seeds) {
    const actorOnly = createPopulationPlan({...options(seed),districts:CROWD_DISTRICTS.map(d=>{
      if (d.id!==district.id) return d;
      const {excludeRoutes,routeClearance,...rest}=d;
      return rest;
    })});
    const combined = createPopulationPlan(options(seed));
    const route = combined.routes.find(r=>r.id==='asphodel-walk');
    const blocked = p => route.points.slice(1).some((b,i)=>{
      const a=route.points[i], dx=b[0]-a[0], dz=b[2]-a[2];
      const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz)));
      return Math.hypot(p.x-a[0]-t*dx,p.z-a[2]-t*dz)<route.width/2+.7;
    });
    const local=combined.records.filter(p=>p.zoneId===district.id);
    assert.equal(combined.total,4800);
    assert.deepEqual(combined.distribution,actorOnly.distribution);
    assert.ok(local.every(p=>!blocked(p) && clearance(p,district.exclusions)>=0));
    let moved=0;
    for (let i=0;i<combined.records.length;i++) {
      const before=actorOnly.records[i], after=combined.records[i];
      if (before.zoneId!==district.id || !blocked(before)) assert.deepEqual(after,before);
      else {
        moved++;
        assert.notDeepEqual([before.x,before.z],[after.x,after.z]);
        assert.deepEqual({...after,x:before.x,z:before.z},before);
        assert.ok(local.every(q=>q.id===after.id || Math.hypot(q.x-after.x,q.z-after.z)>=.75));
      }
    }
    assert.ok(moved>0);
  }
});
