import test from 'node:test';
import assert from 'node:assert/strict';
import { regionLandmarkVisible } from '../src/region-landmark-visibility.js';

const state = { id:'tityos-rock', focused:'tityos-rock', cameraView:'region', regionViewIndex:0, localVisible:true };
const visible = changes => regionLandmarkVisible({...state,...changes});

test('selected region pin is hidden in authored detail shots but returns in the first view', () => {
  assert.equal(visible({}),true);
  for (const regionViewIndex of [1,2,3]) assert.equal(visible({regionViewIndex}),false);
  assert.equal(visible({regionViewIndex:0}),true);
  assert.equal(visible({regionViewIndex:null}),true);
});

test('overview and free exploration retain eligible map pins; story and passage remain pin-free', () => {
  for (const cameraView of ['overview','free','arrival']) {
    assert.equal(visible({focused:null,cameraView,regionViewIndex:null}),true);
    assert.equal(visible({focused:null,cameraView,regionViewIndex:null,localVisible:false}),false);
  }
  for (const cameraView of ['myth','passage']) assert.equal(visible({focused:null,cameraView}),false);
  assert.equal(visible({id:'danaid-court'}),false);
  assert.equal(visible({localVisible:false}),false);
});
