import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
function actual(code){
 const r=code.indexOf("  addRegion('cerberus-gate',"),a=code.indexOf("    box(s, 8.4, 0.65, 3.8",r),b=code.indexOf("    for (const side of [-1, 1]) {",a);
 if(!(r>=0&&a>r&&b>a))throw Error("fixture boundaries");
 const boxes=[];
 new Function("s","M","box","floor",code.slice(a,b))({}, {bone:"bone",light:"light",shade:"shade"},(_,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),.66);
 return {beam:boxes.find(b=>b.m==="bone"),dentils:boxes.filter(b=>b.m==="shade")};
}
function contacts({beam,dentils}){
 if(!beam||!dentils.length)throw Error("missing pieces");
 for(const d of dentils){
  if(Math.abs(beam.z+beam.d/2-(d.z-d.d/2)-.01)>1e-8)throw Error("rear contact");
  if(Math.abs(d.z+d.d/2-(beam.z+beam.d/2)-.07)>1e-8)throw Error("front relief");
  if(Math.abs(d.x-beam.x)+d.w/2>beam.w/2||Math.abs(d.y-beam.y)+d.h/2>beam.h/2)throw Error("outside facade");
 }
}
function rhythm({dentils}){
 if(dentils.length!==10)throw Error("count "+dentils.length);
 for(let i=0;i<10;i++){const d=dentils[i];if(Math.abs(d.x-(-3.6+i*.8))>1e-8||Math.abs(d.x+dentils[9-i].x)>1e-8||Math.abs(d.y-5.49)>1e-8||d.w!==.15||d.h!==.39||d.d!==.08)throw Error("rhythm");}
}
test('Cerberus facade dentils are seated in the lintel with a visible front relief',()=>contacts(actual(source)));
test('Cerberus facade has ten symmetric dentils with the original spacing and dimensions',()=>rhythm(actual(source)));
test('Native facade boxes intersect and the dentil faces remain visible',async()=>{
 const THREE=await import('three');
 const {beam,dentils}=actual(source),mat=new THREE.MeshBasicMaterial();
 const make=b=>{const m=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.d),mat);m.position.set(b.x,b.y,b.z);m.updateMatrixWorld(true);return m;};
 const lintel=make(beam),bounds=new THREE.Box3().setFromObject(lintel),ray=new THREE.Raycaster();
 try{
  for(const d of dentils){
   const mesh=make(d);
   try{
    const box=new THREE.Box3().setFromObject(mesh);
    assert.ok(bounds.intersectsBox(box));
    assert.ok(Math.abs(bounds.max.z-box.min.z-.01)<1e-6);
    for(const dx of [-.04,0,.04]){
     ray.set(new THREE.Vector3(d.x+dx,d.y,d.z+1),new THREE.Vector3(0,0,-1));
     const a=ray.intersectObject(mesh,false)[0],b=ray.intersectObject(lintel,false)[0];
     assert.ok(a&&b&&a.distance<b.distance);
     assert.ok(Math.abs(b.distance-a.distance-.07)<1e-6);
    }
   }finally{mesh.geometry.dispose();}
  }
 }finally{lintel.geometry.dispose();mat.dispose();}
});
