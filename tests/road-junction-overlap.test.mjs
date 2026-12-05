import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_CONNECTIONS, stripSections } from '../src/world-geography.js';
import { stripVertices, subtractCoplanarRoadOverlap } from '../src/world-relief.js';

const build = id => {
  const route=WORLD_CONNECTIONS.find(r=>r.id===id);
  assert.ok(route);
  return stripVertices(stripSections(route.points,route.width,2.5));
};
const area = v => {
  let result=0;
  for(let i=0;i<v.length;i+=9)result+=Math.abs((v[i+3]-v[i])*(v[i+8]-v[i+2])-(v[i+6]-v[i])*(v[i+5]-v[i+2]))/2;
  return result;
};
// Independent point-in-triangle oracle, excluding shared boundaries.
function covered(v,x,z){
  for(let i=0;i<v.length;i+=9){
    const signs=[];
    for(let j=0;j<3;j++){
      const p=i+3*j,q=i+3*((j+1)%3);
      signs.push((v[q]-v[p])*(z-v[p+2])-(v[q+2]-v[p+2])*(x-v[p]));
    }
    if(signs.every(t=>t>1e-8)||signs.every(t=>t< -1e-8))return true;
  }
  return false;
}
test('Punishment branch has no duplicate flat deck and preserves the junction union',()=>{
  const primary=build('judgement-to-east'),branch=build('punishment-approach');
  const clipped=subtractCoplanarRoadOverlap(branch,primary);
  assert.ok(clipped.length>0&&clipped.every(Number.isFinite));
  assert.ok(clipped.filter((_,i)=>i%3===1).every(y=>y===3.53));
  let oldOverlap=0,newOverlap=0,lost=0,added=0;
  for(let x=78.037;x<98;x+=.113)for(let z=-53.071;z< -23;z+=.137){
    const a=covered(primary,x,z),b=covered(branch,x,z),c=covered(clipped,x,z);
    oldOverlap+=a&&b;newOverlap+=a&&c;
    lost+=(a||b)&&!(a||c);added+=(a||c)&&!(a||b);
  }
  assert.ok(oldOverlap>3000,'negative control must reproduce the coplanar overlap');
  assert.equal(newOverlap,0);assert.equal(lost,0);assert.equal(added,0);
  assert.ok(area(branch)-area(clipped)>50);
  assert.ok(Math.abs(area(subtractCoplanarRoadOverlap(clipped,primary))-area(clipped))<1e-7,'clipping is idempotent in area');
});
test('Junction trimming preserves elevated and disjoint road triangles',()=>{
  const primary=build('judgement-to-east'),branch=build('punishment-approach');
  const high=branch.map((v,i)=>i%3===1?v+2:v);
  const disjoint=branch.map((v,i)=>i%3===0?v+500:v);
  assert.deepEqual(subtractCoplanarRoadOverlap(high,primary),high);
  assert.deepEqual(subtractCoplanarRoadOverlap(disjoint,primary),disjoint);
  assert.deepEqual(subtractCoplanarRoadOverlap(branch,[]),branch);
});

test('Tityos branch has no duplicate flat paving and preserves its climbing faces',()=>{
  const primary=build('eastern-district-road'),branch=build('tityos-rock-approach');
  const clipped=subtractCoplanarRoadOverlap(branch,primary);
  assert.ok(clipped.length>0&&clipped.every(Number.isFinite));
  let oldOverlap=0,newOverlap=0,lost=0,added=0;
  for(let x=358.037;x<383;x+=.113)for(let z=-292.071;z< -230;z+=.137){
    const a=covered(primary,x,z),b=covered(branch,x,z),c=covered(clipped,x,z);
    oldOverlap+=a&&b;newOverlap+=a&&c;
    lost+=(a||b)&&!(a||c);added+=(a||c)&&!(a||b);
  }
  assert.ok(oldOverlap>1500,'negative control must reproduce overlap');
  assert.equal(newOverlap,0);assert.equal(lost,0);assert.equal(added,0);
  assert.ok(Math.abs(area(branch)-area(clipped)-24.25447)<1e-4);
  const slopes=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9)).filter(t=>Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])>1e-9);
  assert.deepEqual(slopes(clipped),slopes(branch),'preserve every nonflat face');
});
