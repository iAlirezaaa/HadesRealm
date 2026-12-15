import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
const cases=[
  {id:'danaid-court',scale:1.9,positions:[[-16,16],[-14,-14],[17,15]]},
  {id:'tiresias-precinct',scale:1.4,positions:[[-10,7],[11,7],[-11,-4]]},
];
function check(webgl,id,fn){
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const origin=PHASE_FIVE_REGIONS[id],region=env.root.getObjectByName('story-region-'+id);
    const hit=(x,z,start,dy,y,color,order=0)=>{
      const ray=new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+start,origin.z+z),new THREE.Vector3(0,dy,0));
      assert.ok(ray.intersectObject(region,true).some(h=>near(h.point.y,origin.y+y)&&h.object.renderOrder===order&&h.object.material.color.getHexString()===color),
        id+' surface '+color+' at '+[x,y,z].join(',')+' direction '+dy);
    };
    fn(hit,STORY_EXPANSION_FOOTPRINTS[id].top);
  }finally{env.dispose();}
}
for(const webgl of [true,false])for(const {id,scale,positions} of cases){
  const mode=webgl?'WebGL':'SVG';
  test(id+' three static vessel bases touch the real ground '+mode,()=>check(webgl,id,(hit,floor)=>{
    for(const [x,z] of positions)for(const [dx,dz] of [[0,0],[.16,0],[-.16,0],[0,.16],[0,-.16]]){
      hit(x+dx*scale,z+dz*scale,floor+.005,-1,floor,'66664d',-3.4);
      hit(x+dx*scale,z+dz*scale,floor-.02,1,floor,'5d5b50');
    }
  }));
  test(id+' vessel rims retain their elevation '+mode,()=>check(webgl,id,hit=>{
    for(const [x,z] of positions){
      const top=.1+1.045*scale;
      hit(x,z,top+.15,-1,top,'c8bda5');
    }
  }));
}
