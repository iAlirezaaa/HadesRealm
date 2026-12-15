import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

for(const webgl of [true,false])test('Tityos outer knee seams retain garment coverage ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const p=PHASE_FIVE_REGIONS['tityos-rock'];
    const land=env.root.getObjectByName('story-region-tityos-rock');
    assert.ok(land);
    env.root.updateMatrixWorld(true);
    const garment=[];
    land.traverse(o=>{if(o.isMesh&&o.material.color.getHexString()==='3c3b40')garment.push(o);});
    assert.ok(garment.length);
    // These probes were outside both original projected octagonal cylinders.
    for(const side of [-1,1])for(const [x,offset] of [[11.925,.64],[11.93,.63],[11.93,.64]]){
      const z=-2+side*(2.4+offset);
      const ray=new THREE.Raycaster(new THREE.Vector3(p.x+x,p.y+9,p.z+z),new THREE.Vector3(0,-1,0));
      const hit=ray.intersectObjects(garment,false)[0];
      assert.ok(hit,'outer knee seam '+[side,x,offset].join(','));
      assert.ok(hit.point.y-p.y>3.05&&hit.point.y-p.y<3.4,'garment above bed at knee height');
    }
    assert.equal(env.stats.vultures,2);
  }finally{env.dispose();}
});
