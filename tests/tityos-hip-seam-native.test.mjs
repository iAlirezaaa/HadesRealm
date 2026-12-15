import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { tityosThighLayout } from '../src/tityos-thigh-layout.mjs';

test('Tityos thigh extension preserves knee, radius and axis',()=>{
  for(const side of [-1,1]){
    const {from,to,radius}=tityosThighLayout(side);
    const hip=[5,3.2,-2+side*1.2];
    assert.deepEqual(to,[12,2.9,-2+side*2.4]);
    assert.equal(radius,1.05);
    const h=new THREE.Vector3(...hip),f=new THREE.Vector3(...from),k=new THREE.Vector3(...to);
    assert.ok(Math.abs(f.distanceTo(h)-.30)<1e-12);
    assert.ok(f.clone().sub(h).normalize().dot(k.clone().sub(h).normalize())<-.999999999);
  }
  assert.throws(()=>tityosThighLayout(0),RangeError);
});

for(const webgl of [true,false])test('Tityos inner hip seams have continuous garment surfaces ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const p=PHASE_FIVE_REGIONS['tityos-rock'];
    const land=env.root.getObjectByName('story-region-tityos-rock');
    assert.ok(land);
    env.root.updateMatrixWorld(true);
    const garment=[];
    land.traverse(o=>{if(o.isMesh&&o.material.color.getHexString()==='3c3b40')garment.push(o);});
    assert.ok(garment.length);
    // These twelve probes lie outside the original torso and thigh projected
    // octagons. The corrected inner hip surfaces must cover them, not the bed.
    for(const side of [-1,1])for(const x of [5.075,5.1])for(const inset of [.8,.85,.9]){
      const z=-2+side*(1.2-inset);
      const ray=new THREE.Raycaster(new THREE.Vector3(p.x+x,p.y+9,p.z+z),new THREE.Vector3(0,-1,0));
      const hit=ray.intersectObjects(garment,false)[0];
      assert.ok(hit,'inner hip seam '+[side,x,inset].join(','));
      assert.ok(hit.point.y-p.y>3.5&&hit.point.y-p.y<3.9,'garment above bed, at original thigh height');
    }
    assert.equal(env.stats.vultures,2);
  }finally{env.dispose();}
});
