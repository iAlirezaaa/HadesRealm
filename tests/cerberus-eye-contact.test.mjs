import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REGIONS } from '../src/world-layout.js';

// Execute actual production geometry, helpers and gate builder, without DOM.
function gateFixture(webgl) {
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  function block(a,b) {
    const start=source.indexOf(a),end=source.indexOf(b,start+1);
    assert.ok(start>=0&&end>start,'production gate extraction boundary');
    return source.slice(start,end);
  }
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const world=new THREE.Group(),animations=[],materials=new Set();
  const scope={THREE,mergeGeometries,REGIONS,webgl,world,animations,materials,occluders:[],motionRoots:[],hitTargets:[]};
  const run=new Function('scope','const {'+Object.keys(scope).join(',')+'}=scope;\n'+palette+'\n'
    +block('  function mat(','  const world =')
    +block('  const regionGroups =','  function poplar(')
    +block("  addRegion('cerberus-gate',","  addRegion('judgement',")
    +"\nreturn regionGroups.get('cerberus-gate');");
  const gate=run(scope);
  return {world,gate,animations,dispose(){
    const resources=new Set(materials);
    world.traverse(object=>{if(object.geometry)resources.add(object.geometry);});
    resources.forEach(resource=>resource.dispose());
  }};
}

// Raycast every baked eye vertex back onto the dark skull in the actual
// animated gate scene. The reference plane is a negative control.
for (const webgl of [true,false]) test('All six Cerberus eyes follow the real skull facets ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=gateFixture(webgl);
  try {
    const {gate,world,animations}=env;
    const dog=gate.moving.getObjectByName('three-headed-cerberus');
    const heads=dog.children.filter(o=>/^cerberus-head-[0-2]$/.test(o.name));
    assert.equal(heads.length,3);
    for(const time of [0,25,100]) {
      animations.forEach(update=>update(time));world.updateMatrixWorld(true);
      for(const head of heads){
        const eyeMeshes=head.children.filter(o=>o.isMesh&&o.material.isMeshBasicMaterial&&o.material.color.getHexString()==='e6d9c7');
        const darkMeshes=head.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='282724');
        assert.equal(eyeMeshes.length,1,'preserve per-material batching');
        assert.ok(darkMeshes.length);
        const eye=eyeMeshes[0],pos=eye.geometry.getAttribute('position');
        assert.equal(pos.count,30,'two five-triangle eyes');
        const direction=new THREE.Vector3(0,0,-1).transformDirection(head.matrixWorld);
        function gap(point) {
          const origin=head.localToWorld(point.clone().add(new THREE.Vector3(0,0,.04)));
          const hit=new THREE.Raycaster(origin,direction).intersectObjects(darkMeshes,false)[0];
          assert.ok(hit,'a real dark skull triangle supports the eye');
          return point.z-head.worldToLocal(hit.point.clone()).z;
        }
        for(const side of [-1,1])assert.ok(gap(new THREE.Vector3(side*.272,.37,.61))>.06,'former eye plane floats');
        let left=0,right=0;
        for(let i=0;i<pos.count;i++){
          const p=head.worldToLocal(eye.localToWorld(new THREE.Vector3().fromBufferAttribute(pos,i)));
          const d=gap(p);
          assert.ok(d>.003&&d<.012,'eye stays just above the supporting facet: '+d);
          if(p.x<0)left++;else right++;
        }
        assert.equal(left,15);assert.equal(right,15);
      }
    }
  } finally {env.dispose();}
});
