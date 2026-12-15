import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

for (const webgl of [true,false]) {
  test('Odysseus holds the sword above its guard '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try {
      const actor=env.root.getObjectByName('Odysseus-at-the-recess');
      const arm=actor.getObjectByName(actor.name+'-arm-1');
      const hand=arm.children.find(o=>o.isMesh&&o.material.color.getHexString()==='c8bda5');
      const shaft=actor.getObjectByName('Odysseus-recess-sword-shaft');
      const guard=actor.getObjectByName('Odysseus-recess-sword-guard');
      assert.ok(hand&&shaft&&guard);
      function hitX(object,y,z,x,sign){
        const origin=actor.localToWorld(new THREE.Vector3(x,y,z));
        const direction=new THREE.Vector3(sign,0,0).transformDirection(actor.matrixWorld);
        const hit=new THREE.Raycaster(origin,direction,0,10).intersectObject(object,false)[0];
        assert.ok(hit,'actual hand or shaft surface');
        return actor.worldToLocal(hit.point.clone()).x;
      }
      function verify(){
        env.root.updateMatrixWorld(true);
        const c=actor.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
        assert.ok(c.y>guard.position.y+.045 && c.y<1.05);
        assert.ok(Math.abs(c.distanceTo(arm.position)-Math.hypot(.07,.49,.08))<1e-7);
        for(const dy of [-.01,0,.01])for(const dz of [-.01,0,.01]){
          const y=c.y+dy,z=c.z+dz;
          const a=hitX(hand,y,z,-2,1),b=hitX(hand,y,z,2,-1);
          const d=hitX(shaft,y,z,-2,1),e=hitX(shaft,y,z,2,-1);
          assert.ok(Math.min(b,e)-Math.max(a,d)>.02,'palm and shaft contact');
        }
        assert.ok(Math.abs(shaft.scale.y-.95)<1e-8);
        assert.ok(Math.abs(guard.scale.y-.36)<1e-8);
      }
      for(const time of [0,3.2,17.9,42]){env.update(time);verify();}
      env.update(80,0,false);verify();
      assert.ok(env.stats.triangles<40000);
      assert.ok(env.stats.movingMeshes<400);
    } finally {env.dispose();}
  });
}
