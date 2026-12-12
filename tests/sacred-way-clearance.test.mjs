import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePopulationRoute,sampleProcession,createPopulationPlan,soulPoseAt,createVectorPopulationPlan,selectMovingSouls,circulationPeriod,sampleCirculation} from '../src/population-plan.js';
import {PROCESSION_ROUTES,CROWD_DISTRICTS} from '../src/world-layout.js';

import {auditCirculation,auditSvgFrozenMeetings} from '../scripts/procession-clearance-audit.mjs';

// Execute the authored avenue constructor, not a duplicate list of obstacles.
function avenueBases(){
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const start=source.indexOf('  for (let i = 0; i < 14; i++)');
  const end=source.indexOf('  for (let i = 0; i < 24; i++)',start);
  assert.ok(start>=0&&end>start);
  const bases=[];
  new Function('box','cylinder','staticTerrain','M',source.slice(start,end))(
    (_,w,h,d,m,x,y,z)=>{if(m==='shade')bases.push({w,d,x,z});},
    ()=>{},{},{shade:'shade',stone:'stone',pale:'pale'});
  assert.equal(bases.length,28);
  return bases;
}
function clearance(p,bases){
  // Conservative 0.4-unit horizontal body radius, including robe.
  return Math.min(...bases.map(b=>Math.hypot(
    Math.max(0,Math.abs(p.x-b.x)-b.w/2),
    Math.max(0,Math.abs(p.z-b.z)-b.d/2))-.4));
}
const definition=PROCESSION_ROUTES.find(x=>x.id==='sacred-way');
test('Sacred Way lane envelope clears every actual avenue plinth',()=>{
  const route=preparePopulationRoute(definition),bases=avenueBases();
  const lanes=Math.max(1,Math.floor(route.width/1.15));
  const limit=(.5-.5/lanes)*route.width*.88+.11;
  let minimum=Infinity;
  for(let i=0;i<=2000;i++)for(let j=0;j<=20;j++){
    const p=sampleProcession(route,route.length*i/2000,-limit+2*limit*j/20);
    minimum=Math.min(minimum,clearance(p,bases));
  }
  // Leave ample margin beyond the spacing of the samples.
  assert.ok(minimum>.5,'minimum plinth clearance '+minimum);
  assert.equal(route.width,10);
  assert.deepEqual(route.points[0],[-56,3.5,5]);
  assert.deepEqual(route.points.at(-1),[-10,3.5,-3]);
});
test('All 330 Sacred Way walkers clear plinths across nine times with count and speed retained',()=>{
  const plan=createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS});
  const crowd=plan.records.filter(x=>x.zoneId==='sacred-way'),bases=avenueBases();
  assert.equal(plan.total,4800);
  assert.equal(crowd.length,330);
  assert.equal(definition.speed,.6);
  let minimum=Infinity;
  for(const rec of crowd)for(const t of [0,20,45,90,115,145,86400,1796342400,1796428800]){
    minimum=Math.min(minimum,clearance(soulPoseAt(rec,t),bases));
  }
  assert.ok(minimum>.5,'minimum crowd clearance '+minimum);
});

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('Sacred Way dedicated SVG rows retain every identity and avoid frozen crowd congestion',()=>{
  const input={routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS},bases=avenueBases();
  const legacy={...input,routes:input.routes.map(r=>{
    if(r.id!==definition.id)return r;
    const {circulation,...rest}=r;return rest;
  })};
  const crowded={...input,routes:input.routes.map(r=>{
    if(r.id!==definition.id)return r;
    const {svgStaticRows,...circulation}=r.circulation;return {...r,circulation};
  })};
  for(const seed of [3173,1,20261208]){
    const plan=createPopulationPlan({...input,seed}),before=createPopulationPlan({...legacy,seed});
    assert.equal(plan.total,4800);
    assert.deepEqual(plan.distribution,before.distribution);
    assert.deepEqual(plan.records.map(p=>p.id),before.records.map(p=>p.id));
    const route=plan.routes.find(r=>r.id===definition.id);
    const members=plan.records.filter(p=>p.route===route);
    assert.equal(members.length,330);
    assert.deepEqual(plan.records.filter(p=>p.route!==route),before.records.filter(p=>p.zoneId!==route.id));
    for(const p of members){
      const q=before.records.find(q=>q.id===p.id);
      for(const field of ['height','width','phase','tone','silhouette','speed'])assert.equal(p[field],q[field]);
    }
    const native=auditCirculation({routes:[route],records:members})[0];
    assert.equal(native.testedPairs,54285);assert.equal(native.closePairs,0);
    const vector=createVectorPopulationPlan(plan),ids=new Set(selectMovingSouls(vector).map(p=>p.id));
    assert.equal(ids.size,48);assert.deepEqual([...ids],selectMovingSouls(before).map(p=>p.id));
    const moving=vector.records.filter(p=>p.route===route&&ids.has(p.id)),fixed=vector.records.filter(p=>p.route===route&&!ids.has(p.id));
    assert.equal(moving.length,9);assert.equal(fixed.length,321);
    assert.ok(moving.every(p=>p.lateral===0));
    assert.ok(fixed.every(p=>p.distance>0&&p.distance<route.length-2*route.circulation.radius));
    for(let i=0;i<vector.records.length;i++){
      const a=vector.records[i],b=plan.records[i];
      if(a.route!==route)continue;
      for(const field of ['id','zoneId','height','width','phase','tone','silhouette','kind','speed','route'])assert.equal(a[field],b[field]);
    }
    const old=auditSvgFrozenMeetings(before).find(r=>r.routeId===route.id);
    const row=auditSvgFrozenMeetings(plan).find(r=>r.routeId===route.id);
    assert.equal(old.closePairs,361);assert.equal(row.testedPairs,2889);assert.equal(row.closePairs,0);
    const bad=createVectorPopulationPlan(createPopulationPlan({...crowded,seed})).records.filter(p=>p.zoneId===route.id&&!ids.has(p.id));
    assert.ok(bad.some((p,i)=>bad.slice(i+1).some(q=>gap(p,q)<.65)), 'two outer racetracks are insufficient');
    const other=vector.records.filter(p=>p.route!==route&&!ids.has(p.id));
    for(let i=0;i<fixed.length;i++){
      assert.ok(clearance(fixed[i],bases)>.5);
      for(let j=i+1;j<fixed.length;j++)assert.ok(gap(fixed[i],fixed[j])>=.65);
      for(const q of other)assert.ok(gap(fixed[i],q)>=.65);
    }
    const period=circulationPeriod(route);
    for(let k=0;k<=1000;k++){
      const pos=moving.map(p=>soulPoseAt(p,k*period/1000/route.speed));
      for(let i=0;i<pos.length;i++){
        assert.ok(clearance(pos[i],bases)>.5);
        for(let j=i+1;j<pos.length;j++)assert.ok(gap(pos[i],pos[j])>=.65);
        for(const q of fixed)assert.ok(gap(pos[i],q)>=.65);
        for(const q of other)assert.ok(gap(pos[i],q)>=.65);
      }
    }
    for(const center of [-2.4,0,2.4])for(let k=0;k<=2000;k++){
      const p=sampleCirculation(route,k*period/2000,center);
      assert.ok(clearance(p,bases)>.5);
      assert.ok(Math.abs(p.y-3.5)<1e-8);
    }
  }
});
test('Invalid SVG static row authoring fails before population placement',()=>{
  for(const offsets of [[0,2],[-5,2],[-2,-1.9,2],[2,-2],[],[NaN,2]]){
    assert.throws(()=>preparePopulationRoute({...definition,circulation:{...definition.circulation,svgStaticRows:offsets}}),/SVG static rows/);
  }
  assert.throws(()=>preparePopulationRoute({...definition,circulation:{...definition.circulation,svgDedicatedTrack:false}}),/SVG static rows/);
});
