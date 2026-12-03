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
for(const webgl of [true,false])test('Cerberus has four grounded paws on the actual upper landing ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=gateFixture(webgl);
  try{
    const {gate,world,animations}=env;
    const dog=gate.moving.getObjectByName('three-headed-cerberus');assert.ok(dog);
    const paws=dog.children.filter(o=>/^cerberus-paw-[1-4]$/.test(o.name));
    assert.equal(paws.length,4);
    const floorY=gate.y+3*.22*gate.scale;
    const halfDepth=(5.3-2*.32)*gate.scale/2;
    const halfWidth=(10.1-2*.32)*gate.scale/2;
    const down=new THREE.Vector3(0,-1,0);
    function support(paw){
      const position=paw.geometry.getAttribute('position');
      let low=Infinity;const vertices=[];
      for(let i=0;i<position.count;i++){
        const p=paw.localToWorld(new THREE.Vector3().fromBufferAttribute(position,i));
        vertices.push(p);low=Math.min(low,p.y);
      }
      return vertices.filter(p=>Math.abs(p.y-low)<1e-5).map(p=>{
        const ray=new THREE.Raycaster(p.clone().add(new THREE.Vector3(0,.25,0)),down,0,.5);
        const hit=ray.intersectObject(gate.statics,true)[0];
        return {point:p,hit};
      });
    }
    world.updateMatrixWorld(true);
    // Negative control: the identical model at its former position.
    const corrected=dog.position.clone();dog.position.set(.35,.66+.1,3.15);world.updateMatrixWorld(true);
    assert.ok(paws.filter(paw=>support(paw).every(p=>!p.hit)).length>=2,'former front paws must reproduce missing support');
    dog.position.copy(corrected);
    for(const time of [0,25,100]){
      animations.forEach(update=>update(time));world.updateMatrixWorld(true);
      for(const paw of paws){
        const bounds=new THREE.Box3().setFromObject(paw,true);
        assert.ok(bounds.min.x>gate.x-halfWidth&&bounds.max.x<gate.x+halfWidth);
        assert.ok(bounds.min.z>gate.z-halfDepth&&bounds.max.z<gate.z+halfDepth,'whole footprint must be on the upper step');
        for(const {point,hit}of support(paw)){
          assert.ok(hit,'a lowest actual paw vertex must contact a physical floor mesh');
          assert.ok(Math.abs(hit.point.y-floorY)<1e-4,'support must be the upper landing');
          assert.ok(Math.abs(hit.point.y-point.y-.005*gate.scale)<1e-4,'only intended contact overlap, not floating or sunk');
        }
      }
    }
  }finally{env.dispose();}
});
