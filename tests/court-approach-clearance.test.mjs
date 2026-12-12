import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePopulationRoute,sampleProcession,createPopulationPlan,soulPoseAt,createVectorPopulationPlan,selectMovingSouls,circulationPeriod,sampleCirculation} from '../src/population-plan.js';
import {REGIONS,PROCESSION_ROUTES,CROWD_DISTRICTS,riverCenterZ,RIVER} from '../src/world-layout.js';
import {auditCirculation,auditSvgFrozenMeetings} from '../scripts/procession-clearance-audit.mjs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
function courtFootprints(){
  const g=REGIONS.judgement;
  const start=source.indexOf('    const floor = steps(s, 11.8, 7.3, 3);');
  const end=source.indexOf('    for (const x of [-5.0',start);
  assert.ok(start>=0&&end>start);
  const boxes=[];
  const add=(w,d,x,z)=>boxes.push({w:w*g.scale,d:d*g.scale,x:g.x+x*g.scale,z:g.z+z*g.scale});
  // Lowest stair, outer columns and side masonry from the actual constructor.
  new Function('s','steps','column','box','M',source.slice(start,end))(
    {},(_,w,d)=>{add(w,d,0,0);return .66},
    (_,x,z,base,height,r)=>add(2*r,2*r,x,z),
    (_,w,h,d,m,x,y,z)=>{if(y-h/2<.1)add(w,d,x,z)},
    {bone:1,shade:2});
  assert.equal(boxes.length,24);
  return boxes;
}
function clearance(pt,boxes){
  return Math.min(...boxes.map(b=>Math.hypot(
    Math.max(0,Math.abs(pt.x-b.x)-b.w/2),
    Math.max(0,Math.abs(pt.z-b.z)-b.d/2))-.4));
}
const definition=PROCESSION_ROUTES.find(x=>x.id==='court-procession');
test('Court approach lane envelope clears stairs and side masonry',()=>{
  const route=preparePopulationRoute(definition),boxes=courtFootprints();
  const lanes=Math.floor(route.width/1.15),limit=(.5-.5/lanes)*route.width*.88+.11;
  let min=Infinity,bank=Infinity;
  for(let i=0;i<=2000;i++)for(let j=0;j<=20;j++){
    const pt=sampleProcession(route,route.length*i/2000,-limit+2*limit*j/20);
    min=Math.min(min,clearance(pt,boxes));
    bank=Math.min(bank,riverCenterZ(pt.x)-RIVER.halfWidth-pt.z-.4);
  }
  assert.ok(min>2,'court clearance '+min);
  assert.ok(bank>30,'north bank clearance '+bank);
  assert.equal(route.width,9);
  assert.deepEqual(route.points[0],[58,3.5,29]);
});
test('250 court walkers retain population and clear masonry at nine times',()=>{
  const plan=createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS});
  const crowd=plan.records.filter(r=>r.zoneId==='court-procession'),boxes=courtFootprints();
  assert.equal(plan.total,4800);assert.equal(crowd.length,250);assert.equal(definition.speed,.49);
  let min=Infinity;
  for(const rec of crowd)for(const t of [0,20,45,90,115,145,86400,1796342400,1796428800]){
    min=Math.min(min,clearance(soulPoseAt(rec,t),boxes));
  }
  assert.ok(min>2,'walker clearance '+min);
});

const asphodelDefinition=PROCESSION_ROUTES.find(x=>x.id==='asphodel-walk');
test('Asphodel walking lanes leave the court from outside its western masonry',()=>{
  const route=preparePopulationRoute(asphodelDefinition),boxes=courtFootprints();
  const lanes=Math.floor(route.width/1.15),limit=(.5-.5/lanes)*route.width*.88+.11;
  let min=Infinity,bank=Infinity;
  for(let i=0;i<=2000;i++)for(let j=0;j<=20;j++){
    const pt=sampleProcession(route,route.length*i/2000,-limit+2*limit*j/20);
    min=Math.min(min,clearance(pt,boxes));
    bank=Math.min(bank,riverCenterZ(pt.x)-RIVER.halfWidth-pt.z-.4);
  }
  assert.ok(min>2,'asphodel lane clearance '+min);
  assert.ok(bank>30,'north bank clearance '+bank);
  assert.equal(route.width,9);
  assert.deepEqual(route.points.slice(1),[[-25,3.5,-19],[-51,3.5,-34],[-72,3.5,-49]]);
});
test('380 Asphodel walkers clear court masonry at nine times without population loss',()=>{
  const plan=createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS});
  const crowd=plan.records.filter(r=>r.zoneId==='asphodel-walk'),boxes=courtFootprints();
  assert.equal(plan.total,4800);assert.equal(crowd.length,380);assert.equal(asphodelDefinition.speed,.38);
  let min=Infinity;
  for(const rec of crowd)for(const t of [0,20,45,90,115,145,86400,1796342400,1796428800]){
    min=Math.min(min,clearance(soulPoseAt(rec,t),boxes));
  }
  assert.ok(min>2,'asphodel walker clearance '+min);
});

