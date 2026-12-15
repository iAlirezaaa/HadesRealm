import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
function check(webgl,id,fn){
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try {
    const origin=PHASE_FIVE_REGIONS[id], region=env.root.getObjectByName('story-region-'+id);
    const hit=(x,z,start,dy,y,color,order=0)=>{
      const ray=new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+start,origin.z+z),new THREE.Vector3(0,dy,0));
      assert.ok(ray.intersectObject(region,true).some(h=>near(h.point.y,origin.y+y)&&h.object.renderOrder===order&&h.object.material.color.getHexString()===color),
        id+' surface '+color+' at '+[x,y,z].join(',')+' direction '+dy);
    };
    fn(hit,STORY_EXPANSION_FOOTPRINTS[id].top);
  }finally{env.dispose();}
}
for(const webgl of [true,false]){
  const mode=webgl?'WebGL':'SVG';
  test('Psyche provision plinth bears on regional floor, preserves top '+mode,()=>check(webgl,'psyche-descent',(hit,floor)=>{
    for(const [x,z] of [[10,11],[8.5,10],[11.5,12],[8.5,12],[11.5,10]]){
      hit(x,z,floor+.005,-1,floor,'5d5b50',-3.4);
      hit(x,z,floor-.02,1,floor,'5d5b50');
      hit(x,z,1.7,-1,1.4,'5d5b50');
    }
  }));
  test('Psyche both cakes rest on plinth, preserve tops '+mode,()=>check(webgl,'psyche-descent',hit=>{
    for(const cx of [9.45,10.55])for(const [dx,dz] of [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]]){
      hit(cx+dx,11+dz,1.39,1,1.4,'b89d60');
      hit(cx+dx,11+dz,1.8,-1,1.6,'b89d60');
      hit(cx+dx,11+dz,1.7,-1,1.4,'5d5b50');
    }
  }));
  test('Psyche both torches meet ground, preserve post tops '+mode,()=>check(webgl,'psyche-descent',(hit,floor)=>{
    for(const [x,z] of [[-5,17],[10,21]])for(const dx of [-.04,0,.04]){
      hit(x+dx,z,floor+.005,-1,floor,'5d5b50',-3.4);
      hit(x+dx,z,floor-.02,1,floor,'87744f');
      hit(x+dx,z,3,-1,2.3,'87744f');
    }
  }));
  test('Erinyes both torch posts meet bronze capitals, preserve tops '+mode,()=>check(webgl,'erinyes-sanctuary',hit=>{
    for(const x of [-12,12])for(const dx of [-.04,0,.04]){
      hit(x+dx,18,9.59,-1,9.575,'87744f');
      hit(x+dx,18,9.57,1,9.575,'87744f');
      hit(x+dx,18,12,-1,11.8,'87744f');
    }
  }));
}
