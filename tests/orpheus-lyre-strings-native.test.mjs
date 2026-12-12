import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createStoryExpansionEnvironments} from '../src/story-expansion-environments.js';

for(const webgl of [true,false]){
  test('all ascent lyre strings meet the real faceted soundbox '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const lyre=env.root.getObjectByName('ascent-lyre');
      assert.ok(lyre);
      const soundbox=lyre.getObjectByName('ascent-lyre-soundbox');
      assert.ok(soundbox?.isMesh);
      for(const t of [0,3.2,17.9,42]){
        env.update(t);env.root.updateMatrixWorld(true);
        for(let i=0;i<7;i++){
          const string=lyre.getObjectByName('ascent-lyre-string-'+i);
          assert.ok(string?.isMesh);
          const bottom=lyre.worldToLocal(string.localToWorld(new THREE.Vector3(0,-.5,0)));
          const top=lyre.worldToLocal(string.localToWorld(new THREE.Vector3(0,.5,0)));
          const x=-.22+i*.073;
          assert.ok(Math.abs(bottom.x-x)<1e-6 && Math.abs(bottom.z-.02)<1e-6);
          assert.ok(Math.abs(top.y-.68)<1e-6);
          for(const dx of [-.002,0,.002]){
            const origin=lyre.localToWorld(new THREE.Vector3(x+dx,.5,.02));
            const dir=new THREE.Vector3(0,-1,0).transformDirection(lyre.matrixWorld);
            const hit=new THREE.Raycaster(origin,dir).intersectObject(soundbox,false)[0];
            assert.ok(hit,'soundbox upper face');
            assert.ok(lyre.worldToLocal(hit.point.clone()).y-bottom.y>.01,'string lower cap must enter soundbox');
          }
        }
      }
    }finally{env.dispose();}
  });
}
