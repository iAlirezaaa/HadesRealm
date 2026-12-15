import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls } from '../src/population-plan.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';

const input = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES };
const id = 'asphodel-north';
const district = CROWD_DISTRICTS.find(d => d.id === id);
const gap = (a, b) => Math.hypot(a.x-b.x, a.z-b.z);
const pairsBelow = (people, threshold) => {
  let count=0;
  for(let i=0;i<people.length;i++) for(let j=i+1;j<people.length;j++) if(gap(people[i],people[j])<threshold) count++;
  return count;
};
test('North Asphodel local repair preserves identities and static clearance', () => {
  for(const seed of [3173,1,42,20261204,20261208,4294967295]) {
    const options={...input,seed};
    const before=createPopulationPlan({...options,districts:input.districts.map(d=>d.id===id?{...d,staticClearance:0}:d)});
    const after=createPopulationPlan(options);
    const old=before.records.filter(p=>p.zoneId===id),now=after.records.filter(p=>p.zoneId===id);
    assert.equal(now.length,540);
    assert.equal(after.total,4800);
    assert.deepEqual(after.distribution,before.distribution);
    assert.ok(pairsBelow(old,.65)>0);
    assert.equal(pairsBelow(now,.75),0);
    assert.deepEqual(after.records.filter(p=>p.zoneId!==id),before.records.filter(p=>p.zoneId!==id));
    const vector=createVectorPopulationPlan(after);
    assert.deepEqual(vector.records.filter(p=>p.zoneId===id),now);
    assert.equal(selectMovingSouls(vector).length,48);
    for(let i=0;i<now.length;i++) {
      const p=now[i],q=old[i];
      assert.deepEqual({...p,x:q.x,z:q.z},q);
      assert.ok(gap(p,q)<=1.500000001);
      assert.ok(((p.x-district.x)/district.radiusX)**2+((p.z-district.z)/district.radiusZ)**2<=1);
    }
    assert.deepEqual(createPopulationPlan(options),after);
  }
});
test('Static clearance rejects invalid values and impossible packing',()=>{
  const tiny={id:'tiny',x:0,y:0,z:0,radiusX:.1,radiusZ:.1,staticClearance:.75};
  assert.throws(()=>createPopulationPlan({districts:[tiny],total:2}),/No local static clearance/);
  assert.throws(()=>createPopulationPlan({districts:[{...tiny,staticClearance:-1}],total:1}),/must not be negative/);
  assert.throws(()=>createPopulationPlan({districts:[{...tiny,staticClearance:NaN}],total:1}),/must be finite/);
});
