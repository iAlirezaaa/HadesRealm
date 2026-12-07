import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/shades-landscape.js',import.meta.url),'utf8');

function fixture(){
  const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};
  const declarations=['westPath','northPath','grovePath','poplarAisle','shore'].map(name=>{
    const match=source.match(new RegExp('const '+name+' = (\\[\\[.*?\\]\\]);'));assert.ok(match,name);return match[0];
  }).join('\n');
  let positions;
  const THREE={
    Color:class{constructor(){this.r=this.g=this.b=1;}},
    BufferGeometry:class{setAttribute(name,value){if(name==='position')positions=value.array;}computeVertexNormals(){}},
    Float32BufferAttribute:class{constructor(values,size){assert.equal(size,3);this.array=Float32Array.from(values);}}
  };
  const flowers=[], M={flower:1},G={},counts={flowers:0},meadow={},grove={};
  const mesh=(p,g,m,x,y,z,scale)=>{const f={p,x,y,z,scale:scale[0],rotation:{}};flowers.push(f);return f;};
  new Function('THREE','own','G','M','counts','mesh','meadow','grove',
    slice('  function distanceToPath(', '  // One low stalk')+
    slice('  function flowerGeometry(', '  const meadow =')+declarations+'\n'+
    slice('  const rnd = randomGenerator(0x41535048);','  // Low boundary outcrops')+
    slice('  const groveRandom =','  for (const [x,z,rotation]'))(THREE,g=>g,G,M,counts,mesh,meadow,grove);
  return {positions,flowers,meadow,grove,counts};
}
test('Every planted stalk crosses the mainland datum without moving its bloom',()=>{
  const {positions,flowers,meadow,grove,counts}=fixture();
  assert.ok(flowers.filter(f=>f.p===meadow).length>400);
  assert.equal(flowers.filter(f=>f.p===grove).length,65);
  assert.equal(flowers.length,counts.flowers);
  for(const f of flowers){
    assert.equal(f.y,3.48);
    for(let t=0;t<4;t++){
      const ys=[1,4,7].map(k=>f.y+positions[t*9+k]*f.scale);
      assert.ok(Math.min(...ys)<3.4-1e-4 && Math.max(...ys)>3.4,'stalk fails to cross mainland datum');
    }
  }
});
test('Stalk contact adds no triangles and retains all above-ground leaf and bloom vertices',()=>{
  const {positions}=fixture();
  assert.equal(positions.length,18*9);
  assert.equal(Math.max(...Array.from(positions).filter((_,i)=>i%3===1)),Math.fround(.915));
  assert.ok(Array.from(positions.slice(36)).filter((_,i)=>i%3===1).every(y=>y>0));
  assert.equal(positions[4],Math.fround(-.18));
  assert.equal(positions[7],Math.fround(.87));
});
