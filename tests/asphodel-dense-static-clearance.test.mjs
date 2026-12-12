import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls } from '../src/population-plan.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';

const id='asphodel-shades';
const district=CROWD_DISTRICTS.find(d=>d.id===id);
const input={districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function margin(p,route) {
  return Math.min(...route.points.slice(1).map((b,i)=>{
    const a=route.points[i],dx=b[0]-a[0],dz=b[2]-a[2];
    const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(p.x-a[0]-t*dx,p.z-a[2]-t*dz)-route.width/2;
  }));
}
test('Dense Asphodel packing retains .75 clearance, routes, actors and population identity including seed 112',()=>{
  assert.equal(district.staticClearance,.75);
  assert.equal(district.staticClearanceDirections,64);
  for(const seed of [3173,1,42,20261204,20261208,4294967295,112]) {
    const before=createPopulationPlan({...input,seed,districts:input.districts.map(d=>d.id===id?{...d,staticClearance:0}:d)});
    const after=createPopulationPlan({...input,seed});
    const old=before.records.filter(p=>p.zoneId===id),now=after.records.filter(p=>p.zoneId===id);
    const route=after.routes.find(r=>r.id==='asphodel-walk');
    assert.equal(after.total,4800);
    assert.equal(now.length,1650);
    assert.deepEqual(after.distribution,before.distribution);
    assert.deepEqual(after.records.filter(p=>p.zoneId!==id),before.records.filter(p=>p.zoneId!==id));
    const vector=createVectorPopulationPlan(after);
    assert.deepEqual(vector.records.filter(p=>p.zoneId===id),now);
    assert.equal(selectMovingSouls(vector).length,48);
    let previousClose=0;
    for(let i=0;i<now.length;i++) {
      const p=now[i],q=old[i];
      assert.deepEqual({...p,x:q.x,z:q.z},q);
      assert.ok(gap(p,q)<=1.500000001);
      assert.ok(((p.x-district.x)/district.radiusX)**2+((p.z-district.z)/district.radiusZ)**2<=1);
      assert.ok(margin(p,route)>=.7-1e-9);
      assert.ok(district.exclusions.every(e=>gap(p,e)>=e.radius));
      for(let j=0;j<i;j++) {
        assert.ok(gap(p,now[j])>=.75);
        if(gap(q,old[j])<.65) previousClose++;
      }
    }
    if(seed===3173) assert.equal(previousClose,253);
    assert.deepEqual(createPopulationPlan({...input,seed}),after);
  }
});
test('Static clearance angular resolution rejects invalid values without relaxing impossible packing',()=>{
  const tiny={id:'tiny',x:0,y:0,z:0,radiusX:.1,radiusZ:.1,staticClearance:.75};
  for(const directions of [31,129,32.5,NaN]) assert.throws(()=>createPopulationPlan({districts:[{...tiny,staticClearanceDirections:directions}],total:1}),/Static clearance directions/);
  assert.throws(()=>createPopulationPlan({districts:[{...tiny,staticClearanceDirections:64}],total:2}),/No local static clearance/);
});
