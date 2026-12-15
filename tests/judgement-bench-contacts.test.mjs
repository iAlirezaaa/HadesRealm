import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const eps=1e-8;
const close=(a,b)=>Math.abs(a-b)<eps;
const lo=(b,k)=>b[k]-b[{x:'w',y:'h',z:'d'}[k]]/2;
const hi=(b,k)=>b[k]+b[{x:'w',y:'h',z:'d'}[k]]/2;
function benches(source) {
  const start=source.indexOf("  addRegion('judgement', (s, a) => {");
  const end=source.indexOf("  function flower(",start);
  assert.ok(start>=0&&end>start);
  const boxes=[];
  new Function('addRegion','steps','column','box','cylinder','stone','torch','M',
    source.slice(start,end))(
    (id,build)=>{assert.equal(id,'judgement');build({},{});},
    ()=>.66,()=>{},
    (p,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    ()=>{},()=>{},()=>{},new Proxy({},{get:(_,key)=>key}));
  return boxes.filter(b=>b.m==='shade'&&b.d===8.4);
}
test('Judgement bench strips do not intersect and retain a continuous stepped contact',()=>{
  const boxes=benches(source);
  assert.equal(boxes.length,6);
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
    assert.ok(!['x','y','z'].every(k=>Math.min(hi(boxes[i],k),hi(boxes[j],k))-Math.max(lo(boxes[i],k),lo(boxes[j],k))>eps),'bench volumes must not overlap');
  }
  for(const side of [-1,1]){
    const rows=boxes.filter(b=>Math.sign(b.x)===side).sort((a,b)=>Math.abs(a.x)-Math.abs(b.x));
    assert.equal(rows.length,3);
    const edges=[5.05,5.75,6.45,8.75];
    for(const [i,b] of rows.entries()){
      assert.ok(close(Math.abs(b.x)-b.w/2,edges[i]));
      assert.ok(close(Math.abs(b.x)+b.w/2,edges[i+1]));
      assert.ok(close(lo(b,'y'),0)&&close(lo(b,'z'),-4.8)&&close(hi(b,'z'),3.6));
      assert.ok(close(hi(b,'y'),[.25,.48,.71][i]));
    }
  }
});
test('Judgement bench exterior height profile matches the original stepped union',()=>{
  const boxes=benches(source);
  for(let i=0;i<1000;i++){
    const x=-9+18*(i+.5)/1000;
    const expected=Math.max(0,...[0,1,2].filter(row=>Math.abs(Math.abs(x)-(6.2+row*.7))<1.15).map(row=>.25+row*.23));
    const actual=Math.max(0,...boxes.filter(b=>x>lo(b,'x')&&x<hi(b,'x')).map(b=>hi(b,'y')));
    assert.ok(close(actual,expected),'profile must be unchanged');
  }
});
