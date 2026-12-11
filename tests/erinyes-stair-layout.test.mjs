import test from 'node:test';
import assert from 'node:assert/strict';
import { erinyesStairLayout } from '../src/erinyes-stair-layout.js';

const near=(a,b)=>Math.abs(a-b)<1e-9;
test('Erinyes stair keeps its five heights, visible fronts and terrace connection',()=>{
  const floor=.05, steps=erinyesStairLayout(floor);
  assert.equal(steps.length,5);
  for(let i=0;i<steps.length;i++){
    const s=steps[i];
    assert.ok(near(s.height,.31+i*.30));
    assert.ok(near(s.top,floor+.31+i*.30));
    assert.ok(near(s.z+s.depth/2,14-i*1.55+.8));
  }
  assert.ok(near(steps.at(-1).z-steps.at(-1).depth/2,7),'upper terrace front');
  assert.ok(near(floor+1.65-steps.at(-1).top,.14),'original final rise');
});
test('Erinyes adjacent stair side faces have neither overlap nor gap',()=>{
  const steps=erinyesStairLayout(.05);
  for(let i=0;i<steps.length-1;i++){
    assert.ok(near(steps[i].z-steps[i].depth/2,steps[i+1].z+steps[i+1].depth/2),`joint ${i}`);
  }
});
