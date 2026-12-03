import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Inspect the real authored primitive dimensions, before batching. These are
// source-geometry checks, not renderer or triangle collision tests.

function dockParts(source) {
  const start=source.indexOf("  addRegion('acheron', (s) => {");
  const end=source.indexOf('  // Test the ferry',start);
  assert.ok(start>=0&&end>start,'exact production region extraction');
  const boxes=[],piles=[];
  const M={wood:'wood',woodEdge:'woodEdge',stone:'stone',shade:'shade',rock:'rock'};
  new Function('addRegion','box','cylinder','column','M',source.slice(start,end))(
    (id,build)=>{assert.equal(id,'acheron');build({});},
    (p,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    (p,rt,rb,h,m,x,y,z)=>piles.push({rt,rb,h,m,x,y,z}),
    ()=>{},M);
  return {boxes,piles};
}
const anchors=[[-13,16,-1,1.9],[11,-16,1,4.7]];
const close=(a,b)=>Math.abs(a-b)<1e-9;
function checkPlanks(parts) {
  for(const [x,z,direction,deck] of anchors){
    const boards=parts.boxes.filter(b=>b.x===x&&b.y===deck&&b.w===5.6).sort((a,b)=>direction*(a.z-b.z));
    assert.equal(boards.length,15,'preserve the fifteen boards');
    for(const [i,b] of boards.entries()){
      assert.ok(close(b.z,z+direction*i*.68),'preserve board centres');
      assert.equal(b.h,.2);
      if(i)assert.ok(close(Math.abs(b.z-boards[i-1].z)-(b.d+boards[i-1].d)/2,.02),'positive seam without coplanar overlap');
    }
  }
}
function checkRails(parts) {
  for(const [x,z,direction,deck] of anchors)for(const side of [-1,1]){
    const postX=x+side*2.9;
    const rails=parts.boxes.filter(b=>close(b.x,postX)&&b.w===.18&&close(b.y,deck+.85));
    assert.equal(rails.length,1);
    const [rail]=rails;
    const posts=parts.piles.filter(p=>close(p.x,postX)&&p.rt===.17);
    assert.equal(posts.length,4);
    for(const step of [0,3,6,9]){
      const p=posts.find(p=>close(p.z,z+direction*step));
      assert.ok(p,'preserve each support position');
      assert.ok(close(p.y-p.h/2,-3),'keep original buried pile bottom');
      assert.ok(close(p.y+p.h/2,rail.y),'post reaches the centre of the rail');
      assert.ok(p.y+p.h/2>rail.y-rail.h/2,'positive vertical overlap');
      assert.ok(Math.abs(p.z-rail.z)<rail.d/2,'post lies within rail span');
      assert.ok(p.rt>.1,'post overlaps the deck edge by its radius');
    }
  }
}

const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
test('Acheron dock planks have a positive seam without changing positions',()=>checkPlanks(dockParts(source)));
test('Acheron handrails meet all four piles per side with fixed pile bottoms',()=>checkRails(dockParts(source)));
