import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls, soulPoseAt, circulationPeriod, sampleCirculation } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS, RIVER, riverCenterZ } from '../src/world-layout.js';
import { WORLD_LANDFORMS } from '../src/world-geography.js';
import { auditSvgFrozenMeetings, auditCirculation, auditReflectedMeetings } from '../scripts/procession-clearance-audit.mjs';
const key='asphodel-walk', input={routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS};
const legacy={...input,routes:input.routes.map(r=>{if(r.id!==key)return r;const {circulation,...rest}=r;return rest;})};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inside=(p,poly)=>{
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [x,z]=poly[i],[u,v]=poly[j];
    if((z>p.z)!==(v>p.z)&&p.x<(u-x)*(p.z-z)/(v-z)+x)hit=!hit;
  }
  return hit;
};
test('Asphodel procession circulation preserves identities and removes same-route sampled WebGL and SVG proximity',()=>{
  for(const seed of [3173,1,20261208]){
    const plan=createPopulationPlan({...input,seed}), before=createPopulationPlan({...legacy,seed});
    assert.equal(plan.total,4800);
    assert.deepEqual(plan.distribution,before.distribution);
    assert.deepEqual(plan.records.map(p=>p.id),before.records.map(p=>p.id));
    assert.deepEqual(plan.records.filter(p=>p.zoneId!==key),before.records.filter(p=>p.zoneId!==key));
    const route=plan.routes.find(r=>r.id===key), oldRoute=before.routes.find(r=>r.id===key);
    assert.deepEqual(route.points,oldRoute.points);assert.equal(route.length,oldRoute.length);
    const members=plan.records.filter(p=>p.route===route);
    assert.equal(members.length,380);
    for(const p of members){
      const q=before.records.find(q=>q.id===p.id);
      for(const field of ['height','width','phase','tone','silhouette','speed'])assert.equal(p[field],q[field]);
    }
    const native=auditCirculation({routes:[route],records:members})[0];
    assert.equal(native.testedPairs,72010);assert.equal(native.closePairs,0);
    assert.ok(native.minimum.distance>.9);
    assert.ok(auditReflectedMeetings({routes:[oldRoute],records:before.records})[0].closePairs>0);
    const vector=createVectorPopulationPlan(plan), ids=new Set(selectMovingSouls(vector).map(p=>p.id));
    assert.equal(ids.size,48);assert.deepEqual([...ids],selectMovingSouls(before).map(p=>p.id));
    const vm=vector.records.filter(p=>p.route===route&&ids.has(p.id)), vf=vector.records.filter(p=>p.route===route&&!ids.has(p.id));
    assert.equal(vm.length,12);assert.equal(vf.length,368);
    for(const p of vm)assert.equal(p.lateral,0);
    for(const p of vf)assert.equal(Math.abs(p.lateral),route.circulation.pitch);
    for(let i=0;i<vector.records.length;i++){
      const a=vector.records[i],b=plan.records[i];
      if(a.route!==route)continue;
      for(const field of ['id','zoneId','height','width','phase','tone','silhouette','kind','speed','route'])assert.equal(a[field],b[field]);
    }
    const oldSvg=auditSvgFrozenMeetings(before).find(r=>r.routeId===key),svg=auditSvgFrozenMeetings(plan).find(r=>r.routeId===key);
    assert.equal(oldSvg.closePairs,630);assert.equal(svg.testedPairs,4416);assert.equal(svg.closePairs,0);
    const other=vector.records.filter(p=>p.route!==route&&!ids.has(p.id));
    for(let i=0;i<vf.length;i++){
      for(let j=i+1;j<vf.length;j++)assert.ok(gap(vf[i],vf[j])>=.65);
      for(const b of other)assert.ok(gap(vf[i],b)>=.65);
    }
    const period=circulationPeriod(route);
    for(let k=0;k<=1000;k++){
      const t=k*period/1000/route.speed,pos=vm.map(p=>soulPoseAt(p,t));
      for(let i=0;i<pos.length;i++){
        for(let j=i+1;j<pos.length;j++)assert.ok(gap(pos[i],pos[j])>=.65);
        for(const b of vf)assert.ok(gap(pos[i],b)>=.65);
        for(const b of other)assert.ok(gap(pos[i],b)>=.65);
      }
    }
  }
});
test('Asphodel racetracks stay on the mainland and clear the seven authored actors',()=>{
  const route=createPopulationPlan(input).routes.find(r=>r.id===key),authored=input.routes.find(r=>r.id===key);
  const land=WORLD_LANDFORMS.find(l=>l.id==='unified-mainland');
  assert.deepEqual(route.points,authored.points);
  const actors=CROWD_DISTRICTS.find(d=>d.id==='asphodel-shades').exclusions;
  assert.equal(actors.length,7);
  const period=circulationPeriod(route);
  for(const center of [-2.4,0,2.4]){
    let previous=sampleCirculation(route,0,center);
    for(let k=0;k<=2000;k++){
      const p=sampleCirculation(route,k*period/2000,center);
      assert.ok(inside(p,land.outline)&&land.holes.every(h=>!inside(p,h)));
      assert.ok(Math.abs(p.y-land.top-.1)<1e-8);
      assert.ok(Math.abs(p.z-riverCenterZ(p.x))>RIVER.halfWidth);
      assert.ok(actors.every(a=>gap(p,a)-a.radius>=.65));
      const nearest=Math.min(...route.points.slice(1).map((b,i)=>{
        const a=route.points[i],dx=b[0]-a[0],dz=b[2]-a[2];
        const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz)));
        return Math.hypot(p.x-a[0]-t*dx,p.z-a[2]-t*dz);
      }));
      assert.ok(nearest<route.width*.44+1e-8);
      assert.ok(gap(previous,p)<.09);
      assert.ok(Math.abs(Math.atan2(Math.sin(previous.heading-p.heading),Math.cos(previous.heading-p.heading)))<.15);
      previous=p;
    }
    assert.ok(gap(sampleCirculation(route,-1e-6,center),sampleCirculation(route,1e-6,center))<1e-5);
  }
});
