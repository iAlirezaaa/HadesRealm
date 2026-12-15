import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

for(const webgl of [true,false])test('Danaid collecting water rests on the actual stone plinth '+(webgl?'WebGL':'SVG'),()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try {
    env.root.updateMatrixWorld(true);
    const land=env.root.getObjectByName('story-region-danaid-court');
    const cistern=land.getObjectByName('Danaids-perforated-vessel');
    assert.ok(cistern);
    function hit(color,x,z,y,sign){
      const meshes=land.children.filter(o=>o.isMesh&&o.material.color?.getHexString()===color);
      assert.ok(meshes.length,`missing material ${color}`);
      const origin=cistern.localToWorld(new THREE.Vector3(x,y,z));
      const direction=new THREE.Vector3(0,sign,0).transformDirection(cistern.matrixWorld);
      const first=new THREE.Raycaster(origin,direction).intersectObjects(meshes,false)[0];
      assert.ok(first,`missing surface ${color}`);
      return cistern.worldToLocal(first.point.clone()).y;
    }
    for(const [x,z] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
      const stoneTop=hit('5d5b50',x,z,.5,-1);
      const waterTop=hit('536e68',x,z,.5,-1);
      const waterBottom=hit('536e68',x,z,.15,1);
      assert.ok(Math.abs(stoneTop-.25)<1e-5);
      assert.ok(Math.abs(waterTop-.36)<1e-5,'keep drain target');
      assert.ok(stoneTop-waterBottom>=.005 && stoneTop-waterBottom<=.02,'water must overlap the plinth');
    }
  }finally{env.dispose();}
});
