import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { POUR_LIP } from '../src/danaid-pouring-mouth.mjs';

for(const webgl of [true,false])test('five pouring mouths are open and streams descend from their low lips '+(webgl?'WebGL':'SVG'),()=>{
  const parent=new THREE.Scene(),env=createStoryExpansionEnvironments({parent,webgl});
  try{
    for(const time of [0,3,17,42]){
      env.update(time);
      parent.updateMatrixWorld(true);
      for(let i=0;i<5;i++){
        const actor=env.root.getObjectByName('Danaid-water-bearer-'+i),vessel=actor.getObjectByName('vessel');
        const rim=vessel.getObjectByName('pouring-rim'),neck=vessel.getObjectByName('pouring-neck');
        assert.ok(rim?.isMesh&&neck?.isMesh);
        const down=new THREE.Vector3(0,-1,0).transformDirection(vessel.matrixWorld);
        const hit=(x,z)=>new THREE.Raycaster(vessel.localToWorld(new THREE.Vector3(x,1.2,z)),down,0,10).intersectObject(vessel,true)[0];
        const hole=hit(0,0);assert.ok(hole&&vessel.worldToLocal(hole.point.clone()).y<.8,'center ray enters open neck');
        const edge=hit(.2,0);assert.ok(edge&&Math.abs(vessel.worldToLocal(edge.point.clone()).y-1.045)<1e-5,'original lip height remains');
        const flow=env.root.getObjectByName('Danaid-pour-flow-'+i);
        assert.ok(flow?.isMesh);
        const path=flow.geometry.parameters.path;
        const start=flow.localToWorld(path.getPoint(0));
        assert.ok(vessel.worldToLocal(start.clone()).distanceTo(new THREE.Vector3(...POUR_LIP))<1e-5);
        let prior=start.y;
        for(let j=1;j<=200;j++){
          const p=flow.localToWorld(path.getPoint(j/200));
          assert.ok(p.y<=prior+1e-5,'stream must not climb uphill');prior=p.y;
          const q=vessel.worldToLocal(p.clone());
          if(j>=50&&q.y>=0&&q.y<=1.045){
            const outer=q.y<.8?.50:.27;
            assert.ok(Math.hypot(q.x,q.z)>outer+.04,'clear the vessel envelope after leaving the lip');
          }
        }
        assert.ok(Math.abs(prior-env.root.getObjectByName('Danaids-water-bearing').getWorldPosition(new THREE.Vector3()).y-.39)<1e-5,'original receiving height');
      }
    }
    assert.equal(env.stats.representativeDanaids,5);
    assert.ok(env.stats.triangles<40000&&env.stats.movingMeshes<400);
  }finally{env.dispose();}
});
