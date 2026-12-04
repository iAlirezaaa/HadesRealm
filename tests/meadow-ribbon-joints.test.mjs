import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/shades-landscape.js',import.meta.url),'utf8');
const names=['westPath','northPath','grovePath','poplarAisle','shore'];
function authoredPaths(){
  return names.map(name=>{
    const points=source.match(new RegExp('const '+name+' = (\\[\\[.*?\\]\\]);'));
    const call=source.match(new RegExp('path\\(\\w+, '+name+', ([\\d.]+)(?:, ([\\d.]+))?'));
    assert.ok(points&&call,'missing authored path '+name);
    return {name,points:JSON.parse(points[1]),width:Number(call[1]),y:Number(call[2]||3.43)};
  });
}
function verticesFor({points,width,y}){
  const start=source.indexOf('  function path('),end=source.indexOf('  function distanceToPath(');
  assert.ok(start>=0&&end>start);
  let vertices;
  // Inspect actual emitted Float32 positions without requiring a renderer.
  const THREE={
    BufferGeometry:class{setAttribute(name,value){assert.equal(name,'position');vertices=value.array;}computeVertexNormals(){}},
    Float32BufferAttribute:class{constructor(values,size){assert.equal(size,3);this.array=Float32Array.from(values);}}
  };
  const path=new Function('THREE','M','own','mesh',source.slice(start,end)+String.fromCharCode(10)+'return path;')(THREE,{path:1},g=>g,()=>{});
  path({},points,width,y);
  return vertices;
}
test('Five meadow and grove ribbons share exact Float32 edges at every subdivision and bend',()=>{
  for(const p of authoredPaths()){
    const v=verticesFor(p);
    for(let i=18;i<v.length;i+=18){
      assert.deepEqual([...v.slice(i,i+3)],[...v.slice(i-15,i-12)],p.name+' left seam');
      assert.deepEqual([...v.slice(i+6,i+9)],[...v.slice(i-3,i)],p.name+' right seam');
    }
  }
});
test('Meadow and grove ribbons retain width, level, subdivision count and upward faces',()=>{
  for(const p of authoredPaths()){
    const v=verticesFor(p);let cursor=0;
    for(let i=1;i<p.points.length;i++){
      const [ax,az]=p.points[i-1],[bx,bz]=p.points[i];
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),steps=Math.ceil(length/4);
      const nx=-dz/length,nz=dx/length;
      for(let j=0;j<steps;j++,cursor+=18){
        for(const [a,b] of [[cursor,cursor+6],[cursor+3,cursor+15]]){
          const width=(v[a]-v[b])*nx+(v[a+2]-v[b+2])*nz;
          assert.ok(Math.abs(width-p.width)<.0001,p.name+' width '+width);
        }
        for(let k=cursor;k<cursor+18;k+=3)assert.ok(Math.abs(v[k+1]-p.y)<.000001);
        for(const k of [cursor,cursor+9]){
          const ax=v[k+3]-v[k],az=v[k+5]-v[k+2],bx=v[k+6]-v[k],bz=v[k+8]-v[k+2];
          assert.ok(az*bx-ax*bz>0,p.name+' folded triangle');
        }
      }
    }
    assert.equal(cursor,v.length);
  }
});
