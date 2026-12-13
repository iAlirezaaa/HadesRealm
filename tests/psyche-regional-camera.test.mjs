import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY_EXPANSION_VIEWS } from '../src/story-expansion-cameras.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { projectRegionalEnvelope } from '../src/desktop-region-hud.mjs';

// Conservative envelope of the 2.6-unit figure and carried coffer, in region
// coordinates. This is a camera-math test, not a rendered occlusion test.
test('Psyche action view reads the carrier while preserving the tower and approach bearings',()=>{
  const id='psyche-descent',r=PHASE_FIVE_REGIONS[id],world=([x,y,z])=>[x+r.x,y+r.y,z+r.z];
  const {action,overview,detail}=STORY_EXPANSION_VIEWS[id];
  const original={target:world([3,1.9,5]),position:world([13,11,26])};
  const bounds=[world([2.1,.05,4.3]),world([3.9,2.8,6.15])];
  for(let i=0;i<3;i++){
    assert.ok(action.bounds[0][i]<=bounds[0][i]+1e-8&&action.bounds[1][i]>=bounds[1][i]-1e-8,'portrait fit must contain the entire conservative carrier envelope');
    assert.ok(Math.abs((action.position[i]-action.target[i])-.7*(original.position[i]-original.target[i]))<1e-8,'retain viewing bearing, reduce distance only');
  }
  assert.deepEqual(action.portraitOffset,[.1,.75,1]);
  assert.deepEqual(overview.position,world([59,56,84]));
  assert.deepEqual(detail.position,world([13,30,28]));
  for(const [width,height] of [[1280,800],[1024,720],[844,844]]){
    const fov=43;
    const before=projectRegionalEnvelope({...original,bounds,width,height,fov});
    const after=projectRegionalEnvelope({...action,bounds,width,height,fov});
    assert.ok(before&&after);
    assert.ok((after.bottom-after.top)/(before.bottom-before.top)>1.35,'carrier must gain at least 35% projected height');
    assert.ok(after.left>width*.35&&after.right<width*.65&&after.top>height*.25&&after.bottom<height*.70,'carrier stays in central desktop frame');
  }
});
