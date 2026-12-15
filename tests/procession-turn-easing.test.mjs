import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, preparePopulationRoute, sampleProcession } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';

const input = { routes: PROCESSION_ROUTES, districts: CROWD_DISTRICTS };
const gap = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test('Every authored moving lane comes nearly to rest at both reflections, including the shortened ferry queue', () => {
  const plan = createPopulationPlan(input);
  assert.equal(plan.total,4800);
  for (const route of plan.routes) {
    const eps = 1e-4;
    for (const end of [0,route.length,2*route.length]) {
      for (const lateral of [-route.width*.44,0,route.width*.44]) {
        const p = sampleProcession(route,end,lateral);
        const before = sampleProcession(route,end-eps,lateral);
        const after = sampleProcession(route,end+eps,lateral);
        assert.ok(gap(before,p)/eps < .01, route.id+' incoming endpoint speed');
        assert.ok(gap(after,p)/eps < .01, route.id+' outgoing endpoint speed');
        assert.ok(gap(before,after) < 1e-8, route.id+' reflected position');
      }
    }
  }
});

test('Turn easing preserves exact authored endpoints, centerline at outer turn edges and continuous unit speed', () => {
  for (const definition of PROCESSION_ROUTES) {
    const r = preparePopulationRoute(definition);
    const eps = 1e-5;
    for (const [d,index] of [[0,0],[r.length,r.points.length-1]]) {
      const p = sampleProcession(r,d);
      assert.ok(gap(p,{x:r.points[index][0],y:r.points[index][1],z:r.points[index][2]})<1e-8);
    }
    for (const d of [r.turnStart,r.length-r.turnEnd]) {
      const p=sampleProcession(r,d), a=sampleProcession(r,d-eps), b=sampleProcession(r,d+eps);
      assert.ok(Math.abs(gap(a,p)/eps-1)<.001);
      assert.ok(Math.abs(gap(b,p)/eps-1)<.001);
    }
    for(const lateral of [-r.width*.44,0,r.width*.44]) {
      for (const d of [-1,0,r.turnStart,r.length-r.turnEnd,r.length,2*r.length]) {
        assert.ok(gap(sampleProcession(r,d,lateral),sampleProcession(r,d+2*r.length,lateral))<1e-8);
      }
    }
  }
});

test('All four stationary districts remain outside every procession envelope across three seeds', () => {
  for(const seed of [3173,1,20261208]) {
    const plan=createPopulationPlan({...input,seed});
    for(const p of plan.records.filter(p=>!p.route)) for(const r of plan.routes) {
      const distance=Math.min(...r.points.slice(1).map((b,i)=>{
        const a=r.points[i], dx=b[0]-a[0],dz=b[2]-a[2];
        const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz)));
        return Math.hypot(p.x-a[0]-t*dx,p.z-a[2]-t*dz);
      }));
      assert.ok(distance>=r.width/2+.7-1e-9,p.id+' / '+r.id);
    }
  }
});
