import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

const id='erinyes-sanctuary',origin=PHASE_FIVE_REGIONS[id];
const near=(a,b)=>Math.abs(a-b)<1e-4;
for(const webgl of [true,false])test('Erinyes colonnade: all seven bases supported ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const region=env.root.getObjectByName('story-region-'+id);
    const ray=(x,y,z,dy)=>new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+y,origin.z+z),new THREE.Vector3(0,dy,0)).intersectObject(region,true);
    const hit=(hits,y,order,color)=>hits.some(h=>near(h.point.y,origin.y+y)&&h.object.renderOrder===order&&h.object.material.color.getHexString()===color);
    for(let i=0;i<7;i++){
      const a=Math.PI*(1.07+i*.145),x=Math.cos(a)*24,z=Math.sin(a)*23;
      // Center and four points within the octagonal base. The foundation
      // must reach the real floor and the full underside of the old base.
      for(const [dx,dz] of [[0,0],[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]]){
        assert.ok(hit(ray(x+dx,.04,z+dz,1),.05,-3.2,'5d5b50'),'foundation bottom '+i);
        assert.ok(hit(ray(x+dx,1.71,z+dz,-1),1.7,-3.2,'5d5b50'),'foundation top '+i);
        assert.ok(hit(ray(x+dx,1.69,z+dz,1),1.7,0,'5d5b50'),'original base underside '+i);
        assert.ok(hit(ray(x+dx,2.06,z+dz,-1),2.05,0,'5d5b50'),'original base top '+i);
        assert.ok(hit(ray(x+dx,.06,z+dz,-1),.05,-3.4,'5d5b50'),'host terrain '+i);
      }
      assert.ok(hit(ray(x,1.7+17+i%3*4+1,z,-1),1.7+17+i%3*4+.85,0,'c8bda5'),'crown height '+i);
    }
  }finally{env.dispose();}
});
