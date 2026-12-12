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

test('Four-way western junction preserves the flat union without duplicate paving',()=>{
  const ids=['western-network-link','asphodel-network-link','west-to-mourning','garden-approach'];
  const raw=ids.map(build);
  const trimmed=raw.map((deck,i)=>raw.slice(0,i).reduce((v,primary)=>subtractCoplanarRoadOverlap(v,primary),deck));
  const faces=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9));
  const flat=v=>faces(v).filter(t=>[1,4,7].every(i=>Math.abs(t[i]-3.53)<1e-9)).flat();
  const slopes=v=>faces(v).filter(t=>Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])>1e-9);
  assert.deepEqual(trimmed[0],raw[0]);
  for(let i=0;i<raw.length;i++){
    assert.ok(trimmed[i].length>0&&trimmed[i].every(Number.isFinite));
    assert.deepEqual(slopes(trimmed[i]),slopes(raw[i]),ids[i]+' changed a climbing face');
  }
  const before=raw.map(flat),after=trimmed.map(flat);
  let oldOverlap=0,newOverlap=0,lost=0,added=0;
  for(let x=-184.037;x< -100;x+=.113)for(let z=-90.071;z< -28;z+=.137){
    const a=before.reduce((s,v)=>s+Number(covered(v,x,z)),0);
    const b=after.reduce((s,v)=>s+Number(covered(v,x,z)),0);
    oldOverlap+=a>1;newOverlap+=b>1;
    lost+=a>0&&b===0;added+=a===0&&b>0;
  }
  assert.ok(oldOverlap>1600,'negative control must reproduce the western overlap');
  assert.equal(newOverlap,0);assert.equal(lost,0);assert.equal(added,0);
  assert.ok(Math.abs(raw.reduce((s,v)=>s+area(v),0)-trimmed.reduce((s,v)=>s+area(v),0)-26.435692052)<1e-6);
});

test('Western external joins retain union and all climbing faces without duplicate flat paving',()=>{
  const pairs=[['western-network-link','cocytus-approach'],['garden-approach','ascalaphus-orchard-approach']];
  const western=['western-network-link','asphodel-network-link','west-to-mourning','garden-approach'];
  const raw=western.map(build);
  const trimmed=raw.map((deck,i)=>raw.slice(0,i).reduce((v,primary)=>subtractCoplanarRoadOverlap(v,primary),deck));
  const faces=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9));
  const flat=v=>faces(v).filter(t=>[1,4,7].every(i=>Math.abs(t[i]-3.53)<1e-9)).flat();
  const slopes=v=>faces(v).filter(t=>Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])>1e-9);
  const windows=[[-187,-179,-86,-77],[-185,-176,-18,-9]];
  const expected=[3.3851164325,.1039486651];
  for(let i=0;i<pairs.length;i++){
    const [primary,id]=pairs[i],branch=build(id);
    const clipped=subtractCoplanarRoadOverlap(branch,build(primary));
    assert.ok(clipped.length>0&&clipped.every(Number.isFinite));
    assert.deepEqual(slopes(clipped),slopes(branch));
    assert.ok(Math.abs(area(branch)-area(clipped)-expected[i])<1e-7);
    const before=[...trimmed.map(flat),flat(branch)],after=[...trimmed.map(flat),flat(clipped)];
    const [x0,x1,z0,z1]=windows[i];
    let oldOverlap=0,newOverlap=0,lost=0,added=0,samples=0;
    for(let x=x0+.0073;x<x1;x+=.025)for(let z=z0+.0131;z<z1;z+=.027){
      const a=before.reduce((n,v)=>n+Number(covered(v,x,z)),0);
      const b=after.reduce((n,v)=>n+Number(covered(v,x,z)),0);
      oldOverlap+=a>1;newOverlap+=b>1;
      lost+=a>0&&b===0;added+=a===0&&b>0;samples++;
    }
    assert.ok(oldOverlap>50,id+' negative control');
    assert.equal(newOverlap,0);assert.equal(lost,0);assert.equal(added,0);
    console.log(id,{samples,oldOverlap,newOverlap,lost,added});
  }
});

test('Northern three-way junction preserves paving union and climbing faces',()=>{
  const ids=['northern-district-road','hades-treasury-approach','horn-ivory-gates-approach'];
  const raw=ids.map(build);
  const trimmed=raw.map((v,i)=>raw.slice(0,i).reduce((deck,mask)=>subtractCoplanarRoadOverlap(deck,mask),v));
  const slopes=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9)).filter(t=>Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])>1e-9);
  const flat=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9)).filter(t=>[1,4,7].every(i=>Math.abs(t[i]-3.53)<1e-9)).flat();
  assert.deepEqual(trimmed[0],raw[0]);
  for(let i=0;i<raw.length;i++){
    assert.ok(trimmed[i].length>0&&trimmed[i].every(Number.isFinite));
    assert.deepEqual(slopes(trimmed[i]),slopes(raw[i]));
  }
  const before=raw.map(flat),after=trimmed.map(flat);
  let oldOverlap=0,newOverlap=0,lost=0,added=0,samples=0;
  for(let x=120.013;x<148;x+=.047)for(let z=-360.021;z< -332;z+=.053){
    const a=before.reduce((n,v)=>n+Number(covered(v,x,z)),0);
    const b=after.reduce((n,v)=>n+Number(covered(v,x,z)),0);
    oldOverlap+=a>1;newOverlap+=b>1;lost+=a>0&&b===0;added+=a===0&&b>0;samples++;
  }
  assert.ok(oldOverlap>1000,'negative control must reproduce duplicate paving');
  assert.equal(newOverlap,0);assert.equal(lost,0);assert.equal(added,0);
  assert.ok(Math.abs(area(raw[1])-area(trimmed[1])-4.809048052124581)<1e-7);
  assert.ok(Math.abs(area(raw[2])-area(trimmed[2])-7.383453457166297)<1e-7);
  console.log({samples,oldOverlap,newOverlap,lost,added});
});


