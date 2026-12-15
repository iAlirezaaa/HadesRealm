import test from 'node:test';
import assert from 'node:assert/strict';
import {compareLivingReports} from '../scripts/compare-living-reports.mjs';
const commit='a'.repeat(40), utc='2026-12-03T00:00:20.000Z';
const rows=(n, extra)=>Array.from({length:n},(_,i)=>({id:`sample-${i}`,utc,...extra}));
const report=mode=>({mode,commit,passed:true,
  closeups:rows(17,{ferry:'near-dock',ferryTransform:{position:[0,1,2]}}),
  shoreCloseups:rows(7,{source:'x',candidateIndex:0,position:[0,1,2]}),
  alternateShoreCloseups:rows(3,{source:'x'}),
  nearRoadCloseups:rows(6,{slot:1,candidateIndex:0,position:[0,1,2],actor:{contact:[0,1,2]}})});
const pair=()=>[report('webgl-desktop'),report('svg-mobile')];
test('same held world state can have different render metrics',()=>{
  const [a,b]=pair();b.closeups.reverse();b.closeups[0].paths=100;
  assert.deepEqual(compareLivingReports(a,b,commit).counts,{closeups:17,shoreCloseups:7,alternateShoreCloseups:3,nearRoadCloseups:6});
  assert.equal(compareLivingReports(a,b,commit).visualReviewRequired,true);
});
test('reject stale commit, wrong renderer or failed report',()=>{
  for(const patch of [{commit:'b'.repeat(40)},{mode:'webgl-desktop'},{passed:false}]){const [a,b]=pair();Object.assign(b,patch);assert.throws(()=>compareLivingReports(a,b,commit));}
});
test('reject missing, duplicate or divergent state',()=>{
  for(const change of [b=>b.closeups.pop(),b=>b.closeups[1].id=b.closeups[0].id,b=>b.nearRoadCloseups[0].actor.contact[1]=8,b=>delete b.closeups[0].ferryTransform,b=>b.shoreCloseups[0].id='other']){const [a,b]=pair();change(b);assert.throws(()=>compareLivingReports(a,b,commit));}
});
