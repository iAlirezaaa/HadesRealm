import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

for(const webgl of [true,false]){
  test('Orpheus keeps his palm on the ascent lyre '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const actor=env.root.getObjectByName('Orpheus-on-the-ascent');
      const arm=actor.getObjectByName(actor.name+'-arm-1');
      const hand=arm.children.find(o=>o.isMesh&&o.material.color.getHexString()==='c8bda5');
      const lyre=actor.getObjectByName('ascent-lyre');
      const soundbox=lyre.getObjectByName('ascent-lyre-soundbox');
      assert.ok(hand&&soundbox);
      function hitZ(object,x,y,z,sign){
        const origin=actor.localToWorld(new THREE.Vector3(x,y,z));
        const direction=new THREE.Vector3(0,0,sign).transformDirection(actor.matrixWorld);
        const hit=new THREE.Raycaster(origin,direction,0,10).intersectObject(object,false)[0];
        assert.ok(hit,'actual hand or lyre surface');
        return actor.worldToLocal(hit.point.clone()).z;
      }
      function verify(){
        env.root.updateMatrixWorld(true);
        const p=actor.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
        assert.ok(Math.abs(p.distanceTo(arm.position)-Math.hypot(.07,.49,.08))<1e-7);
        assert.ok(lyre.position.distanceTo(new THREE.Vector3(.65,.68,.16))<1e-8);
        assert.ok(soundbox.scale.distanceTo(new THREE.Vector3(.32,.22,.12))<1e-8);
        for(const dx of [-.005,0,.005])for(const dy of [-.005,0,.005]){
          const x=p.x+dx,y=p.y+dy;
          const a=hitZ(hand,x,y,-2,1),b=hitZ(hand,x,y,2,-1);
          const d=hitZ(soundbox,x,y,-2,1),e=hitZ(soundbox,x,y,2,-1);
          assert.ok(Math.min(b,e)-Math.max(a,d)>.02,'palm and soundbox contact');
        }
      }
      for(const t of [0,3.2,17.9,42]){env.update(t);verify();}
      env.update(80,0,false);verify();
      assert.ok(env.stats.triangles<40000);
      assert.ok(env.stats.movingMeshes<400);
    }finally{env.dispose();}
  });
}
