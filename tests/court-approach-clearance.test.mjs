import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePopulationRoute,sampleProcession,createPopulationPlan,soulPoseAt} from '../src/population-plan.js';
import {REGIONS,PROCESSION_ROUTES,CROWD_DISTRICTS,riverCenterZ,RIVER} from '../src/world-layout.js';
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
