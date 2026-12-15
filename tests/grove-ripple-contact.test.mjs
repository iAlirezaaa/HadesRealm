import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/shades-landscape.js',import.meta.url),'utf8');

function fixture(){
  const start=source.indexOf('  function path('), end=source.indexOf('  // One low stalk',start);
  const declaration=source.match(/const shore = (\[\[.*?\]\]);/);
  const call=source.match(/^  path\(grovePaths, shore, .*\);$/m);
  const first=source.indexOf('  const waterMotion ='), last=source.indexOf('  for (let i = 0; i < 6; i++)',first);
  assert.ok(start>=0&&end>start&&declaration&&call&&first>=0&&last>first);
  let vertices;
  const THREE={
    BufferGeometry:class{setAttribute(name,value){assert.equal(name,'position');vertices=value.array;}computeVertexNormals(){}},
    Float32BufferAttribute:class{constructor(values,size){assert.equal(size,3);this.array=Float32Array.from(values);}}
  };
  const ripples=[],updates=[],root={position:{set(x,y,z){Object.assign(this,{x,y,z});}}};
  new Function('THREE','M','own','mesh','grovePaths','moving','box','updates',
    source.slice(start,end)+'\n'+declaration[0]+'\n'+call[0]+'\n'+source.slice(first,last))(
    THREE,{water:1,waterLine:2},g=>g,()=>{}, {},()=>root,
    (p,w,h,d,m,x,y,z)=>{assert.equal(p,root);assert.equal(m,2);const v={w,h,d,position:{x,y,z}};ripples.push(v);return v;},updates);
  const triangles=[];
  for(let i=0;i<vertices.length;i+=9) triangles.push([i,i+3,i+6].map(k=>[vertices[k],vertices[k+2]]));
  return {ripples,updates,root,triangles,vertices};
}
function inside(p,t){
  const sides=t.map((a,i)=>{const b=t[(i+1)%3];return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);});
  return sides.every(v=>v>=-1e-8)||sides.every(v=>v<=1e-8);
}
test('Every grove ripple corner remains over actual inlet triangles during a complete animation cycle',()=>{
  const {ripples,updates,root,triangles}=fixture();
  assert.equal(ripples.length,5);assert.equal(updates.length,5);
  let misses=0;
  for(let j=0;j<=100;j++){
    const time=j/100*2*Math.PI/.46;
    updates.forEach(update=>update(time));
    for(const r of ripples)for(const dx of [-1,1])for(const dz of [-1,1]){
      const p=[root.position.x+r.position.x+dx*r.w/2,root.position.z+r.position.z+dz*r.d/2];
      if(!triangles.some(t=>inside(p,t))) misses++;
    }
  }
  assert.equal(misses,0,'ripple corners beyond the inlet');
});
test('Grove ripple dimensions, vertical clearance and motion amplitude remain intact',()=>{
  const {ripples,updates,root,vertices}=fixture();
  assert.equal(ripples.length,5);
  ripples.forEach((r,i)=>{
    assert.equal(r.w,1.3+i*.35);assert.equal(r.h,.015);assert.equal(r.d,.045);
    assert.equal(r.position.z,-1.8+i*.8);
    assert.ok(root.position.y+r.position.y-r.h/2>vertices[1]);
    updates[i]((Math.PI/2-i)/.46);assert.ok(Math.abs(r.position.x-(-.8+i*.11+.3))<1e-10);
    updates[i]((3*Math.PI/2-i)/.46);assert.ok(Math.abs(r.position.x-(-.8+i*.11-.3))<1e-10);
  });
});
