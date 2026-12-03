import test from 'node:test';
import assert from 'node:assert/strict';
import { createPassageState } from '../src/passage-state.js';
import { WORLD_PASSAGES, samplePassage } from '../src/world-passages.js';

test('route playback advances only on the scene clock and stops at its destination',()=>{
  const state=createPassageState();state.enter('taenarum-descent');
  assert.equal(state.advance(4,true),false,'opening a cutaway does not start a ride');
  state.play();state.advance(6,false);assert.equal(state.getState().progress,0,'paused/reduced motion freezes time');
  state.advance(6);assert.equal(state.getState().progress,.25);
  state.advance(0);state.advance(-3);state.advance(Infinity);assert.equal(state.getState().progress,.25);
  state.advance(50);assert.equal(state.getState().progress,1);assert.equal(state.getState().playing,false,'arrival holds rather than wrapping to the mouth');
  state.play();assert.equal(state.getState().progress,0,'an explicit replay starts a new trip');
});

test('reverse preserves the physical floor position for every passage and both directions',()=>{
  for(const route of WORLD_PASSAGES) {
    const state=createPassageState();state.enter(route.id,{mode:'walk',progress:.27});
    const floor=samplePassage(route.id,.27).floor;
    state.reverse();let value=state.getState();
    assert.equal(value.progress,.73);assert.equal(value.reverse,true);
    const reversed=samplePassage(value.id,value.progress,{reverse:value.reverse});
    floor.forEach((coordinate,index)=>assert.ok(Math.abs(coordinate-reversed.floor[index])<1e-8,route.id+' coordinate '+index));
    state.reverse();value=state.getState();assert.ok(Math.abs(value.progress-.27)<1e-12);assert.equal(value.reverse,false);
  }
});

test('camera mode, seeking and teardown have deliberate playback semantics',()=>{
  const state=createPassageState();assert.equal(state.enter('missing'),false);
  state.enter('avernus-descent',{mode:'walk',progress:.4});state.play();state.setMode('section');
  assert.equal(state.getState().progress,.4);assert.equal(state.getState().playing,false);
  state.setMode('surface');assert.equal(state.play(),false,'a surface overview is not a tunnel ride');
  state.setMode('walk');state.play();state.seek(.8);assert.equal(state.getState().playing,false);
  assert.equal(state.enter('missing'),false);assert.equal(state.getState().id,'avernus-descent');
  state.exit();assert.equal(state.getState(),null);assert.equal(state.advance(5),false);
});
