import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePopulationRoute,sampleProcession,createPopulationPlan,soulPoseAt,createVectorPopulationPlan,selectMovingSouls,circulationPeriod,sampleCirculation} from '../src/population-plan.js';
import {REGIONS,PROCESSION_ROUTES,CROWD_DISTRICTS,riverCenterZ,RIVER} from '../src/world-layout.js';
import {auditCirculation,auditSvgFrozenMeetings,auditReflectedMeetings} from '../scripts/procession-clearance-audit.mjs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
function gateFootprints(){
  const g=REGIONS['cerberus-gate'];
  const start=source.indexOf('    const floor = steps(s, 10.1, 5.3, 3);');
  const end=source.indexOf('    for (const x of [-3.5, 3.5])',start);
  assert.ok(start>=0&&end>start);
  const boxes=[];
  const add=(w,d,x,z)=>boxes.push({w:w*g.scale,d:d*g.scale,x:g.x+x*g.scale,z:g.z+z*g.scale});
  // The lowest stair bounds the upper stair footprint. Capture the authored
  // outside plinths, piers and column bases from the actual constructor.
  new Function('s','steps','column','box','M',source.slice(start,end))(
    {},(_,w,d)=>{add(w,d,0,0);return .66},
    (_,x,z,base,height,r)=>add(2*r,2*r,x,z),
    (_,w,h,d,m,x,y,z)=>{if(y-h/2<.3)add(w,d,x,z)},
    {stone:1,rock:2,bone:3});
  assert.equal(boxes.length,15);
  return boxes;
}
function clearance(pt,boxes){
  return Math.min(...boxes.map(b=>Math.hypot(
    Math.max(0,Math.abs(pt.x-b.x)-b.w/2),
    Math.max(0,Math.abs(pt.z-b.z)-b.d/2))-.4));
}
const definition=PROCESSION_ROUTES.find(x=>x.id==='crossing-to-gate');
test('Gate approach lane envelope clears stairs, plinths and riverbank',()=>{
  const route=preparePopulationRoute(definition),boxes=gateFootprints();
  const lanes=Math.floor(route.width/1.15),limit=(.5-.5/lanes)*route.width*.88+.11;
  let min=Infinity,bank=Infinity,hits=0;
  for(let i=0;i<=2000;i++)for(let j=0;j<=20;j++){
    const pt=sampleProcession(route,route.length*i/2000,-limit+2*limit*j/20);
    const c=clearance(pt,boxes);min=Math.min(min,c);if(c<0)hits++;
    bank=Math.min(bank,riverCenterZ(pt.x)-RIVER.halfWidth-pt.z-.4);
  }
  assert.ok(min>1,'gate clearance '+min);
  assert.ok(bank>2,'north bank clearance '+bank);
  assert.equal(route.width,7);
  assert.deepEqual(route.points[0],[-77,3.5,34]);
});
test('180 gate walkers retain population and clear architecture at nine times',()=>{
  const plan=createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS});
  const crowd=plan.records.filter(r=>r.zoneId==='crossing-to-gate'),boxes=gateFootprints();
  assert.equal(plan.total,4800);assert.equal(crowd.length,180);assert.equal(definition.speed,.61);
  let min=Infinity,hits=0;
  for(const rec of crowd)for(const t of [0,20,45,90,115,145,86400,1796342400,1796428800]){
    const c=clearance(soulPoseAt(rec,t),boxes);min=Math.min(min,c);if(c<0)hits++;
  }
  assert.ok(min>1,'walker clearance '+min);
});

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('Cerberus approach uses supported one-way circulation with a separate SVG cohort',()=>{
  const input={routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS},boxes=gateFootprints();
  const legacy={...input,routes:input.routes.map(r=>{
    if(r.id!==definition.id)return r;
    const {circulation,...rest}=r;return rest;
  })};
  for(const seed of [3173,1,20261208]){
    const plan=createPopulationPlan({...input,seed}),before=createPopulationPlan({...legacy,seed});
    assert.equal(plan.total,4800);
    assert.deepEqual(plan.distribution,before.distribution);
    assert.deepEqual(plan.records.map(p=>p.id),before.records.map(p=>p.id));
    const route=plan.routes.find(r=>r.id===definition.id),members=plan.records.filter(p=>p.route===route);
    assert.equal(members.length,180);
    assert.deepEqual(plan.records.filter(p=>p.route!==route),before.records.filter(p=>p.zoneId!==route.id));
    for(const p of members){
      const q=before.records.find(q=>q.id===p.id);
      for(const field of ['height','width','phase','tone','silhouette','speed'])assert.equal(p[field],q[field]);
    }
    const native=auditCirculation({routes:[route],records:members},.65,.025)[0];
    assert.equal(native.testedPairs,16110);assert.equal(native.closePairs,0);
    assert.ok(native.minimum.distance>=.65);
    assert.equal(auditSvgFrozenMeetings(before).find(r=>r.routeId===route.id).closePairs,168);
    assert.ok(auditReflectedMeetings(before)[0].closePairs>0);
    assert.deepEqual(auditReflectedMeetings(plan),[]);
    assert.ok(auditSvgFrozenMeetings(plan).every(r=>r.closePairs===0));
    const vector=createVectorPopulationPlan(plan),ids=new Set(selectMovingSouls(vector).map(p=>p.id));
    assert.equal(ids.size,48);assert.deepEqual([...ids],selectMovingSouls(before).map(p=>p.id));
    const moving=vector.records.filter(p=>p.route===route&&ids.has(p.id)),fixed=vector.records.filter(p=>p.route===route&&!ids.has(p.id));
    assert.equal(moving.length,6);assert.equal(fixed.length,174);
    assert.ok(moving.every(p=>p.lateral===0));
    for(let i=0;i<vector.records.length;i++){
      const a=vector.records[i],b=plan.records[i];
      if(a.route!==route)continue;
      for(const field of ['id','zoneId','height','width','phase','tone','silhouette','kind','speed','route'])assert.equal(a[field],b[field]);
    }
    const other=vector.records.filter(p=>p.route!==route&&!ids.has(p.id));
    function supported(p){
      assert.ok(clearance(p,boxes)>1);
      assert.ok(riverCenterZ(p.x)-RIVER.halfWidth-p.z-.4>2);
      assert.ok(Math.abs(p.y-3.5)<=.025000001);
    }
    for(let i=0;i<fixed.length;i++){
      supported(fixed[i]);
      for(let j=i+1;j<fixed.length;j++)assert.ok(gap(fixed[i],fixed[j])>=.65);
      for(const q of other)assert.ok(gap(fixed[i],q)>=.65);
    }
    const period=circulationPeriod(route);
    for(let k=0;k<=1000;k++){
      const pos=moving.map(p=>soulPoseAt(p,k*period/1000/route.speed));
      for(let i=0;i<pos.length;i++){
        supported(pos[i]);
        for(let j=i+1;j<pos.length;j++)assert.ok(gap(pos[i],pos[j])>=.65);
        for(const q of fixed)assert.ok(gap(pos[i],q)>=.65);
        for(const q of other)assert.ok(gap(pos[i],q)>=.65);
      }
    }
    for(const center of [-2.4,0,2.4])for(let k=0;k<=2000;k++)supported(sampleCirculation(route,k*period/2000,center));
  }
});
