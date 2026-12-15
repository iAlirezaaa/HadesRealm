import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

// Use actual front faces from opposite directions, not bounding boxes.
// The local Y line remains vertical even when the bird turns in the world.
function span(bird,mesh,x,z){
  const cast=dy=>{
    const from=bird.localToWorld(new THREE.Vector3(x,-dy*3,z));
    const direction=new THREE.Vector3(0,dy,0).transformDirection(bird.matrixWorld);
    const hit=new THREE.Raycaster(from,direction).intersectObject(mesh,false)[0];
    assert.ok(hit,'missing solid face at '+[x,z,dy]);
    return bird.worldToLocal(hit.point.clone()).y;
  };
  return [cast(1),cast(-1)];
}

for(const webgl of [true,false])test('Tityos: both vulture wing roots remain attached through flap and pause ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const birds=[1,2].map(i=>env.root.getObjectByName('Tityos-vulture-'+i));
    const wings=birds.map(bird=>{
      assert.ok(bird);
      const body=bird.children.find(o=>o.isMesh);
      assert.ok(body && body.material.color.getHexString()==='4b4942');
      const parts=bird.children.filter(o=>o.name==='vulture-wing');
      assert.equal(parts.length,2);
      return parts.map(wing=>{
        const mesh=wing.children.find(o=>o.isMesh);
        assert.ok(mesh && mesh.material.color.getHexString()==='4b4942');
        return {bird,body,wing,mesh,side:Math.sign(wing.position.x)};
      });
    }).flat();
    assert.equal(wings.length,4);
    const inspect=()=>{
      env.root.updateMatrixWorld(true);
      for(const {bird,body,wing,mesh,side} of wings){
        assert.ok(Math.abs(wing.rotation.z)<=.230001);
        for(const x of [.90,.94,.98])for(const z of [-.18,-.10,0]){
          const a=span(bird,body,side*x,z),b=span(bird,mesh,side*x,z);
          const overlap=Math.min(a[1],b[1])-Math.max(a[0],b[0]);
          assert.ok(overlap>.12,'wing/body solid overlap '+overlap+' at '+[side*x,z]);
        }
      }
    };
    const pose=()=>wings.map(({wing})=>wing.rotation.z);
    // Sample both birds' individual extrema, ordinary frames and late seeks.
    const times=[0,1,30,3600,86400,172800];
    for(const i of [0,1])for(const k of [1,3])times.push((k*Math.PI/2-i)/.45);
    for(const t of times){env.update(t,0,true);inspect();}
    env.update(17,0,true);const saved=pose();inspect();
    env.update(92,0,false);assert.deepEqual(pose(),saved);inspect();
    env.update(92,0,true);assert.notDeepEqual(pose(),saved);inspect();
    env.update(17,0,true);assert.deepEqual(pose(),saved);inspect();
    assert.equal(env.stats.vultures,2);
  }finally{env.dispose();}
});