test('Danaid court branch preserves the eastern junction union and climbing faces',()=>{
  const primary=build('eastern-district-road'),branch=build('danaid-court-approach');
  const clipped=subtractCoplanarRoadOverlap(branch,primary);
  const faces=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9));
  const flat=v=>faces(v).filter(t=>[1,4,7].every(i=>Math.abs(t[i]-3.53)<1e-9)).flat();
  const slopes=v=>faces(v).filter(t=>Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])>1e-9);
  assert.ok(clipped.length>0&&clipped.every(Number.isFinite));
  assert.deepEqual(slopes(clipped),slopes(branch));
  assert.ok(Math.abs(area(branch)-area(clipped)-4.108770271011508)<1e-7);
  const a=flat(primary),b=flat(branch),c=flat(clipped);
  let samples=0,oldOverlap=0,newOverlap=0,lost=0,added=0;
  for(let x=347.0073;x<365;x+=.025)for(let z=-222.0131;z< -200;z+=.027){
    const p=covered(a,x,z),q=covered(b,x,z),r=covered(c,x,z);
    samples++;oldOverlap+=p&&q;newOverlap+=p&&r;
    lost+=(p||q)&&!(p||r);added+=(p||r)&&!(p||q);
  }
  assert.ok(oldOverlap>1000,'negative control must reproduce duplicate paving');
  assert.equal(newOverlap,0);assert.equal(lost,0);assert.equal(added,0);
  console.log({samples,oldOverlap,newOverlap,lost,added});
});

test('Remaining four regional joins retain their exact paving union and slopes',()=>{
  const joins=[
  {
    "p": "mourning-approach",
    "id": "avernus-approach",
    "y": 3.47,
    "window": [
      -134,
      -127,
      -232,
      -226
    ],
    "area": 3.4725337757411125
  },
  {
    "p": "northwestern-district-road",
    "id": "warriors-meadow-approach",
    "y": 3.53,
    "window": [
      -235,
      -229,
      -357,
      -351
    ],
    "area": 3.1826908445024173
  },
  {
    "p": "west-bank-link",
    "id": "taenarum-coast-road",
    "y": 0.7,
    "window": [
      -234,
      -230,
      123,
      132
    ],
    "area": 2.363153373962234
  },
  {
    "p": "south-bank-link",
    "id": "acherousia-approach",
    "y": 0.7,
    "window": [
      -45,
      -41,
      127,
      135
    ],
    "area": 0.9915555632603059
  }
];
  for(const {p,id,y,window,area:expected} of joins){
    const primary=build(p),branch=build(id),clipped=subtractCoplanarRoadOverlap(branch,primary);
    const faces=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9));
    const slopes=v=>faces(v).filter(t=>Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])>1e-9);
    assert.ok(clipped.length>0&&clipped.every(Number.isFinite),id);
    assert.deepEqual(slopes(clipped),slopes(branch),id+' changed a climbing face');
    assert.ok(Math.abs(area(branch)-area(clipped)-expected)<1e-7,id+' removed area');
    const [x0,x1,z0,z1]=window;
    const flat=v=>faces(v).filter(t=>[1,4,7].every(i=>Math.abs(t[i]-y)<1e-9))
      .filter(t=>Math.max(t[0],t[3],t[6])>=x0&&Math.min(t[0],t[3],t[6])<=x1
        &&Math.max(t[2],t[5],t[8])>=z0&&Math.min(t[2],t[5],t[8])<=z1).flat();
    const a=flat(primary),b=flat(branch),c=flat(clipped);
    let samples=0,oldOverlap=0,newOverlap=0,lost=0,added=0;
    for(let x=x0+.0073;x<x1;x+=.025)for(let z=z0+.0131;z<z1;z+=.027){
      const p=covered(a,x,z),q=covered(b,x,z),r=covered(c,x,z);
      samples++;oldOverlap+=p&&q;newOverlap+=p&&r;
      lost+=(p||q)&&!(p||r);added+=(p||r)&&!(p||q);
    }
    assert.ok(oldOverlap>100,id+' negative control');
    assert.equal(newOverlap,0,id+' duplicate paving');
    assert.equal(lost,0,id+' coverage lost');assert.equal(added,0,id+' coverage added');
    console.log(id,{samples,oldOverlap,newOverlap,lost,added});
  }
});
