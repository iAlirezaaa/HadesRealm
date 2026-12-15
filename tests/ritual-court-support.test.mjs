import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
function check(webgl,id,fn){
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const origin=PHASE_FIVE_REGIONS[id],region=env.root.getObjectByName('story-region-'+id);
    const hit=(x,z,start,dy,y,color)=>{
      const ray=new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+start,origin.z+z),new THREE.Vector3(0,dy,0));
      assert.ok(ray.intersectObject(region,true).some(h=>near(h.point.y,origin.y+y)&&h.object.material.color.getHexString()===color),
        id+' '+color+' surface at '+[x,y,z].join(',')+' direction '+dy);
    };
    fn(env,origin,hit,STORY_EXPANSION_FOOTPRINTS[id].top);
  }finally{env.dispose();}
}
for(const webgl of [true,false]){
  const mode=webgl?'WebGL':'SVG';
  test('Danaid platforms contact both soles '+mode,()=>check(webgl,'danaid-court',(env,origin,hit)=>{
    for(let i=0;i<5;i++){
      const actor=env.root.getObjectByName('Danaid-water-bearer-'+i);
      assert.ok(actor);
      const feet=actor.children.filter(o=>o.isMesh&&near(o.position.y,.06)&&near(o.scale.y,.12));
      assert.equal(feet.length,2);
      for(const foot of feet)for(const dx of [-.45,0,.45])for(const dz of [-.45,0,.45]){
        const sole=foot.localToWorld(new THREE.Vector3(dx,-.5,dz));
        assert.ok(near(sole.y-origin.y,1.1));
        hit(sole.x-origin.x,sole.z-origin.z,1.3,-1,sole.y-origin.y,'8d8774');
      }
    }
  }));
  test('Danaid platform bases and figure anchors stay fixed '+mode,()=>check(webgl,'danaid-court',(env,origin,hit,floor)=>{
    for(let i=0;i<5;i++){
      const a=(-.85+i*.425)*Math.PI,x=Math.sin(a)*6,z=-3+Math.cos(a)*6;
      const actor=env.root.getObjectByName('Danaid-water-bearer-'+i);
      assert.ok(near(actor.position.x,x)&&near(actor.position.y,1.1)&&near(actor.position.z,z));
      hit(x,z,floor-.02,1,floor,'8d8774');
    }
  }));
  test('Tiresias recess slab contacts the regional floor '+mode,()=>check(webgl,'tiresias-precinct',(_env,_origin,hit,floor)=>{
    for(const x of [-1.9,0,1.9])for(const z of [-2.7,0,2.7])hit(x,z,floor-.02,1,floor,'191b1b');
  }));
  test('Tiresias recess has continuous dark flooring to all four retaining walls '+mode,()=>check(webgl,'tiresias-precinct',(env,origin,hit,floor)=>{
    const region=env.root.getObjectByName('story-region-tiresias-precinct');
    env.root.updateMatrixWorld(true);
    // Probe within the opening, .02 from the wall, where the old slab left earth exposed.
    for(const x of [-2.18,0,2.18])for(const z of [-2.98,0,2.98]){
      const ray=new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+.5,origin.z+z),new THREE.Vector3(0,-1,0));
      const first=ray.intersectObject(region,true)[0];
      assert.ok(first&&first.object.material.color.getHexString()==='191b1b'&&near(first.point.y-origin.y,.17),'unbroken recess floor at '+[x,z]);
      hit(x,z,floor-.02,1,floor,'191b1b');
    }
    for(const [x,z] of [[-2.21,0],[2.21,0],[0,-3.01],[0,3.01]])hit(x,z,1.2,-1,.95,'5d5b50');
  }));
  test('Tiresias recess top and raised ritual court remain at their original elevations '+mode,()=>check(webgl,'tiresias-precinct',(_env,_origin,hit)=>{
    for(const x of [-1.9,0,1.9])for(const z of [-2.7,0,2.7])hit(x,z,.5,-1,.17,'191b1b');
    for(const x of [-5.1,5.1])for(const z of [-5,0,5])hit(x,z,1.2,-1,.95,'5d5b50');
  }));
}