const crowdGap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('Court circulation and dedicated SVG rows preserve identities and clear the crowd and authored masonry',()=>{
  const input={routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS},boxes=courtFootprints();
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
    assert.equal(members.length,250);
    assert.deepEqual(plan.records.filter(p=>p.route!==route),before.records.filter(p=>p.zoneId!==route.id));
    for(const p of members){
      const q=before.records.find(q=>q.id===p.id);
      for(const field of ['height','width','phase','tone','silhouette','speed'])assert.equal(p[field],q[field]);
    }
    const native=auditCirculation({routes:[route],records:members})[0];
    assert.equal(native.testedPairs,31125);assert.equal(native.closePairs,0);
    assert.ok(native.minimum.distance>=.65);
    const vector=createVectorPopulationPlan(plan),ids=new Set(selectMovingSouls(vector).map(p=>p.id));
    assert.equal(ids.size,48);assert.deepEqual([...ids],selectMovingSouls(before).map(p=>p.id));
    const moving=vector.records.filter(p=>p.route===route&&ids.has(p.id)),fixed=vector.records.filter(p=>p.route===route&&!ids.has(p.id));
    assert.equal(moving.length,7);assert.equal(fixed.length,243);
    assert.ok(moving.every(p=>p.lateral===0));
    for(let i=0;i<vector.records.length;i++){
      const a=vector.records[i],b=plan.records[i];
      if(a.route!==route)continue;
      for(const field of ['id','zoneId','height','width','phase','tone','silhouette','kind','speed','route'])assert.equal(a[field],b[field]);
    }
    assert.equal(auditSvgFrozenMeetings(before).find(r=>r.routeId===route.id).closePairs,243);
    const row=auditSvgFrozenMeetings(plan).find(r=>r.routeId===route.id);
    assert.equal(row.testedPairs,1701);assert.equal(row.closePairs,0);
    const bad=createVectorPopulationPlan(createPopulationPlan({...crowded,seed})).records.filter(p=>p.zoneId===route.id&&!ids.has(p.id));
    assert.ok(bad.some((p,i)=>bad.slice(i+1).some(q=>crowdGap(p,q)<.65)));
    const other=vector.records.filter(p=>p.route!==route&&!ids.has(p.id));
    for(let i=0;i<fixed.length;i++){
      assert.ok(clearance(fixed[i],boxes)>2);
      for(let j=i+1;j<fixed.length;j++)assert.ok(crowdGap(fixed[i],fixed[j])>=.65);
      for(const q of other)assert.ok(crowdGap(fixed[i],q)>=.65);
    }
    const period=circulationPeriod(route);
    for(let k=0;k<=1000;k++){
      const pos=moving.map(p=>soulPoseAt(p,k*period/1000/route.speed));
      for(let i=0;i<pos.length;i++){
        assert.ok(clearance(pos[i],boxes)>2);
        for(let j=i+1;j<pos.length;j++)assert.ok(crowdGap(pos[i],pos[j])>=.65);
        for(const q of fixed)assert.ok(crowdGap(pos[i],q)>=.65);
        for(const q of other)assert.ok(crowdGap(pos[i],q)>=.65);
      }
    }
    for(const center of [-2.4,0,2.4])for(let k=0;k<=2000;k++){
      const p=sampleCirculation(route,k*period/2000,center);
      assert.ok(clearance(p,boxes)>2);
      assert.ok(riverCenterZ(p.x)-RIVER.halfWidth-p.z-.4>30);
      assert.ok(Math.abs(p.y-3.5)<1e-8);
    }
  }
});
