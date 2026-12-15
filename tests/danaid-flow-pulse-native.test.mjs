import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

for(const webgl of [true,false])test('Danaid flow pulse keeps its actual centerline and both endpoints fixed '+(webgl?'WebGL':'SVG'),()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const flows=Array.from({length:5},(_,i)=>env.root.getObjectByName('Danaid-pour-flow-'+i));
    const endpoints=flows.map(flow=>[0,1].map(t=>flow.localToWorld(flow.geometry.parameters.path.getPointAt(t))));
    for(const time of [0,3,17,42,0]){
      env.update(time);
      for(const [i,flow] of flows.entries()){
        assert.deepEqual(flow.scale.toArray(),[1,1,1],'no longitudinal or horizontal shrink');
        const {path,tubularSegments,radialSegments,radius}=flow.geometry.parameters;
        const pos=flow.geometry.getAttribute('position'),stride=radialSegments+1;
        const factor=.985+.015*(.5+.5*Math.sin(time*.7+i));
        for(let ring=0;ring<=tubularSegments;ring++){
          const c=path.getPointAt(ring/tubularSegments);
          const a=new THREE.Vector3().fromBufferAttribute(pos,ring*stride);
          const b=new THREE.Vector3().fromBufferAttribute(pos,ring*stride+radialSegments/2);
          assert.ok(a.clone().add(b).multiplyScalar(.5).distanceTo(c)<1e-5);
          assert.ok(Math.abs(a.distanceTo(c)-radius*factor)<1e-5);
        }
        for(const t of [0,1])assert.ok(flow.localToWorld(path.getPointAt(t)).distanceTo(endpoints[i][t])<1e-5);
      }
    }
    const frozen=flows.map(f=>f.geometry.getAttribute('position').array.slice());
    env.update(99,0,false);
    for(const [i,flow] of flows.entries())assert.deepEqual(flow.geometry.getAttribute('position').array,frozen[i]);
  }finally{env.dispose();}
});
