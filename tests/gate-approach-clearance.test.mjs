import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePopulationRoute,sampleProcession,createPopulationPlan,soulPoseAt} from '../src/population-plan.js';
import {REGIONS,PROCESSION_ROUTES,CROWD_DISTRICTS,riverCenterZ,RIVER} from '../src/world-layout.js';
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
