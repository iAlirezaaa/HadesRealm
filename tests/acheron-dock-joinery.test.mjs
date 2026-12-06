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
    (p,w,h,d,m,x,y,z,r)=>boxes.push({w,h,d,m,x,y,z,r}),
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

 
// A point in both solids witnesses positive contact, not just an overlapping
// screen projection. For rotated stringers transform into the actual local box.
function inside(b,x,y,z) {
  const angle=b.r?.[0]??0,dy=y-b.y,dz=z-b.z,c=Math.cos(angle),s=Math.sin(angle);
  return Math.abs(x-b.x)<b.w/2 && Math.abs(c*dy+s*dz)<b.h/2 && Math.abs(-s*dy+c*dz)<b.d/2;
}
function checkStairStructure(parts) {
  for(const [x,z,direction,deck] of anchors)for(const side of [-1,1]){
    const joist=parts.boxes.find(b=>close(b.x,x+side*2.65)&&close(b.w,.48)&&close(b.y,deck-.23));
    const stringer=parts.boxes.find(b=>close(b.x,x+side*2.35)&&close(b.w,.36)&&b.r);
    assert.ok(joist&&stringer,'continuous joist and stair stringer present');
    const boards=parts.boxes.filter(b=>b.x===x&&b.y===deck&&b.w===5.6);
    for(const b of boards){
      assert.ok(inside(joist,joist.x,deck-.09,b.z)&&inside(b,joist.x,deck-.09,b.z),'every deck plank bears on the joist');
    }
    for(const p of parts.piles.filter(p=>close(p.x,x+side*2.9))){
      const y=deck-.23, radius=p.rb+(p.rt-p.rb)*(y-(p.y-p.h/2))/p.h;
      const witnessX=p.x-side*radius*.5;
      assert.ok(inside(joist,witnessX,y,p.z),'each pile supports the joist within its inscribed radius');
    }
    const jointX=x+side*2.45,jointY=deck-.19,jointZ=z+direction*9.78;
    assert.ok(inside(joist,jointX,jointY,jointZ)&&inside(stringer,jointX,jointY,jointZ),'stringer laps into deck joist');
    const stairs=parts.boxes.filter(b=>b.x===x&&b.w===5.2).sort((a,b)=>direction*(a.z-b.z));
    assert.equal(stairs.length,11);
    for(const [i,b] of stairs.entries()){
      const witnessY=b.y-b.h/2+.02,witnessZ=z+direction*(10.1+i*.26-.10);
      assert.ok(inside(b,stringer.x,witnessY,witnessZ)&&inside(stringer,stringer.x,witnessY,witnessZ),'every tread has solid contact');
      // No top surface should protrude through the walking face.
      const localT=direction*(b.z-z)-b.d/2;
      const beamTop=deck-.28-(.35/.52)*(localT-10.1);
      assert.ok(beamTop<b.y+b.h/2,'stringer remains below walking face');
    }
  }
}
test('Acheron deck joists and raked stringers form a continuous support chain',()=>checkStairStructure(dockParts(source)));

// Keep both ends of the stairs and the swept-volume envelope fixed, while
// halving the rise. Require a real exposed tread, no longitudinal gaps,
// and positive overlap rather than a projection-only staircase.
test('Acheron stairs provide eleven walkable rises on both docks',()=>{
  const {boxes}=dockParts(source);
  for(const [x,z,direction,deck] of anchors){
    const stairs=boxes.filter(b=>b.x===x&&b.w===5.2).sort((a,b)=>direction*(a.z-b.z));
    assert.equal(stairs.length,11);
    const front=b=>direction*(b.z-z)-b.d/2;
    const back=b=>direction*(b.z-z)+b.d/2;
    const top=b=>b.y+b.h/2;
    assert.ok(close(front(stairs[0]),9.8)&&close(back(stairs.at(-1)),13));
    assert.ok(close(top(stairs[0]),deck-.07)&&close(top(stairs.at(-1)),deck-1.82));
    const lastBoard=boxes.filter(b=>b.x===x&&b.y===deck&&b.w===5.6).at(-1);
    assert.ok(lastBoard&&back(lastBoard)-front(stairs[0])>.04);
    assert.ok(close(top(lastBoard)-top(stairs[0]),.17));
    for(let i=1;i<stairs.length;i++){
      const prev=stairs[i-1],next=stairs[i];
      assert.ok(close(top(prev)-top(next),.175),'bounded walking rise');
      assert.ok(close(back(prev)-front(next),.02),'no gap, no excessive overhang');
      assert.ok(back(next)-back(prev)>=.239999,'usable exposed tread run');
      assert.ok(top(next)>prev.y-prev.h/2,'positive vertical contact');
    }
  }
});
