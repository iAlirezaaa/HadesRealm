import test from 'node:test';
import assert from 'node:assert/strict';
import { ascentStairLayout } from '../src/ascent-stair-layout.js';

const near=(a,b)=>Math.abs(a-b)<1e-9;
for(const floor of [.05, 7.12]) {
  test(`ascent treads retain the original visible geometry at floor ${floor}`,()=>{
    const steps=ascentStairLayout(floor);
    assert.equal(steps.length,28);
    for(let i=0;i<steps.length;i++){
      const step=steps[i], originalZ=20-i*1.35;
      assert.ok(near(step.height,.20+i*.32));
      assert.ok(near(step.top,floor+.20+i*.32));
      assert.ok(near(step.z+step.depth/2,originalZ+.71),'front edge');
      assert.ok(near(step.trimZ,originalZ+.61),'original nosing');
      assert.ok(step.trimZ-.065>=step.z-step.depth/2&&step.trimZ+.065<=step.z+step.depth/2,'nosing supported');
      if(i+1<steps.length){
        const next=steps[i+1];
        assert.ok(near(step.z-step.depth/2,next.z+next.depth/2),'no overlap or gap between treads');
        assert.ok(near(next.top-step.top,.32),'uniform riser');
      }
    }
    const last=steps.at(-1);
    assert.ok(near(last.z-last.depth/2,-17.16),'original upper landing seam');
    assert.ok(near(last.top,floor+8.84));
  });
}
