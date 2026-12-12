import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
function doors(code){
  const a=code.indexOf('  function steps('), b=code.indexOf('  function poplar(',a);
  const c=code.indexOf("  addRegion('cerberus-gate',"), d=code.indexOf('    // Keep all four paws',c);
  assert.ok(a>=0&&b>a&&c>b&&d>c);
  const boxes=[];
  new Function('addRegion','box','cylinder','M','animations',code.slice(a,b)+code.slice(c,d)+'  });')(
    (_,build)=>build({},{}),
    (_,w,h,d,m,x,y,z,rotation=[0,0,0])=>boxes.push({w,h,d,m,x,y,z,yaw:rotation[1]}),
    ()=>({scale:{},rotation:{}}),new Proxy({},{get:(_,k)=>k}),[]);
  return {leaves:boxes.filter(b=>b.m==='wood'&&near(b.w,.34)&&near(b.d,2.7)),
    trims:boxes.filter(b=>b.m==='redDark'&&near(b.w,.08)&&near(b.h,3.5))};
}
function local(leaf,trim){
  const c=Math.cos(leaf.yaw),s=Math.sin(leaf.yaw),dx=trim.x-leaf.x,dz=trim.z-leaf.z;
  const delta=trim.yaw-leaf.yaw;
  return {x:c*dx-s*dz,z:s*dx+c*dz,
    hx:Math.abs(Math.cos(delta))*trim.w/2+Math.abs(Math.sin(delta))*trim.d/2,
    hz:Math.abs(Math.sin(delta))*trim.w/2+Math.abs(Math.cos(delta))*trim.d/2};
}
test('Both red door trims physically intersect the actual rotated wooden leaves',()=>{
  const {leaves,trims}=doors(source);
  assert.equal(leaves.length,2);assert.equal(trims.length,2);
  for(const side of [-1,1]){
    const leaf=leaves.find(b=>Math.sign(b.x)===side),trim=trims.find(b=>Math.sign(b.x)===side);
    assert.ok(leaf&&trim);
    const t=local(leaf,trim);
    assert.ok(near(leaf.w/2-(Math.abs(t.x)-t.hx),.01),'trim embeds .01 in leaf rather than floating');
    assert.ok(near(Math.abs(t.x)+t.hx-leaf.w/2,.07),'visible trim projects .07');
    assert.ok(Math.sign(t.x)===-side&&near(trim.yaw,leaf.yaw),'inner face and common rotation');
    assert.ok(near(leaf.d/2-(t.z+t.hz),.05),'trim stays inside front edge');
  }
});
test('Door trim mirrors preserve leaf pose, height and the existing opening',()=>{
  const {leaves,trims}=doors(source);
  for(const side of [-1,1]){
    const leaf=leaves.find(b=>Math.sign(b.x)===side),trim=trims.find(b=>Math.sign(b.x)===side);
    assert.ok(near(leaf.x,side*2.55)&&near(leaf.z,-1.7)&&near(leaf.yaw,side*.38));
    assert.ok(near(leaf.h,4)&&near(leaf.d,2.7)&&near(trim.y,leaf.y)&&near(trim.h,3.5));
    assert.ok(near((leaf.h-trim.h)/2,.25));
  }
  const [a,b]=trims;
  assert.ok(near(a.x,-b.x)&&near(a.y,b.y)&&near(a.z,b.z)&&near(a.yaw,-b.yaw));
});
