import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
// Inspect authored court and column primitives before batching.
function courtParts(source) {
  const start=source.indexOf("  addRegion('judgement', (s, a) => {");
  const end=source.indexOf("  function flower(",start);
  const colStart=source.indexOf('  function column(');
  const colEnd=source.indexOf('  function torch(',colStart);
  assert.ok(start>=0&&end>start&&colStart>=0&&colEnd>colStart);
  const boxes=[];
  new Function('addRegion','steps','box','cylinder','stone','torch','M',
    source.slice(colStart,colEnd)+source.slice(start,end))(
    (id,build)=>{assert.equal(id,'judgement');build({},{});},
    (p,w,d,n)=>n*.22,
    (p,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    ()=>{},()=>{},()=>{},new Proxy({},{get:(_,key)=>key}));
  return {beams:boxes.filter(b=>b.m==='bone'&&b.y===4.8&&b.h===.4),
    caps:boxes.filter(b=>b.m==='light'&&Math.abs(b.y-4.565)<1e-8&&b.h===.14)};
}
const close=(a,b)=>Math.abs(a-b)<1e-8;
const lo=(b,k)=>b[k]-b[{x:'w',y:'h',z:'d'}[k]]/2;
const hi=(b,k)=>b[k]+b[{x:'w',y:'h',z:'d'}[k]]/2;
const overlap=(a,b,k)=>Math.min(hi(a,k),hi(b,k))-Math.max(lo(a,k),lo(b,k));
function checkNoOverlap(source){
  const {beams}=courtParts(source);
  for(let i=0;i<beams.length;i++) for(let j=i+1;j<beams.length;j++){
    assert.ok(!['x','y','z'].every(k=>overlap(beams[i],beams[j],k)>1e-8),'no intersecting lintel volumes');
  }
  assert.equal(beams.length,3);
  const rear=beams.find(b=>b.x===0);
  assert.ok(rear&&close(lo(rear,'x'),-8.425)&&close(hi(rear,'x'),8.425));
  for(const side of [-1,1]){
    const beam=beams.find(b=>b.x===side*8.6);
    assert.ok(beam&&close(lo(beam,'z'),hi(rear,'z'))&&close(hi(beam,'z'),4.25));
    assert.ok(overlap(beam,rear,'x')>.27&&overlap(beam,rear,'y')>.39,'corner has continuous joint');
  }
}
function checkSupports(source){
  const {beams,caps}=courtParts(source);
  assert.equal(caps.length,17);
  for(const cap of caps){
    const supports=beams.filter(b=>['x','z'].every(k=>lo(b,k)<=lo(cap,k)+1e-8&&hi(b,k)>=hi(cap,k)-1e-8)&&overlap(b,cap,'y')>.03);
    assert.equal(supports.length,1,'exactly one continuous beam fully bears on each cap');
  }
}
test('Judgement outer lintels have no overlapping volumes and meet at the corners',()=>checkNoOverlap(source));
test('Judgement outer lintels bear on all 17 original capitals',()=>checkSupports(source));
