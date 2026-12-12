import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

for(const webgl of [true,false])test('Erinyes serpent tube roots enter the real head '+(webgl?'WebGL':'SVG'),()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try {
    for(const time of [0,3.2,17.9,42]){
      env.update(time);env.root.updateMatrixWorld(true);
      for(const name of ['Alecto','Megaera','Tisiphone']){
        const head=env.root.getObjectByName(name+'-at-the-sanctuary-head');
        assert.ok(head);
        const skull=head.children.find(o=>o.isMesh&&o.geometry.type==='OctahedronGeometry');
        assert.ok(skull);
        assert.equal(head.children.filter(o=>o.name.startsWith('erinyes-serpent-')).length,5);
        for(let i=0;i<5;i++){
          const snake=head.getObjectByName('erinyes-serpent-'+i);
          assert.ok(snake?.isMesh);
          assert.equal(snake.geometry.parameters.tubularSegments,9);
          assert.equal(snake.geometry.parameters.radialSegments,4);
          const vertices=snake.geometry.getAttribute('position');
          for(let j=0;j<=4;j++){
            const local=skull.worldToLocal(snake.localToWorld(new THREE.Vector3().fromBufferAttribute(vertices,j)));
            assert.ok(Math.abs(local.x)+Math.abs(local.y)+Math.abs(local.z)<.95,`${name} serpent ${i} ring vertex ${j}`);
          }
        }
      }
    }
  }finally{env.dispose();}
});
