import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {architectureFootprints,obstacleGap} from '../scripts/population-architecture-audit.mjs';
import {createPopulationPlan} from '../src/population-plan.js';
import {CROWD_DISTRICTS,PROCESSION_ROUTES} from '../src/world-layout.js';

test('Architecture footprint distinguishes penetration from supported floor and overhead lintel',()=>{
  const box={x:0,z:0,w:2,d:2,bottom:0,top:1};
  assert.equal(obstacleGap({x:0,y:.2,z:0,height:1.7},box),-.4);
  assert.equal(obstacleGap({x:0,y:1,z:0,height:1.7},box),Infinity);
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
