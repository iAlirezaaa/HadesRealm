import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

// Probe the actual left hand and shield surfaces in actor-local coordinates.
// A short physical grip must overlap both volumes throughout the idle cycle.
for(const webgl of [true,false]){
  test('Warrior shield grips join the resting hands '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try {
      for(const time of [0,3.2,17.9,42]){
        env.update(time);
        env.root.updateMatrixWorld(true);
        for(let i=0;i<3;i++){
          const actor=env.root.getObjectByName('warrior-veteran-'+i);
          const arm=actor.getObjectByName(actor.name+'-arm--1');
          const hand=arm.children.find(o=>o.isMesh&&o.material.color.getHexString()==='c8bda5');
          const shield=actor.children.find(o=>o.isMesh&&o.material.color.getHexString()==='87744f'&&Math.abs(o.scale.x-.39)<1e-8);
          const grip=actor.getObjectByName('warrior-shield-grip-'+i);
          const label=actor.name+' at '+time;
          assert.ok(hand&&shield,label+' hand and shield');
          const hitZ=(object,from,direction)=>{
            const origin=actor.localToWorld(new THREE.Vector3(-.37,.62,from));
            const dir=new THREE.Vector3(0,0,direction).transformDirection(actor.matrixWorld);
            const hit=new THREE.Raycaster(origin,dir,0,10).intersectObject(object,false)[0];
            assert.ok(hit,label+' surface hit');
            return actor.worldToLocal(hit.point.clone()).z;
          };
          const handFront=hitZ(hand,1,-1),shieldBack=hitZ(shield,-1,1);
          assert.ok(Math.abs(shield.position.z-.23)<1e-8,label+' unchanged visible shield');
          assert.ok(grip?.isMesh,label+' missing physical grip; gap '+(shieldBack-handFront));
          const gripBack=hitZ(grip,-1,1),gripFront=hitZ(grip,1,-1);
          assert.ok(handFront-gripBack>.015,label+' grip overlaps hand');
          assert.ok(gripFront-shieldBack>.015,label+' grip overlaps shield');
          assert.ok(gripFront-gripBack<.12,label+' bounded grip length');
          assert.ok(Math.abs(grip.scale.x-.035)<1e-8,label+' bounded grip radius');
        }
      }
      assert.ok(env.stats.triangles<40000);
      assert.ok(env.stats.movingMeshes<400);
    } finally {env.dispose();}
  });
}
