import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {architectureFootprints,obstacleGap,surveyPopulation,populationHemY} from '../scripts/population-architecture-audit.mjs';
import {createPopulationPlan,preparePopulationRoute,sampleProcession} from '../src/population-plan.js';
import {CROWD_DISTRICTS,PROCESSION_ROUTES} from '../src/world-layout.js';

test('Architecture footprint distinguishes robe penetration from vertically separated masonry',()=>{
  const box={x:0,z:0,w:2,d:2,bottom:0,top:1};
  assert.equal(obstacleGap({x:0,y:.2,z:0,height:1.7},box),-.4);
  assert.equal(obstacleGap({x:0,y:1,z:0,height:1.7},box),-.4,'root is above the curb but the robe is not');
  assert.equal(obstacleGap({x:0,y:1.2,z:0,height:1.7},box),Infinity);
  assert.equal(obstacleGap({x:0,y:1.18,z:0,height:1.5},box),Infinity);
  assert.equal(obstacleGap({x:0,y:1.18,z:0,height:1.83},box),-.4,'taller robe intersects the same low obstacle');
  assert.ok(Math.abs(populationHemY(1.7,1.7)-1.52)<1e-12);
  assert.equal(obstacleGap({x:0,y:-2,z:0,height:1},box),Infinity);
  assert.ok(obstacleGap({x:1.5,y:.2,z:0,height:1.7},box)>.09);
  assert.throws(()=>architectureFootprints(''),/Missing architecture survey section/);
});
test('Four authored static districts remain clear of sampled court, gate and portico masonry',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const boxes=architectureFootprints(source);
  assert.equal(boxes.length,52);
  for(const seed of [3173,1,42,112,20261208]){
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    const fixed=plan.records.filter(p=>!p.route);
    assert.equal(fixed.length,3170);
    for(const p of fixed)for(const b of boxes)assert.ok(obstacleGap(p,b)>=0,p.id+' '+b.region);
  }
});

 
// LIVE-01-SACRED-WAY: keep the original occupied termini as a negative
// control. The full sampled corridor includes the SVG frozen lateral rows.
test('Sacred Way detour clears actual gate and court masonry across the lane envelope',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const boxes=architectureFootprints(source);
  const definition=PROCESSION_ROUTES.find(r=>r.id==='sacred-way');
  const legacy=preparePopulationRoute({...definition,points:[[-29,3.5,16],[-13,3.5,11],[2,3.5,5.7],[18,3.5,1]]});
  const route=preparePopulationRoute(definition);
  assert.equal(route.count,330); assert.equal(route.speed,.6); assert.equal(route.width,10);
  const minimum=r=>{
    let min=Infinity;
    for(let i=0;i<=1000;i++)for(let j=0;j<=20;j++){
      const p={...sampleProcession(r,r.length*i/1000,-4.1+8.2*j/20),y:3.475,height:1.7};
      for(const b of boxes)min=Math.min(min,obstacleGap(p,b));
    }
    return min;
  };
  assert.ok(minimum(legacy)<0,'old termini must reproduce masonry overlap');
  assert.ok(minimum(route)>.5,'rerouted corridor must clear masonry with margin');
});
test('Both population plans have zero sampled architectural overlaps on five seeds',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const boxes=architectureFootprints(source);
  for(const seed of [3173,1,42,112,20261208]){
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    assert.equal(plan.records.filter(p=>p.zoneId==='sacred-way').length,330);
    const {report,examples}=surveyPopulation(plan,boxes);
    assert.deepEqual(examples,{});
    for(const [kind,row] of Object.entries(report)){
      assert.ok(row.checks>0,kind);
      assert.equal(row.hits,0,seed+' '+kind);
    }
  }
});
