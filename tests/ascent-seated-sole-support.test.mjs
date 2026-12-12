import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
function soles(actor,seated=false){
  const feet=actor.children.filter(o=>o.isMesh&&(seated?o.name.includes('-foot-'):near(o.position.y,.06)&&near(o.scale.y,.12)));
  assert.equal(feet.length,2);
  return feet.flatMap(foot=>[-.5,0,.5].flatMap(x=>[-.5,0,.5].map(z=>foot.localToWorld(new THREE.Vector3(x,-.5,z)))));
}
function support(region,point){
  const hit=new THREE.Raycaster(point.clone().add(new THREE.Vector3(0,.12,0)),new THREE.Vector3(0,-1,0)).intersectObject(region,true)[0];
  assert.ok(hit,'sole has supporting surface');
  return hit;
}
for(const webgl of [true,false]){
  const mode=webgl?'WebGL':'SVG';
  test('Orpheus ascent soles meet their original stair treads '+mode,()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const id='orpheus-ascent',origin=PHASE_FIVE_REGIONS[id],region=env.root.getObjectByName('story-region-'+id);
      for(const t of [0,7.25,19.5,41]){
        env.update(t);
        for(const [name,x,z,y,height,yaw] of [
          ['Orpheus-on-the-ascent',0,-1.6,5.37,2.7,.05],
          ['Eurydice-following-the-ascent',1.8,7.85,3.13,2.5,Math.PI]
        ]){
          const actor=env.root.getObjectByName(name);
          assert.ok(actor);
          assert.ok(near(actor.position.x,x)&&near(actor.position.z,z)&&near(actor.scale.x,height/1.7)&&near(actor.rotation.y,yaw),'horizontal pose preserved');
          for(const point of soles(actor)){
            const hit=support(region,point);
            assert.equal(hit.object.material.color.getHexString(),'8d8774');
            assert.ok(near(hit.point.y,origin.y+y),'original tread height');
            assert.ok(near(point.y,hit.point.y),name+' sole contact');
          }
        }
      }
    }finally{env.dispose();}
  });
  test('Pirithous seated soles fully supported by the occupied plinth '+mode,()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const id='forgetfulness-seats',origin=PHASE_FIVE_REGIONS[id],region=env.root.getObjectByName('story-region-'+id);
      const actor=env.root.getObjectByName('Pirithous-still-bound');
      assert.ok(near(actor.position.x,7)&&near(actor.position.z,-4)&&near(actor.scale.x,3/1.7));
      for(const t of [0,7.25,19.5,41]){
        env.update(t);
        for(const point of soles(actor,true)){
          const hit=support(region,point);
          assert.ok(near(hit.point.y,origin.y+.85),'whole sole over plinth, not lower court');
          assert.equal(hit.object.material.color.getHexString(),'5d5b50');
          assert.ok(near(point.y,hit.point.y),'seated sole contact');
        }
      }
      // The vacant chair front remains at its original z=-2.3.
      for(const [x,z,y] of [[-7,-2.4,.85],[-7,-2.15,.4],[7,-2.05,.85],[7,-1.85,.4]]){
        const point=new THREE.Vector3(origin.x+x,origin.y+y,origin.z+z);
        assert.ok(near(support(region,point).point.y,point.y),'plinth extension is local');
      }
    }finally{env.dispose();}
  });
}
