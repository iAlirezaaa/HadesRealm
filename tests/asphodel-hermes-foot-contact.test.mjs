import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../src/shades-landscape.js', import.meta.url), 'utf8');

function fixture(){
  const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};
  const arrays=[], feet=[], updates=[];
  const THREE={
    BufferGeometry:class{setAttribute(name,value){assert.equal(name,'position');this.array=value.array;}computeVertexNormals(){}},
    Float32BufferAttribute:class{constructor(v,size){assert.equal(size,3);this.array=Float32Array.from(v);}}
  };
  const guide={position:{set(x,y,z){Object.assign(this,{x,y,z});}}};
  const hermes={rotation:{}}, guideHead={rotation:{}}, guideArm={rotation:{}};
  const M={path:1,soil:2,cloth:3,bone:4,bark:5,gold:6}, G={robe:1,leaf:2};
  new Function('THREE','M','own','mesh','meadowPaths',
    slice('  function path(', '  // One low stalk')+'\n'+slice('  const westPath =','  const rnd ='))(
    THREE,M,g=>g,(_,g)=>arrays.push(g.array),{});
  new Function('moving','group','mesh','box','cylinder','G','M','updates','guideHead','guideArm',
    slice("  const guide = moving(", '  const guideHead =')+'\n'+slice('  updates.push(time => {','  function shade('))(
    ()=>guide,()=>hermes,()=>({rotation:{}}),
    (p,w,h,d,m,x,y,z)=>{if(m===M.bark)feet.push({w,h,d,x,y,z});return {rotation:{}};},
    ()=>{},G,M,updates,guideHead,guideArm);
  return {arrays,feet,guide,hermes,updates};
}
function support(x,z,arr){
  for(let i=0;i<arr.length;i+=9){
    const t=[i,i+3,i+6].map(k=>[arr[k],arr[k+2]]);
    const sides=t.map((a,j)=>{const b=t[(j+1)%3];return (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);});
    if(sides.every(v=>v>=-1e-8)||sides.every(v=>v<=1e-8))return arr[i+1];
  }
  return -Infinity;
}
test('Hermes sandals contact the actual meadow ribbon triangles throughout his idle rotation',()=>{
  const {arrays,feet,guide,hermes,updates}=fixture();
  assert.equal(arrays.length,2);assert.equal(feet.length,2);assert.equal(updates.length,1);
  let probes=0;
  for(let i=0;i<=100;i++){
    updates[0](i/100*2*Math.PI/.19);
    const angle=hermes.rotation.y;
    for(const f of feet)for(const dx of [-f.w/2,0,f.w/2])for(const dz of [-f.d/2,0,f.d/2]){
      const x=f.x+dx,z=f.z+dz;
      const wx=guide.position.x+Math.cos(angle)*x+Math.sin(angle)*z;
      const wz=guide.position.z-Math.sin(angle)*x+Math.cos(angle)*z;
      const west=support(wx,wz,arrays[0]),north=support(wx,wz,arrays[1]);
      assert.ok(Number.isFinite(west),'sole must remain over west ribbon');
      const gap=guide.position.y+f.y-f.h/2-Math.max(west,north);
      assert.ok(gap>=-.00501&&gap<=.00001,'sole gap/penetration: '+gap);
      probes++;
    }
  }
  assert.equal(probes,1818);
});
test('Hermes keeps his authored horizontal location, sandal geometry and idle turn',()=>{
  const {feet,guide,hermes,updates}=fixture();
  assert.deepEqual([guide.position.x,guide.position.z],[-77,-48]);
  assert.deepEqual(feet.map(f=>[f.w,f.h,f.d,f.x,f.y,f.z]),[
    [.29,.16,.54,-.26,.08,.15],[.29,.16,.54,.26,.08,.15]]);
  updates[0](Math.PI/2/.19);assert.ok(Math.abs(hermes.rotation.y+.42)<1e-10);
  updates[0](3*Math.PI/2/.19);assert.ok(Math.abs(hermes.rotation.y+.5)<1e-10);
});
