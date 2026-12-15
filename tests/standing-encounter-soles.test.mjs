import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
const groups=[
  ['warriors-meadow',[
    ['Aeneas-among-the-warriors',3,5,2.5,-.45],
    ...Array.from({length:3},(_,i)=>['warrior-veteran-'+i,-3-i*2,1+i*3,2.1+i*.06,.4+i*.12]),
  ]],
  ['psyche-descent',[['Psyche-carrying-the-closed-box',3,5,2.6,.05]]],
];
for(const webgl of [true,false])for(const [id,actors] of groups){
  const mode=webgl?'WebGL':'SVG';
  test(id+' standing encounter has supported soles across animation '+mode,()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const origin=PHASE_FIVE_REGIONS[id],floor=STORY_EXPANSION_FOOTPRINTS[id].top;
      const region=env.root.getObjectByName('story-region-'+id);
      for(const t of [0,7.25,19.5,41]){
        env.update(t);
        for(const [name,x,z,height,yaw] of actors){
          const actor=env.root.getObjectByName(name);
          assert.ok(actor,name);
          assert.ok(near(actor.position.x,x)&&near(actor.position.z,z)&&near(actor.rotation.y,yaw)&&near(actor.scale.x,height/1.7),name+' horizontal pose');
          const feet=actor.children.filter(o=>o.isMesh&&near(o.position.y,.06)&&near(o.scale.y,.12));
          assert.equal(feet.length,2,name+' feet');
          for(const foot of feet)for(const dx of [-.45,0,.45])for(const dz of [-.45,0,.45]){
            const sole=foot.localToWorld(new THREE.Vector3(dx,-.5,dz));
            const ray=new THREE.Raycaster(sole.clone().add(new THREE.Vector3(0,.2,0)),new THREE.Vector3(0,-1,0));
            const hit=ray.intersectObject(region,true)[0];
            assert.ok(hit,name+' supporting surface');
            assert.ok(near(hit.point.y,origin.y+floor),name+' unobstructed floor');
            assert.ok(near(sole.y,hit.point.y),name+' sole contact at '+t);
          }
        }
      }
    }finally{env.dispose();}
  });
}
