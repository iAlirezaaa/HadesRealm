import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preparePopulationRoute,sampleProcession,createPopulationPlan,soulPoseAt} from '../src/population-plan.js';
import {PROCESSION_ROUTES,CROWD_DISTRICTS} from '../src/world-layout.js';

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
  assert.deepEqual(route.points[0],[-29,3.5,16]);
  assert.deepEqual(route.points.at(-1),[18,3.5,1]);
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
