import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

for(const webgl of [true,false]){
  test('Heracles holds his club while helping Theseus '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const actor=env.root.getObjectByName('Heracles-helping-Theseus');
      const arm=actor.getObjectByName(actor.name+'-arm--1');
      const hand=arm.children.find(o=>o.isMesh&&o.material.color.getHexString()==='c8bda5');
      const club=actor.getObjectByName('Heracles-seat-club');
      assert.ok(hand&&club);
      function hitZ(object,x,y,z,sign){
        const origin=actor.localToWorld(new THREE.Vector3(x,y,z));
        const direction=new THREE.Vector3(0,0,sign).transformDirection(actor.matrixWorld);
        const hit=new THREE.Raycaster(origin,direction,0,10).intersectObject(object,false)[0];
        assert.ok(hit,'actual hand or club surface');
        return actor.worldToLocal(hit.point.clone()).z;
      }
      function verify(){
        env.root.updateMatrixWorld(true);
        const c=actor.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
        assert.ok(Math.abs(c.distanceTo(arm.position)-Math.hypot(.07,.49,.08))<1e-7);
        assert.ok(club.position.distanceTo(new THREE.Vector3(-.56,.625,-.2))<1e-8);
        assert.ok(Math.abs(club.scale.y-Math.hypot(.02,1.05))<1e-8);
        assert.ok(Math.abs(club.scale.x-.16)<1e-8);
        for(const dx of [-.008,0,.008])for(const dy of [-.01,0,.01]){
          const x=c.x+dx,y=c.y+dy;
          const a=hitZ(hand,x,y,-2,1),b=hitZ(hand,x,y,2,-1);
          const d=hitZ(club,x,y,-2,1),e=hitZ(club,x,y,2,-1);
          assert.ok(Math.min(b,e)-Math.max(a,d)>.02,'palm and club contact');
        }
      }
      for(const time of [0,3.2,17.9,42]){env.update(time);verify();}
      env.update(80,0,false);verify();
      assert.ok(env.stats.triangles<40000);
      assert.ok(env.stats.movingMeshes<400);
    }finally{env.dispose();}
  });
}
