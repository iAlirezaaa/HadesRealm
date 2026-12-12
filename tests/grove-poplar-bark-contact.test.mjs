import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../src/shades-landscape.js', import.meta.url), 'utf8');

function fixture() {
  const start = source.indexOf('  function poplar(');
  const end = source.indexOf('  function hangingFrond(', start);
  assert.ok(start >= 0 && end > start);
  const trees = [], trunks = [], scars = [];
  const M = {silver:'silver', bark:'bark', leaf:'leaf', leafLight:'leafLight'};
  const counts = {poplars:0};
  const group = name => {
    const tree = {name,position:{set(){}}}; trees.push(tree); return tree;
  };
  const beam = (p,a,b,r,m,taper) => {
    const obj = {p,scale:{x:r,y:Math.hypot(...b.map((v,i)=>v-a[i])),z:r},taper};
    if(m===M.silver) trunks.push(obj);
    return obj;
  };
  const box = (p,w,h,d,m,x,y,z) => {
    const obj = {p,w,h,d,x,y,z,rotation:{y:0}};
    scars.push(obj); return obj;
  };
  new Function('counts','group','grove','beam','box','rock','M',source.slice(start,end))(
    counts,group,{},beam,box,()=>{},M);
  return {trees,trunks,scars};
}
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-9, `${a} != ${b}`);
test('All 48 poplar scars cross the actual local hexagonal taper face',()=>{
  const {trunks,scars} = fixture();
  assert.equal(trunks.length,16); assert.equal(scars.length,48);
  for(let i=0;i<scars.length;i++){
    const s=scars[i], trunk=trunks[Math.floor(i/3)];
    assert.equal(s.p,trunk,'scar must inherit its own leaning trunk transform');
    assert.equal(trunk.taper,true);
    const a=s.rotation.y;
    near(a,-Math.PI/6);
    const distances=[];
    for(const dx of [-s.w/2,s.w/2])for(const dy of [-s.h/2,s.h/2])for(const dz of [-s.d/2,s.d/2]){
      const x=s.x+Math.cos(a)*dx+Math.sin(a)*dz;
      const y=s.y+dy;
      const z=s.z-Math.sin(a)*dx+Math.cos(a)*dz;
      assert.ok(y>-.5&&y<.5);
      const support=(1-.63*(y+.5))*Math.cos(Math.PI/6);
      distances.push(Math.sin(a)*x+Math.cos(a)*z-support);
      // The entire scar stays away from the other five face planes.
      for(let j=1;j<6;j++){
        const b=a+j*Math.PI/3;
        assert.ok(Math.sin(b)*x+Math.cos(b)*z<support,'scar crosses an adjacent face');
      }
    }
    assert.ok(Math.min(...distances)<0&&Math.max(...distances)>0,'scar must straddle bark');
  }
});
test('Poplar scar size and axial stations survive trunk scaling',()=>{
  const {trees,trunks,scars}=fixture();
  assert.equal(trees.length,16);assert.equal(scars.length,48);
  for(let i=0;i<scars.length;i++){
    const s=scars[i],t=trunks[Math.floor(i/3)];
    assert.equal(s.p,t);
    near(s.w*t.scale.x,.24);near(s.h*t.scale.y,.12);near(s.d*t.scale.z,.075);
    near((s.y+.5)*t.scale.y,3.5+(i%3)*3.1);
  }
});
