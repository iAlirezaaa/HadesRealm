import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
for(const webgl of [true,false])test('Forgetfulness seats have a direct stone load path to their original plinths '+(webgl?'WebGL':'SVG'),()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    env.root.updateMatrixWorld(true);
    const region=env.root.getObjectByName('story-region-forgetfulness-seats');
    for(const name of ['Theseus-vacated-seat','Pirithous-bound-seat']){
      const chair=region.getObjectByName(name);
      assert.ok(chair,name);
      function hit(x,y,z,dy){
        const origin=chair.localToWorld(new THREE.Vector3(x,y,z));
        const direction=new THREE.Vector3(0,dy,0).transformDirection(chair.matrixWorld);
        return new THREE.Raycaster(origin,direction).intersectObject(region,true).filter(h=>h.object.material.color.getHexString()==='5d5b50').map(h=>chair.worldToLocal(h.point.clone()).y);
      }
      for(const x of [-.7,0,.7])for(const z of [-.21,.2875,.78]){
        assert.ok(hit(x,.42,z,1).some(y=>near(y,.43)),name+' pedestal bottom overlaps original plinth');
        assert.ok(hit(x,.78,z,-1).some(y=>near(y,.77)),name+' pedestal top overlaps original seat');
        assert.ok(hit(x,.50,z,-1).some(y=>near(y,.45)),name+' original plinth top');
      }
      const origin=chair.localToWorld(new THREE.Vector3(0,.60,1.25));
      const direction=new THREE.Vector3(0,0,-1).transformDirection(chair.matrixWorld);
      const front=new THREE.Raycaster(origin,direction).intersectObject(region,true)[0];
      assert.ok(front&&front.object.material.color.getHexString()==='5d5b50');
      assert.ok(near(chair.worldToLocal(front.point.clone()).z,.9875),name+' recessed pedestal front');
      const seatOrigin=chair.localToWorld(new THREE.Vector3(0,1.6,.2875));
      const seatHit=new THREE.Raycaster(seatOrigin,new THREE.Vector3(0,-1,0).transformDirection(chair.matrixWorld)).intersectObject(region,true)[0];
      assert.ok(seatHit&&near(chair.worldToLocal(seatHit.point.clone()).y,1.35),name+' original seat top');
    }
  }finally{env.dispose();}
});
