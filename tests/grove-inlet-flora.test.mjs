import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/shades-landscape.js',import.meta.url),'utf8');

function fixture(){
  const start=source.indexOf('  function path(');
  const end=source.indexOf('  // One low stalk',start);
  const declarations=['grovePath','poplarAisle','shore'].map(name=>{
    const match=source.match(new RegExp('const '+name+' = (\\[\\[.*?\\]\\]);'));
    assert.ok(match,name);return match[0];
  }).join('\n');
  const call=source.match(/^  path\(grovePaths, shore, .*\);$/m);
  const first=source.indexOf('  const groveRandom');
  const last=source.indexOf('  for (const [x,z,rotation]',first);
  assert.ok(start>=0&&end>start&&first>=0&&last>first&&call);
  const flowers=[];let vertices;
  const THREE={
    BufferGeometry:class{setAttribute(name,value){assert.equal(name,'position');vertices=value.array;}computeVertexNormals(){}},
    Float32BufferAttribute:class{constructor(values,size){assert.equal(size,3);this.array=Float32Array.from(values);}}
  };
  const result=new Function('THREE','M','own','mesh','grovePaths','grove','G','counts',
    source.slice(start,end)+'\n'+declarations+'\n'+call[0]+'\n'+source.slice(first,last)+'\nreturn {shore,grovePath,poplarAisle,distanceToPath,randomGenerator};')(
    THREE,{water:1,flower:2},g=>g,(p,g,m,x,y,z,scale)=>{
      if(m===2){const f={x,y,z,scale:scale[0],rotation:{}};flowers.push(f);return f;}
      return {};
    },{},{},{flower:1},{flowers:0});
  return {...result,vertices,flowers};
}
function segmentDistance(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);
}
function triangleDistance(p,a,b,c){
  const side=(u,v)=>(v[0]-u[0])*(p[1]-u[1])-(v[1]-u[1])*(p[0]-u[0]);
  const sides=[side(a,b),side(b,c),side(c,a)];
  if(sides.every(v=>v>=0)||sides.every(v=>v<=0))return 0;
  return Math.min(segmentDistance(p,a,b),segmentDistance(p,b,c),segmentDistance(p,c,a));
}
test('Grove terrestrial flowers clear every actual inlet triangle including mitered bends',()=>{
  const {flowers,vertices}=fixture();
  assert.ok(vertices.length>0&&vertices.length%9===0);
  assert.ok(flowers.length>=60,'preserve the planted dry bank');
  for(const f of flowers){
    for(let i=0;i<vertices.length;i+=9){
      const triangle=[i,i+3,i+6].map(k=>[vertices[k],vertices[k+2]]);
      // The shared flower mesh has horizontal radius at most .31 * scale.
      assert.ok(triangleDistance([f.x,f.z],...triangle)>.31*f.scale,
        'flower overlaps the inlet at '+f.x+','+f.z);
    }
  }
});
test('Grove inlet exclusion preserves every dry-land flower and its deterministic scale and rotation',()=>{
  const {flowers,shore,grovePath,poplarAisle,distanceToPath,randomGenerator}=fixture();
  const random=randomGenerator(0x47524f56),expected=[];let removed=0;
  for(let i=0;i<96;i++){
    const x=-223+random()*47,z=-37+random()*53;
    if(distanceToPath(x,z,grovePath)<2.5||distanceToPath(x,z,poplarAisle)<2||(x>-208&&x<-191&&z>-15&&z<5))continue;
    const scale=.5+random()*.36,rotation=random()*Math.PI*2;
    if(distanceToPath(x,z,shore)<4.5){removed++;continue;}
    expected.push({x,y:3.48,z,scale,rotation:{y:rotation}});
  }
  assert.equal(removed,11);
  assert.deepEqual(flowers,expected);
});
