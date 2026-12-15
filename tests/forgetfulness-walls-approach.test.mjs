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
  test('Forgetfulness: both side walls grounded and top preserved ('+mode+')',()=>probe((ray,hit)=>{
    for(const x of [-22,22])for(const [dx,z] of [[0,-3],[-.6,-14.8],[.6,-14.8],[-.6,8.8],[.6,8.8]]){
      assert.ok(hit(ray(x+dx,.04,z,1),.05,0,'33332f'),'wall underside '+x+'/'+dx+'/'+z);
      assert.ok(hit(ray(x+dx,.06,z,-1),.05,-3.4,'5d5b50'),'host floor '+x+'/'+dx+'/'+z);
      assert.ok(hit(ray(x+dx,5.5,z,-1),5.4,0,'33332f'),'wall crown '+x+'/'+dx+'/'+z);
    }
  }));
  test('Forgetfulness: every approach slab is supported without raising its tread ('+mode+')',()=>probe((ray,hit)=>{
    for(const [start,end,n] of [[[.15,25],[.15,16],4],[[.15,16],[.47,11],3]]){
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,y=start[0]+(end[0]-start[0])*t,z=start[1]+(end[1]-start[1])*t;
        for(const x of [0,-2,2]){
          assert.ok(hit(ray(x,.03,z,1),.04,-3.1,'8d8774'),'paving underside '+z);
          assert.ok(hit(ray(x,.06,z,-1),.05,-3.4,'5d5b50'),'host floor '+z);
          assert.ok(hit(ray(x,.7,z,-1),y+.045,-3.1,'8d8774'),'tread preserved '+z);
        }
      }
    }
  }));
}
