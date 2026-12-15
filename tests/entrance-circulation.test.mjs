import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, circulationPeriod, sampleCirculation, soulPoseAt } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS, RIVER, riverCenterZ } from '../src/world-layout.js';
import { WORLD_LANDFORMS } from '../src/world-geography.js';
import { auditReflectedMeetings, auditCirculation } from '../scripts/procession-clearance-audit.mjs';

const input = {routes: PROCESSION_ROUTES, districts: CROWD_DISTRICTS};
const legacy = {...input, routes: PROCESSION_ROUTES.map(r=>{ if(r.id!=='entrance-procession') return r; const {circulation,...rest}=r; return rest; })};
const inside = (p, poly) => {
  let hit = false;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [x,z]=poly[i], [u,v]=poly[j];
    if ((z>p.z)!==(v>p.z) && p.x<(u-x)*(p.z-z)/(v-z)+x) hit=!hit;
  }
  return hit;
};
const gap = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angleGap = (a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

test('Entrance pilot circulates 160 actual records without sampled head-on proximity across three seeds',()=>{
  for(const seed of [3173,1,20261208]) {
    const plan=createPopulationPlan({...input,seed}), before=createPopulationPlan({...legacy,seed});
    assert.equal(plan.total,4800);
    assert.deepEqual(plan.distribution,before.distribution);
    assert.deepEqual(plan.records.map(p=>p.id),before.records.map(p=>p.id));
    const route=plan.routes.find(r=>r.id==='entrance-procession');
    const members=plan.records.filter(p=>p.route===route);
    assert.equal(members.length,160);
    assert.deepEqual(plan.records.filter(p=>p.route!==route),before.records.filter(p=>p.zoneId!==route.id));
    for(const p of members) {
      const q=before.records.find(q=>q.id===p.id);
      for(const field of ['height','width','phase','tone','silhouette','speed']) assert.equal(p[field],q[field]);
      assert.deepEqual(soulPoseAt(p,86400),soulPoseAt(p,86400));
    }
    const rows=auditCirculation(plan).filter(row=>row.routeId===route.id), old=auditReflectedMeetings(before).find(r=>r.routeId===route.id);
    assert.equal(rows.length,1); assert.deepEqual(auditReflectedMeetings(plan).map(row=>row.routeId),[]);
    assert.equal(rows[0].testedPairs,12720);
    assert.equal(rows[0].closePairs,0);
    assert.ok(rows[0].minimum.distance>.9);
    assert.ok(old.closePairs>0);
  }
});

test('Circulating poses keep the original corridor, southern country support and continuous seam',()=>{
  const route=createPopulationPlan(input).routes.find(r=>r.id==='entrance-procession');
  const land=WORLD_LANDFORMS.find(l=>l.id==='unified-southern-country');
  const period=circulationPeriod(route);
  // LIVE-01-MOVING-LAND-SUPPORT: the unanimated root is now .125 above
  // the southern reference plane so the gait clears the actual road deck.
  // Keep this independent of the authored points; a drift in either is a regression.
  const rootOffset=.125;
  assert.equal(route.bobAmplitude,.015);
  for(const center of [-2.4,0,2.4]) {
    let previous=sampleCirculation(route,0,center);
    for(let i=0;i<=2000;i++) {
      const d=period*i/2000,p=sampleCirculation(route,d,center);
      assert.ok(Object.values(p).every(Number.isFinite));
      assert.ok(inside(p,land.outline) && land.holes.every(h=>!inside(p,h)));
      assert.ok(Math.abs(p.y-land.top-rootOffset)<1e-8);
      for(const phase of [-Math.PI/2,Math.PI/2]){
        const gait=soulPoseAt({route,distance:d,lateral:center,speed:route.speed,phase},0);
        assert.ok(Math.abs(gait.y-p.y-Math.sin(phase)*.015)<1e-8);
      }
      assert.ok(Math.abs(p.z-riverCenterZ(p.x))>RIVER.halfWidth);
      const nearest=Math.min(...route.points.slice(1).map((b,j)=>{
        const a=route.points[j],dx=b[0]-a[0],dz=b[2]-a[2];
        const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz)));
        return Math.hypot(p.x-a[0]-t*dx,p.z-a[2]-t*dz);
      }));
      assert.ok(nearest<route.width*.44+1e-8);
      assert.ok(gap(previous,p)<.09);
      assert.ok(angleGap(previous.heading,p.heading)<.15);
      previous=p;
    }
    const a=sampleCirculation(route,-1e-6,center), b=sampleCirculation(route,1e-6,center);
    assert.ok(gap(a,b)<1e-5 && angleGap(a.heading,b.heading)<1e-5);
    assert.ok(gap(sampleCirculation(route,4,center),sampleCirculation(route,4+period,center))<1e-8);
  }
});
