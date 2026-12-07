import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
// Test real authored primitives before batching, not screen projections.
function courtParts(source) {
  const start=source.indexOf("  addRegion('judgement', (s, a) => {");
  const end=source.indexOf("  function flower(",start);
  assert.ok(start>=0&&end>start,'production court extraction');
  const boxes=[],floor=.66;
  new Function('addRegion','steps','box','column','cylinder','stone','torch','M',source.slice(start,end))(
    (id,build)=>{assert.equal(id,'judgement');build({},{});},
    (p,w,d,n)=>{assert.equal(n,3);return n*.22;},
    (p,w,h,d,m,x,y,z,rotation)=>boxes.push({w,h,d,m,x,y,z,rotation}),
    ()=>{},()=>{},()=>{},()=>{},new Proxy({},{get:(_,key)=>key}));
  return {boxes,floor};
}
const close=(a,b)=>Math.abs(a-b)<1e-8;
const bottom=b=>b.y-b.h/2,top=b=>b.y+b.h/2;
function overlap(a,b){
  return Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2)>0 &&
    Math.min(a.z+a.d/2,b.z+b.d/2)-Math.max(a.z-a.d/2,b.z-b.d/2)>0 &&
    Math.min(top(a),top(b))-Math.max(bottom(a),bottom(b))>.005;
}
function within(a,b){return Math.abs(a.x-b.x)+a.w/2<=b.w/2+1e-8&&Math.abs(a.z-b.z)+a.d/2<=b.d/2+1e-8;}
function checkSeats(source){
  const {boxes,floor}=courtParts(source);
  for(const x of [-3.6,0,3.6]){
    const rise=x===0?.33:0;
    const find=(w,d,z,m)=>boxes.find(b=>close(b.x,x)&&close(b.w,w)&&close(b.d,d)&&close(b.z,z)&&b.m===m);
    const base=find(2.35,2.7,-.25,'stone'),seat=find(1.7,1.6,-.45,'shade'),foot=find(1.05,.98,.22,'bone');
    const seatSupport=find(1.45,.90,-.65,'stone'),footSupport=find(.90,.50,.42,'stone');
    assert.ok(base&&seat&&foot&&seatSupport&&footSupport,'all three thrones have both masonry supports');
    assert.ok(close(bottom(base),floor)&&close(top(base),floor+.32+rise));
    assert.ok(close(top(seat),floor+.94+rise)&&close(top(foot),floor+.925+rise),'original seat and footrest elevation');
    for(const [support,load] of [[seatSupport,seat],[footSupport,foot]]){
      assert.ok(within(support,base)&&within(support,load),'support stays inside original footprints');
      assert.ok(overlap(support,base)&&overlap(support,load),'positive solid contact on both ends');
      assert.ok(top(support)<top(load),'support does not protrude through the load');
    }
    assert.ok(!overlap(seatSupport,footSupport),'separate supports do not intersect');
  }
}
function checkBackAndArms(source){
  const {boxes,floor}=courtParts(source);
  for(const x of [-3.6,0,3.6]){
    const rise=x===0?.33:0;
    const base=boxes.find(b=>close(b.x,x)&&b.w===2.35&&b.d===2.7);
    const back=boxes.find(b=>close(b.x,x)&&b.w===1.7&&b.d===.28&&b.m==='dark');
    assert.ok(base&&back&&within(back,base)&&overlap(back,base),'back bears on base');
    assert.ok(close(top(back),floor+3+rise),'unchanged back top');
    for(const side of [-1,1]){
      const arm=boxes.find(b=>close(b.x,x+side*.86)&&b.w===.18&&b.d===1.55);
      const cap=boxes.find(b=>close(b.x,x+side*.86)&&b.w===.27&&b.d===1.75);
      assert.ok(arm&&cap&&within(arm,base)&&overlap(arm,base),'arm bears on base');
      assert.ok(close(top(arm),floor+1.74+rise)&&overlap(arm,cap),'original arm and cap elevations');
    }
  }
}

test('Judgement: three throne seats and footrests have load-bearing supports',()=>checkSeats(source));
test('Judgement: all backs and arms meet their existing plinths without shifting tops',()=>checkBackAndArms(source));
