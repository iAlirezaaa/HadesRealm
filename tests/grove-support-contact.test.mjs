import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/shades-landscape.js',import.meta.url),'utf8');
const layout=readFileSync(new URL('../src/world-layout.js',import.meta.url),'utf8');
const ground=Number(layout.match(/mainLandY:\s*([\d.]+)/)[1]);
const near=(actual,expected,why)=>assert.ok(Math.abs(actual-expected)<1e-8,why+': '+actual+' vs '+expected);
function fixtures(){
  const start=source.indexOf('  for (const [x, z] of [[-181,-15],[-181,-6]])');
  const end=source.indexOf('  const groveRandom',start);
  assert.ok(start>=0&&end>start);
  const parts=[];
  const put=(type,x,y,z,w,h,d,m)=>parts.push({type,x,y,z,w,h,d,m,bottom:y-h/2,top:y+h/2});
  new Function('grove','M','box','cylinder','rock',source.slice(start,end))(
    {},{basalt:'basalt',stone:'stone',bone:'bone',gold:'gold',bark:'bark'},
    (p,w,h,d,m,x,y,z)=>put('box',x,y,z,w,h,d,m),
    (p,r,h,m,x,y,z)=>put('cylinder',x,y,z,2*r,h,2*r,m),
    (p,x,y,z,scale,m)=>put('rock',x,y,z,...scale,m));
  return parts;
}
test('Grove stele and isolated offering support reach mainland without lifting the objects above',()=>{
  const p=fixtures();
  const base=p.find(v=>v.type==='box'&&v.x===-194&&v.m==='basalt');
  const offering=p.find(v=>v.type==='cylinder'&&v.m==='gold');
  const stele=p.find(v=>v.type==='box'&&v.x===-194&&v.m==='stone');
  const vessel=p.find(v=>v.type==='cylinder'&&v.m==='bark');
  assert.ok(base&&offering&&stele&&vessel);
  near(base.bottom,ground,'stele foundation contact');
  near(offering.bottom,ground,'offering foundation contact');
  near(base.top,3.85,'preserved stele support top');
  near(offering.top,3.9,'preserved offering support top');
  near(stele.y,5.35,'stele remains in place');
  near(vessel.y,4.18,'vessel remains in place');
  assert.ok(stele.bottom<=base.top&&vessel.bottom<=offering.top);
  // Keep the separate support clear of the stele foundation.
  assert.ok(offering.x-offering.w/2>base.x+base.w/2);
});
test('Grove threshold lintel reaches both capitals with unchanged upper silhouette',()=>{
  const p=fixtures();
  const lintel=p.find(v=>v.type==='box'&&v.w===1.5&&v.d===10.7);
  const capitals=p.filter(v=>v.type==='box'&&v.w===1.8&&v.d===1.8);
  const trim=p.find(v=>v.type==='box'&&v.w===1.65&&v.d===10.95);
  assert.ok(lintel&&trim);assert.equal(capitals.length,2);
  for(const cap of capitals){
    near(lintel.bottom,cap.top,'lintel to capital contact');
    assert.ok(Math.abs(cap.x-lintel.x)<(cap.w+lintel.w)/2);
    assert.ok(Math.abs(cap.z-lintel.z)<(cap.d+lintel.d)/2);
  }
  near(lintel.top,12.06,'preserved lintel top');
  near(trim.y,12.14,'preserved trim');
});
