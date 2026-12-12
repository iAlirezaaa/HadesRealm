import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

for (const webgl of [true,false]) {
  test('Psyche coffer lock joins its actual case '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try {
      const coffer=env.root.getObjectByName('Psyche-closed-coffer');
      assert.ok(coffer);
      const body=coffer.getObjectByName('Psyche-coffer-case');
      const lock=coffer.getObjectByName('Psyche-coffer-lock');
      assert.ok(body?.isMesh && lock?.isMesh);
      function hit(mesh,x,y,z,sign){
        const origin=coffer.localToWorld(new THREE.Vector3(x,y,z));
        const dir=new THREE.Vector3(0,0,sign).transformDirection(coffer.matrixWorld);
        const result=new THREE.Raycaster(origin,dir).intersectObject(mesh,false)[0];
        assert.ok(result,'actual box surface');
        return coffer.worldToLocal(result.point.clone()).z;
      }
      for(const t of [0,3.2,17.9,42]){
        env.update(t);env.root.updateMatrixWorld(true);
        for(const x of [-.03,0,.03]) for(const y of [.25,.29,.33]){
          const rear=hit(lock,x,y,-2,1),front=hit(body,x,y,2,-1);
          assert.ok(front-rear>=.01,'lock must have positive physical overlap');
          assert.ok(Math.abs(hit(lock,x,y,2,-1)-.275)<1e-6,'preserve visible face');
        }
      }
    }finally{env.dispose();}
  });
}
