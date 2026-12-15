import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
const groups=[
  ['orpheus-ascent',Array.from({length:4},(_,i)=>['ascent-distant-shade-'+i,i%2?9:-9,24-i*1.7,1.65+i*.02,i%2?-.5:.4])],
  ['erinyes-sanctuary',Array.from({length:6},(_,i)=>['Erinyes-approach-shade-'+i,(i%2?1:-1)*(5+i*.3),28-Math.floor(i/2)*3,1.62+i%3*.06,i%2?.2:-.2])],
  ['psyche-descent',Array.from({length:5},(_,i)=>['Psyche-path-shade-'+i,14+i%2*3,26-i*3,1.62+i*.025,-.3])],
];

for(const webgl of [true,false])for(const [id,actors] of groups){
  test(id+' static residents stand on their regional floor '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const origin=PHASE_FIVE_REGIONS[id],floor=origin.y+STORY_EXPANSION_FOOTPRINTS[id].top;
      const region=env.root.getObjectByName('story-region-'+id);
      assert.ok(region,id+' region');
      for(const [name,x,z,height,yaw] of actors){
        const actor=env.root.getObjectByName(name),anchor=env.anchors[name];
        assert.ok(actor&&anchor,name+' batched anchor');
        assert.ok(near(actor.position.x,x)&&near(actor.position.z,z)&&near(actor.rotation.y,yaw)&&near(actor.scale.x,height/1.7),name+' authored pose');
        // Static geometry is merged by material; the recorded pre-batch bounds
        // and transformed foot samples preserve the actual sole height.
        assert.ok(near(anchor.bounds[0][1],floor),name+' mesh minimum contacts floor');
        for(const s of [-1,1])for(const dx of [-.072,0,.072])for(const dz of [-.1305,0,.1305]){
          const sole=actor.localToWorld(new THREE.Vector3(s*.14+dx,0,.08+dz));
          const ray=new THREE.Raycaster(sole.clone().add(new THREE.Vector3(0,.025,0)),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(region,true)[0];
          assert.ok(hit,name+' floor exists under both feet');
          assert.ok(near(hit.point.y,floor),name+' supporting regional surface');
          assert.ok(near(sole.y,hit.point.y),name+' sole contact');
        }
      }
    }finally{env.dispose();}
  });
}
