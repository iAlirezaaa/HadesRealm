import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls } from '../src/population-plan.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';

const input = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES };
const ids = ['court-gathering', 'arrival-shore'];
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const seeds = [3173,1,42,20261204,20261208,4294967295,112];
function routeMargin(point, route) {
  return Math.min(...route.points.slice(1).map((b,i) => {
    const a=route.points[i], dx=b[0]-a[0], dz=b[2]-a[2];
    const t=Math.max(0,Math.min(1,((point.x-a[0])*dx+(point.z-a[2])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(point.x-a[0]-t*dx,point.z-a[2]-t*dz)-route.width/2;
  }));
}
for (const id of ids) test(id+' retains clearance, identity and authored route exclusions', () => {
  const district=CROWD_DISTRICTS.find(d=>d.id===id);
  assert.equal(district.staticClearance,.75);
  for(const seed of seeds) {
    const options={...input,seed};
    const before=createPopulationPlan({...options,districts:input.districts.map(d=>d.id===id?{...d,staticClearance:0}:d)});
    const after=createPopulationPlan(options),vector=createVectorPopulationPlan(after);
    const old=before.records.filter(p=>p.zoneId===id),now=after.records.filter(p=>p.zoneId===id);
    assert.equal(now.length,district.count);
    assert.equal(after.total,4800);
    assert.equal(selectMovingSouls(vector).length,48);
    assert.deepEqual(after.distribution,before.distribution);
    assert.deepEqual(after.records.filter(p=>p.zoneId!==id),before.records.filter(p=>p.zoneId!==id));
    assert.deepEqual(vector.records.filter(p=>p.zoneId===id),now);
    let beforeClose=0;
    for(let i=0;i<now.length;i++) {
      const q=now[i],p=old[i];
      assert.deepEqual({...q,x:p.x,z:p.z},p);
      assert.ok(gap(q,p)<=1.500000001);
      assert.ok(((q.x-district.x)/district.radiusX)**2+((q.z-district.z)/district.radiusZ)**2<=1);
      for(const route of after.routes.filter(r=>district.excludeRoutes.includes(r.id))) assert.ok(routeMargin(q,route)>=district.routeClearance-1e-9);
      for(let j=0;j<i;j++) {
        assert.ok(gap(q,now[j])>=.75);
        if(gap(p,old[j])<.65) beforeClose++;
      }
    }
    if(seed===3173) assert.ok(beforeClose>0);
    assert.deepEqual(createPopulationPlan(options),after);
  }
});
