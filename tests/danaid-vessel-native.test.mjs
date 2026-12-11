import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

for(const webgl of [true,false])test('Danaid vessel seals wall joints but keeps mouth and drain openings '+(webgl?'WebGL':'SVG'),()=>{
  const parent=new THREE.Group();
  const env=createStoryExpansionEnvironments({parent,webgl});
  try{
    parent.updateMatrixWorld(true);
    const p=PHASE_FIVE_REGIONS['danaid-court'];
    const center=new THREE.Vector3(p.x,p.y+.05,p.z-3);
    for(let i=0;i<12;i++){
      const seam=(i+.5)*Math.PI/6;
      for(const delta of [-.001,.001]){
        const angle=seam+delta;
        const dir=new THREE.Vector3(Math.sin(angle),0,Math.cos(angle));
        const origin=center.clone().addScaledVector(dir,5);origin.y+=1.8;
        const hit=new THREE.Raycaster(origin,dir.clone().negate(),0,1.2).intersectObject(env.staticRoot,true)[0];
        const expected=5-4.24/Math.cos(Math.PI/12-Math.abs(delta));
        assert.ok(hit&&Math.abs(hit.distance-expected)<.001,`wall seam ${i} / ${delta} leaks or shifts`);
      }
      const dir=new THREE.Vector3(Math.sin(seam),0,Math.cos(seam));
      const origin=center.clone().addScaledVector(dir,4.8);origin.y+=.45;
      const hits=new THREE.Raycaster(origin,dir.clone().negate(),0,1).intersectObject(env.staticRoot,true);
      assert.equal(hits.length,0,`drain opening ${i} was closed`);
    }
    const mouth=center.clone();mouth.y+=4.4;
    const water=new THREE.Raycaster(mouth,new THREE.Vector3(0,-1,0)).intersectObject(env.staticRoot,true)[0];
    assert.ok(water&&Math.abs(water.point.y-(center.y+.36))<.001,'the open mouth must reveal the original water surface');
  }finally{env.dispose();}
});
