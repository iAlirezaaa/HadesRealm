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
      const pileRun=direction===1&&side===-1&&step===9?8.35:step;
      const p=posts.find(p=>close(p.z,z+direction*pileRun));
      assert.ok(p,'preserve supports except the explicitly relocated far inner end pile');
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

// The far approach switches back beside the old stair, leaving both original
// flights intact. Derive every walking face and support from production boxes.
test('Far Acheron landing has a continuous supported return flight at ferry height',()=>{
  const parts=dockParts(source),{boxes,piles}=parts;
  const original=boxes.filter(b=>b.x===11&&b.w===5.2).sort((a,b)=>a.z-b.z);
  const lane=boxes.filter(b=>close(b.x,7.88)&&b.w===.96);
  const treads=lane.filter(b=>b.d===.26).sort((a,b)=>b.z-a.z);
  const landing=lane.find(b=>b.d===.90);
  const turn=boxes.find(b=>close(b.x,8.5)&&b.w===2.2);
  const top=b=>b.y+b.h/2;
  assert.equal(treads.length,14);assert.ok(turn&&landing);
  assert.ok(close(top(turn),top(original.at(-1))));
  assert.ok(close(turn.z-turn.d/2,original.at(-1).z+original.at(-1).d/2));
  assert.ok(Math.min(turn.x+turn.w/2,13.6)-Math.max(turn.x-turn.w/2,8.4)>1);
  assert.ok(close(turn.z-turn.d/2-(treads[0].z+treads[0].d/2),-.02));
  let prev=turn;
  for(const [i,b] of treads.entries()){
    assert.ok(close(top(prev)-top(b),.175));
    if(i)assert.ok(close(b.z+b.d/2-(prev.z-prev.d/2),.02));
    assert.ok(b.x+b.w/2<8.4,'no intrusion into the existing upper flight');
    for(const px of [7.64,8.12]){
      const beam=boxes.find(q=>close(q.x,px)&&q.w===.24&&q.r);
      assert.ok(beam&&inside(beam,px,top(b)-.16,b.z)&&inside(b,px,top(b)-.16,b.z),'each tread bears on both real stringers');
      assert.ok(!inside(beam,px,top(b),b.z+.12),'stringer does not protrude through tread');
    }
    prev=b;
  }
  assert.ok(close(top(prev),top(landing)));
  assert.ok(close(prev.z-prev.d/2,landing.z+landing.d/2),'level seam at low landing');
  assert.ok(close(top(landing),.43),'0.045 above settled sill in region-local coordinates');
  assert.ok(close(landing.x-landing.w/2,7.4),'preserve old swept-volume X limit');
  for(const px of [7.64,8.12]){
    const beam=boxes.find(q=>close(q.x,px)&&q.w===.24&&q.r);
    for(const u of [.35,1.8,3.12]){
      const p=piles.find(q=>close(q.x,px)&&close(q.z,-3-u)&&q.rt===.12);
      assert.ok(p&&close(p.y-p.h/2,-3)&&inside(beam,p.x,p.y+p.h/2-.01,p.z),'pile overlaps actual stringer');
    }
    for(const offset of [-.27,.27]){
      const p=piles.find(q=>close(q.x,px)&&close(q.z,landing.z+offset)&&q.rt===.12);
      assert.ok(p&&inside(landing,p.x,p.y+p.h/2-.01,p.z),'both ends of low landing bear on piles');
    }
  }
  for(const px of [7.7,9.3]){
    const p=piles.find(q=>close(q.x,px)&&close(q.z,turn.z)&&q.rt===.12);
    assert.ok(p&&inside(turn,p.x,p.y+p.h/2-.01,p.z),'turn platform bears on piles');
  }
  // Verify the clearance using the actual relocated pier, not a relaxed limit.
  const pier=piles.find(p=>close(p.x,8.1)&&close(p.z,-7.65)&&p.rt===.17);
  assert.ok(pier&&landing.z-landing.d/2>pier.z+pier.rb+.1,'positive longitudinal clearance from inner pier');
  for(const p of piles.filter(p=>p.rt===.12&&close(p.z,landing.z-.27))){
    assert.ok(Math.hypot(p.x-pier.x,p.z-pier.z)>p.rb+pier.rb+.1,'new low supports clear original deck pier');
  }
});

test('Far Acheron return flight guards its exposed edge without narrowing the cleared dock envelope',()=>{
  const {boxes,piles}=dockParts(source);
  const rail=boxes.find(b=>close(b.x,7.49)&&b.w===.14&&b.r);
  assert.ok(rail,'exposed edge needs a continuous raked guard');
  const posts=piles.filter(p=>close(p.x,7.49)&&p.rt===.065);
  assert.equal(posts.length,4);
  const treads=boxes.filter(b=>close(b.x,7.88)&&b.w===.96&&b.d===.26).sort((a,b)=>b.z-a.z);
  assert.equal(treads.length,14);
  for(const i of [0,4,8,13]){
    const b=treads[i],p=posts.find(q=>close(q.z,b.z)),top=b.y+b.h/2;
    assert.ok(p&&close(p.y-p.h/2,top-.06)&&close(p.y+p.h/2,top+.82),'post embeds in its tread and reaches rail');
    assert.ok(inside(b,p.x,top-.03,p.z),'post has positive tread contact');
    assert.ok(inside(rail,p.x,top+.81,p.z),'post has positive rail contact');
  }
  for(const b of treads){
    const top=b.y+b.h/2;
    assert.ok(inside(rail,rail.x,top+.82,b.z),'continuous guard across every tread');
    assert.ok(b.x+b.w/2-(rail.x+rail.w/2)>=.799999,'preserve at least .8 clear width');
  }
  assert.ok(rail.x-rail.w/2>=7.4&&posts.every(p=>p.x-p.rb>=7.4),'old dock X envelope preserved');
  assert.ok(Math.abs(rail.r[0]+Math.atan(.175/.24))<1e-9,'guard follows stair slope');
});

// A future gangway hinge requires a flat supported landing, not an assertion
// that a passenger can already cross. The existing .36-deep landing fails.
test('Far low landing has room for a .80-wide hinge footprint and four supports',()=>{
  const {boxes,piles}=dockParts(source);
  const b=boxes.find(q=>close(q.x,7.88)&&q.w===.96&&q.d===.90);
  assert.ok(b,'expanded working landing exists');
  assert.ok(b.d>=.80+.09&&b.w>=.80+.15,'hinge footprint with end margins');
  assert.ok(close(b.y+b.h/2,.43)&&close(b.z+b.d/2,-6.36));
  const supports=piles.filter(p=>p.rt===.12&&[7.64,8.12].some(x=>close(x,p.x))&&[-7.08,-6.54].some(z=>close(z,p.z)));
  assert.equal(supports.length,4);
  for(const p of supports)assert.ok(inside(b,p.x,p.y+p.h/2-.01,p.z),'support actually intersects landing');
});
