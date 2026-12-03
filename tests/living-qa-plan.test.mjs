import test from 'node:test';
import assert from 'node:assert/strict';
import { repeatedFerrySamples, ferryPan } from '../scripts/living-qa-plan.mjs';

test('sample plan crosses two UTC day boundaries then replays original timestamps',()=>{
  const base=Date.UTC(2026,11,3), plan=repeatedFerrySamples(base);
  assert.equal(plan.length,15);
  assert.equal(new Set(plan.map(p=>p.stamp)).size,15);
  assert.equal(plan[0].stamp,Date.UTC(2026,11,4,0,0,20));
  assert.equal(plan[5].stamp,Date.UTC(2026,11,5,0,0,20));
  assert.equal(plan[10].stamp,base+20000);
  assert.equal(plan.at(-1).stamp,base+145000);
  assert.throws(()=>repeatedFerrySamples(NaN));
});
test('close framing pans to the boat using the current heading and zoom scale',()=>{
  for(const heading of [0,.57,Math.PI/2,-2.4])for(const distance of [12,25,80]){
    const target={x:-88,y:.8,z:55},position=[-101,-1.3,63];
    const [right,forward]=ferryPan({heading,distance,target},position);
    const step=Math.max(1.25,distance*.055);
    assert.ok(Math.abs(target.x+step*(right*Math.cos(heading)+forward*Math.sin(heading))-position[0])<1e-9);
    assert.ok(Math.abs(target.z+step*(-right*Math.sin(heading)+forward*Math.cos(heading))-position[2])<1e-9);
  }
  assert.throws(()=>ferryPan({heading:0,distance:0,target:{x:0,z:0}},[0,0,0]));
});
