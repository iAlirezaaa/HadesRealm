import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

// A grounded staff needs a physical grip, not a floating hand. Cast through
// actual hand and shaft triangles in actor-local coordinates in both modes.
for (const webgl of [true,false]) {
  test('Tiresias grips his grounded staff '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try {
      const actor=env.root.getObjectByName('Tiresias-with-golden-staff');
      const arm=actor.getObjectByName(actor.name+'-arm--1');
      const hand=arm.children.find(o=>o.isMesh&&o.material.color.getHexString()==='c8bda5');
      const shaft=actor.children.find(o=>o.isMesh&&o.material.color.getHexString()==='b89d60'&&Math.abs(o.scale.x-.055)<1e-8);
      assert.ok(hand&&shaft,'hand and original staff shaft');
      function hitX(object,y,z,x,sign){
        const origin=actor.localToWorld(new THREE.Vector3(x,y,z));
        const direction=new THREE.Vector3(sign,0,0).transformDirection(actor.matrixWorld);
        const hit=new THREE.Raycaster(origin,direction,0,10).intersectObject(object,false)[0];
        assert.ok(hit,'actual hand or shaft surface');
        return actor.worldToLocal(hit.point.clone()).x;
      }
      const verify=()=>{
        env.root.updateMatrixWorld(true);
        const center=actor.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
        for(const dy of [-.02,0,.02])for(const z of [.08,.1,.12]){
          const y=center.y+dy;
          const a=hitX(hand,y,z,-2,1),b=hitX(hand,y,z,2,-1);
          const c=hitX(shaft,y,z,-2,1),d=hitX(shaft,y,z,2,-1);
          const overlap=Math.min(b,d)-Math.max(a,c);
          assert.ok(overlap>.02,'staff and palm contact: '+overlap);
        }
        assert.ok(shaft.position.distanceTo(new THREE.Vector3(-.58,1,.1))<1e-8,'original shaft center');
        assert.ok(Math.abs(shaft.scale.y-2)<1e-8,'original shaft length');
        const foot=actor.localToWorld(new THREE.Vector3(-.58,0,.1));
        const surface=new THREE.Raycaster(foot.clone().add(new THREE.Vector3(0,.1,0)),new THREE.Vector3(0,-1,0),0,.2).intersectObject(env.staticRoot,true)[0];
        assert.ok(surface&&Math.abs(surface.point.y-foot.y)<1e-5,'staff bottom still rests on ritual court');
      };
      for(const time of [0,3.2,17.9,42]){env.update(time);verify();}
      env.update(80,0,false);verify();
      assert.ok(env.stats.triangles<40000);
      assert.ok(env.stats.movingMeshes<400);
    } finally {env.dispose();}
  });
}
