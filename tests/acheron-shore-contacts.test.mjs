import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS } from '../src/world-layout.js';
import { WORLD_LANDFORMS } from '../src/world-geography.js';

// Inspect the production primitives and the real mainland outlines. This
// validates authored solid contacts; it is not a renderer collision test.
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
function parts(source) {
  const start=source.indexOf("  addRegion('acheron', (s) => {");
  const end=source.indexOf('  // Test the ferry',start);
  assert.ok(start>=0&&end>start);
  const boxes=[],columns=[];
  new Function('addRegion','box','cylinder','column','M',source.slice(start,end))(
    (id,build)=>{assert.equal(id,'acheron');build({});},
    (p,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),()=>{},
    (p,x,z,base,height,radius)=>columns.push({x,z,base,height,radius}),
    {wood:'wood',woodEdge:'woodEdge',stone:'stone',shade:'shade',rock:'rock'});
  return {boxes,columns};
}
function inPolygon(x,z,polygon) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [a,b]=polygon[i],[c,d]=polygon[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
test('Both Acheron shore thresholds support two walkable rises on actual bank footprints',()=>{
  const {boxes}=parts(source),region=REGIONS.acheron;
  for(const [x,z,direction,deck,landId] of [
    [-13,16,-1,1.9,'unified-southern-country'],
    [11,-16,1,4.7,'unified-mainland'],
  ]){
    const land=WORLD_LANDFORMS.find(l=>l.id===landId);
    assert.ok(land&&region.scale===1);
    const landing=boxes.find(b=>b.x===x&&b.w===7.2&&b.m==='stone');
    const step=boxes.find(b=>b.x===x&&b.w===5.6&&b.m==='stone');
    assert.ok(landing&&step,'both existing landing and new threshold');
    const ground=land.top-region.y,top=step.y+step.h/2,landingTop=landing.y+landing.h/2;
    assert.ok(step.y-step.h/2<ground,'threshold embeds in the bank');
    assert.ok(top-ground>=.15&&top-ground<=.19,'first walking rise');
    assert.ok(landingTop-top>=.15&&landingTop-top<=.19,'second walking rise');
    assert.ok((step.d+landing.d)/2-Math.abs(step.z-landing.z)>.05,'positive landing contact in Z');
    assert.ok(step.y+step.h/2>landing.y-landing.h/2,'positive landing contact in Y');
    assert.ok(step.w<landing.w,'no expansion of cleared dock X envelope');
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const px=region.x+step.x+sx*step.w/2,pz=region.z+step.z+sz*step.d/2;
      assert.ok(inPolygon(px,pz,land.outline),'all threshold corners are on the authored shore');
      assert.ok(!land.holes.some(h=>inPolygon(px,pz,h)),'not in an excavated hole');
    }
    assert.ok(direction*(step.z-landing.z)<0,'threshold faces the shore');
  }
});
test('Acheron portico shafts bear on the plinth and one continuous lintel',()=>{
  const {boxes,columns}=parts(source);
  const plinth=boxes.find(b=>b.w===29&&b.m==='rock');
  const roofs=boxes.filter(b=>b.m==='shade');
  assert.ok(plinth);assert.equal(roofs.length,1,'no coplanar overlapping roof boxes');
  const roof=roofs[0];
  assert.equal(roof.w,28.85);assert.equal(roof.x,-19.2);
  assert.equal(roof.y,7.7);assert.equal(roof.h,.38);assert.equal(roof.d,2.1);
  assert.equal(columns.length,9);
  for(const c of columns){
    assert.ok(c.base<plinth.y+plinth.h/2&&c.base>plinth.y-plinth.h/2,'shaft embeds in plinth');
    assert.ok(Math.abs(c.x-plinth.x)+c.radius<plinth.w/2);
    assert.ok(Math.abs(c.z-plinth.z)+c.radius<plinth.d/2);
    assert.ok(Math.abs(c.base+c.height-7.5)<1e-9,'preserve capital datum');
    // The actual column helper ends its upper cap at base+height+.035.
    assert.ok(c.base+c.height+.035>roof.y-roof.h/2,'positive capital/lintel contact');
    assert.ok(Math.abs(c.x-roof.x)+c.radius*1.4<roof.w/2);
  }
});
