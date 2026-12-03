import test from 'node:test';
import assert from 'node:assert/strict';
import { canSkipRootOcclusion } from '../src/svg-root-clip.js';

const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const bounds = (minX,maxX) => ({ min:{x:minX,y:-0.4,z:0}, max:{x:maxX,y:0.4,z:0.5} });
const pair = (source, sourceVisible = true) => ({ source, sourceVisible });
const mesh = (extra = {}) => pair({isMesh:true,frustumCulled:true,...extra});
const group = pair({isGroup:true});
const included = source => source.included !== false;
const skip = (box,pairs,matrix=identity) => canSkipRootOcclusion(box,matrix,0.02,0.02,pairs,included);

test('only wholly offscreen roots omit whole-model probes, preserving edge margin', () => {
  const pairs = [group,mesh(),mesh()];
  assert.equal(skip(bounds(1.05,2),pairs),true);
  assert.equal(skip(bounds(-2,-1.05),pairs),true);
  assert.equal(skip(bounds(1.01,2),pairs),false);
  assert.equal(skip(bounds(-2,2),pairs),false);
  assert.equal(skip(bounds(-0.5,0.5),pairs),false);
});

test('unsupported, non-included and deformed drawables retain original probes', () => {
  const box=bounds(2,3);
  for (const extra of [{frustumCulled:false},{isSkinnedMesh:true},{isInstancedMesh:true},{isBatchedMesh:true},{morphTargetInfluences:[0,0.1]},{included:false}]) {
    assert.equal(skip(box,[group,mesh(),mesh(extra)]),false);
  }
  for (const flag of ['isSVGObject','isSprite','isLine','isPoints']) {
    assert.equal(skip(box,[group,mesh(),pair({type:'Object3D',[flag]:true})]),false);
  }
  assert.equal(skip(box,[group]),false);
  assert.equal(skip(box,[group,mesh(),pair({type:'Unknown'})]),false);
  assert.equal(skip(box,[group,mesh(),pair({isSprite:true},false)]),true);
  assert.equal(skip(box,[group,mesh({morphTargetInfluences:[0,0]})]),true);
});

test('eye-plane and invalid bounds retain probes even when far outside laterally', () => {
  const perspective = [...identity]; perspective[15]=0; perspective[11]=1;
  assert.equal(skip(bounds(2,3),[group,mesh()],perspective),false);
  assert.equal(skip(bounds(3,2),[group,mesh()]),false);
  assert.equal(skip(bounds(NaN,2),[group,mesh()]),false);
});
