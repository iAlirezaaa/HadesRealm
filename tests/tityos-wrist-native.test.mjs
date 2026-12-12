import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

for(const webgl of [true,false]){
  test('both Tityos wrists have continuous skin through the former gap '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const p=PHASE_FIVE_REGIONS['tityos-rock'];
      const land=env.root.getObjectByName('story-region-tityos-rock');
      assert.ok(land);
      env.root.updateMatrixWorld(true);
      const skin=[];
      land.traverse(o=>{if(o.isMesh&&o.material.color.getHexString()==='c8bda5')skin.push(o);});
      assert.ok(skin.length);
      for(const side of [-1,1])for(const x of [6.03,6.04,6.05,6.2]){
        const ray=new THREE.Raycaster(new THREE.Vector3(p.x+x,p.y+3.6,p.z-2+side*6.2),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObjects(skin,false)[0];
        assert.ok(hit,'actual batched skin must span the former wrist gap');
        assert.ok(hit.point.y-p.y>2.8&&hit.point.y-p.y<3.5);
      }
      assert.equal(env.stats.vultures,2);
      assert.ok(env.stats.triangles<40000);
      assert.ok(env.stats.staticMeshes<100);
    }finally{env.dispose();}
  });
}
