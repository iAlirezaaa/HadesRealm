import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createMythScenes } from '../src/myth-scenes.js';
import { createHeroMythScenes } from '../src/hero-myth-scenes.js';
import { createCosmicMythScenes } from '../src/cosmic-myth-scenes.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';

const snapshot = root => {
  const result=[];
  root.traverse(object=>result.push([object.name,object.visible,...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray(),object.material?.opacity??1]));
  return result;
};

test('all24 expanded moment seeks reach the native scene cue while preserving every other story clock',()=>{
  const joined=createMythScenes({parent:new THREE.Group(),webgl:false});
  const standalone=[createHeroMythScenes({parent:new THREE.Group(),webgl:false}),createCosmicMythScenes({parent:new THREE.Group(),webgl:false})];
  try {
    joined.update(107.25);standalone.forEach(scene=>scene.update(107.25));
    let checked=0;
    for(const episode of MYTH_EPISODES.filter(episode=>episode.shots.every(shot=>shot.bounds))) {
      for(const [index,beat] of episode.narrative.beats.entries()) {
        const others=Object.fromEntries(MYTH_EPISODES.filter(other=>other.id!==episode.id).map(other=>[other.id,joined.getNarrativeState(other.id).time]));
        assert.equal(joined.seekBeat(episode.id,beat.id),true);
        const scene=standalone.find(candidate=>candidate.seek(episode.id,index));assert.ok(scene);
        const actual=joined.getNarrativeState(episode.id);
        assert.equal(actual.beatId,beat.id);assert.equal(actual.time,beat.seekTime);
        for(const [id,time] of Object.entries(others))assert.equal(joined.getNarrativeState(id).time,time,id);
        const name=episode.shots[index].subjectNames[0];
        assert.deepEqual(snapshot(joined.root.getObjectByName(name)),snapshot(scene.root.getObjectByName(name)),episode.id+'/'+beat.id);
        checked++;
      }
      assert.equal(joined.replay(episode.id),true);
      assert.equal(joined.getNarrativeState(episode.id).time,0);
    }
    assert.equal(checked,24);
  } finally { joined.dispose();standalone.forEach(scene=>scene.dispose()); }
});
