import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

for(const webgl of [true,false]){
  test('Tityos head and torso have a continuous neck above the bed '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const p=PHASE_FIVE_REGIONS['tityos-rock'];
      const land=env.root.getObjectByName('story-region-tityos-rock');
      assert.ok(land);
      env.root.updateMatrixWorld(true);
      // The bed alone is below y=3.8; these samples are in the former
      // gap, outside both the unchanged head and torso X bounds.
      for(const x of [-9.5,-9,-8.5])for(const z of [-2.2,-2,-1.8]){
        const ray=new THREE.Raycaster(new THREE.Vector3(p.x+x,p.y+9,p.z+z),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObject(land,true)[0];
        assert.ok(hit,'neck must cover the gap');
        assert.equal(hit.object.material.color.getHexString(),'c8bda5','skin rather than the rock bed');
        assert.ok(hit.point.y-p.y>4.5&&hit.point.y-p.y<5.3,'neck surface must sit above the bed and below the head');
      }
      assert.ok(env.anchors['Tityos-recumbent']);
      assert.equal(env.stats.vultures,2);
      assert.ok(env.stats.triangles<40000);
      assert.ok(env.stats.staticMeshes<100);
    }finally{env.dispose();}
  });
}
