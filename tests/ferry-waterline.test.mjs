import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RIVER, riverCenterZ } from '../src/world-layout.js';
import { acheronSurfaceY, acheronHalfWidth } from '../src/world-geography.js';
import { ferryPose, ambientSeconds } from '../src/living-clock.js';

// Exercise the actual batched hull and actual motion function, not a mock boat.
function fixture(webgl) {
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const block=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start+1);assert.ok(start>=0&&end>start,'production extraction boundary');return source.slice(start,end);};
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const scene=new THREE.Scene(),materials=new Set();
  const scope={THREE,mergeGeometries,webgl,scene,materials,motionRoots:[],waterY:RIVER.waterY,riverZ:riverCenterZ,ferryPose,ambientSeconds};
  const run=new Function('scope','const {'+Object.keys(scope).join(',')+'}=scope;\n'+palette+'\n'
    +block('  function mat(','  const world =')
    +block('  const boat = new THREE.Group();','  const shadeMaterial =')
    +"\nreturn {boat,oar,updateFerry,hull:boat.children.find(o=>o.isMesh&&o.material===M.wood)};");
  const result=run(scope);
  assert.ok(result.hull,'actual batched hull');
  return {...result,dispose(){scene.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());}};
}
const base=Date.UTC(2026,11,3);
for(const webgl of [true,false])test('Charon hull straddles the water surface throughout both crossing directions ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,hull,updateFerry}=env,points=hull.geometry.getAttribute('position');
    const samples=[20,45,90,115,145].map(s=>base+s*1000);
    for(const day of [-1,0,1])for(let s=0;s<180;s+=.5)samples.push(base+day*86400000+s*1000);
    function measure(){
      boat.updateMatrixWorld(true);let low=Infinity,high=-Infinity,maxBank=-Infinity;
      for(let i=0;i<points.count;i++){
        const p=hull.localToWorld(new THREE.Vector3().fromBufferAttribute(points,i));
        const clearance=p.y-acheronSurfaceY(p.x);
        low=Math.min(low,clearance);high=Math.max(high,clearance);
        maxBank=Math.max(maxBank,Math.abs(p.z-riverCenterZ(p.x))-acheronHalfWidth(p.x));
      }
      assert.ok(points.count>0&&[low,high,maxBank].every(Number.isFinite),'non-empty finite hull vertex measurements');
      return {low,high,maxBank};
    }
    let oldGap=false;
    for(const stamp of samples){
      updateFerry(stamp);const {low,high,maxBank}=measure();
      assert.ok(low<-.01,'the actual hull must penetrate the water, never float above it: '+stamp+' '+low);
      assert.ok(high>.10,'upper hull must remain above water: '+stamp+' '+high);
      assert.ok(maxBank<0,'actual hull must remain inside the river banks: '+stamp+' '+maxBank);
      // Reproduce the old +0.14 root elevation without changing any motion.
      boat.position.y+=.24;const old=measure();oldGap||=old.low>0;
    }
    assert.ok(oldGap,'old height must reproduce a physical floating hull');
  }finally{env.dispose();}
});
