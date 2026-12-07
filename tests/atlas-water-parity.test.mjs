import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ATLAS_WATER_BODIES, AVERNUS_GROUND_OUTLINE, AVERNUS_LAKE_OUTLINE, TERRAIN_APRONS } from '../src/world-geography.js';
import { ACHEROUSIA_LAKE } from '../src/phase-four-layout.js';
import { createMemoryEnvironments } from '../src/memory-environments.js';
import { createBoundaryEnvironments } from '../src/boundary-environments.js';
import { createBlessedEnvironments } from '../src/blessed-environments.js';

const key=([x,z])=>[x,z].map(v=>Math.round(v*1e4)/1e4).join('/');
const vertexSet=points=>[...new Set(points.map(key))].sort();
function nativePlaneVertices(root,outline,y,order=null){
  const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
  const bounds=[Math.min(...xs)-.001,Math.max(...xs)+.001,Math.min(...zs)-.001,Math.max(...zs)+.001],out=[];
  root.updateMatrixWorld(true);
  root.traverse(object=>{
    if(!object.isMesh||(order!==null&&object.renderOrder!==order))return;
    const position=object.geometry.getAttribute('position'),index=object.geometry.index,count=index?.count??position.count;
    for(let i=0;i<count;i+=3){
      const vertices=[0,1,2].map(n=>new THREE.Vector3().fromBufferAttribute(position,index?index.getX(i+n):i+n).applyMatrix4(object.matrixWorld));
      if(vertices.every(p=>Math.abs(p.y-y)<.0001&&p.x>=bounds[0]&&p.x<=bounds[1]&&p.z>=bounds[2]&&p.z<=bounds[3]))out.push(...vertices.map(p=>[p.x,p.z]));
    }
  });
  return vertexSet(out);
}

test('atlas lakes and coastal seas use the exact native water vertices',()=>{
  const scene=new THREE.Scene(),environments=[createMemoryEnvironments,createBoundaryEnvironments,createBlessedEnvironments].map(create=>create({parent:scene,webgl:false}));
  try{
    assert.equal(ATLAS_WATER_BODIES.length,4);
    assert.equal(ATLAS_WATER_BODIES.find(body=>body.id==='acherousia-lake').outline,ACHEROUSIA_LAKE.outline);
    for(const body of ATLAS_WATER_BODIES){
      assert.ok(['sea','lake'].includes(body.kind));
      assert.deepEqual(nativePlaneVertices(scene,body.outline,body.waterY),vertexSet(body.outline),body.id+' atlas/native shoreline mismatch');
    }
  }finally{environments.forEach(environment=>environment.dispose());}
});

test('Avernus relief reaches the forty-vertex native floor rather than an approximate ellipse',()=>{
  const scene=new THREE.Scene(),environment=createBoundaryEnvironments({parent:scene,webgl:false});
  try{
    const apron=TERRAIN_APRONS.find(a=>a.id==='avernus-foothills');
    assert.equal(apron.outline,AVERNUS_GROUND_OUTLINE);assert.equal(apron.outline.length,40);
    assert.deepEqual(nativePlaneVertices(scene,apron.outline,apron.top,-3.2),vertexSet([...AVERNUS_GROUND_OUTLINE,...AVERNUS_LAKE_OUTLINE]));
  }finally{environment.dispose();}
});
