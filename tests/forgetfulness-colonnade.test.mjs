import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

const id='forgetfulness-seats',origin=PHASE_FIVE_REGIONS[id];
const near=(a,b)=>Math.abs(a-b)<1e-4;
for(const webgl of [true,false]){
  const mode=webgl?'WebGL':'SVG';
  const probe=fn=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const region=env.root.getObjectByName('story-region-'+id);
      const ray=(x,y,z,dy)=>new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+y,origin.z+z),new THREE.Vector3(0,dy,0)).intersectObject(region,true);
      const hit=(hits,y,order,color)=>hits.some(h=>near(h.point.y,origin.y+y)&&h.object.renderOrder===order&&h.object.material.color.getHexString()===color);
      fn(ray,hit);
    }finally{env.dispose();}
  };
  test('Forgetfulness: five full octagonal column bases within supported ground ('+mode+')',()=>probe((ray,hit)=>{
    for(const x of [-20.5,-14,0,14,20.5]){
      for(const [dx,dz] of [[0,0],...Array.from({length:8},(_,i)=>[1.25*Math.sin(i*Math.PI/4),1.25*Math.cos(i*Math.PI/4)])]){
        assert.ok(hit(ray(x+dx,.04,-18+dz,1),.05,0,'5d5b50'),'base bottom '+x+'/'+dx+'/'+dz);
        assert.ok(hit(ray(x+dx,.06,-18+dz,-1),.05,-3.4,'5d5b50'),'host floor '+x+'/'+dx+'/'+dz);
        assert.ok(hit(ray(x+dx,.76,-18+dz,-1),.75,0,'5d5b50'),'base top '+x+'/'+dx+'/'+dz);
      }
      assert.ok(hit(ray(x,18,-18,-1),x===0?17.25:13.25,0,'c8bda5'),'capital height '+x);
    }
  }));
  test('Forgetfulness: lintel bears on all four shorter capitals ('+mode+')',()=>probe((ray,hit)=>{
    for(const x of [-20.5,-14,14,20.5])for(const [dx,dz] of [[0,0],[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]]){
      assert.ok(hit(ray(x+dx,13.24,-18+dz,1),13.25,0,'5d5b50'),'lintel underside '+x);
      assert.ok(hit(ray(x+dx,13.26,-18+dz,-1),13.25,0,'c8bda5'),'capital top '+x);
    }
  }));
  test('Forgetfulness: entry strip is grounded including the unsupported front half ('+mode+')',()=>probe((ray,hit)=>{
    for(const x of [-21.4,-10,0,10,21.4])for(const z of [11.1,12,12.9]){
      assert.ok(hit(ray(x,.04,z,1),.05,-3.2,'c8bda5'),'strip underside '+x+'/'+z);
      assert.ok(hit(ray(x,.06,z,-1),.05,-3.4,'5d5b50'),'host floor '+x+'/'+z);
      assert.ok(hit(ray(x,.6,z,-1),.55,-3.2,'c8bda5'),'strip top '+x+'/'+z);
    }
  }));
}
