import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS } from '../src/world-layout.js';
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

test('Near Acheron side landing overlaps the final tread and supports the complete hinge footprint',()=>{
  const {boxes,piles}=dockParts(source);
  const tread=boxes.find(b=>b.x===-13&&b.w===5.2&&close(b.z,3.22));
  const landing=boxes.find(b=>close(b.x,-10)&&b.w===1.10&&b.d===.96);
  assert.ok(tread&&landing,'near side landing exists');
  const top=b=>b.y+b.h/2;
  assert.ok(close(top(tread)-top(landing),.01));
  assert.ok(tread.x+tread.w/2-(landing.x-landing.w/2)>.14,'solid overlap at side of last tread');
  assert.ok(landing.x+landing.w/2<=-9.4,'preserve old dock corridor');
  for(const px of [-10.30,-9.70])for(const dz of [-.27,.27]){
    const p=piles.find(q=>close(q.x,px)&&close(q.z,3.22+dz)&&q.rt===.12);
    assert.ok(p&&close(p.y-p.h/2,-3)&&inside(landing,p.x,p.y+p.h/2-.01,p.z),'support intersects landing');
  }
  const start=source.indexOf('  function nearGangwayLayout('),end=source.indexOf('  const nearLayout=',start);
  assert.ok(start>=0&&end>start);
  const layout=new Function(source.slice(start,end)+'\nreturn nearGangwayLayout;')();
  const riverZ=x=>67+Math.sin(x*.018)*12,water=-1.2,rz=riverZ(-88);
  const a=[-92.9,water-.1,riverZ(-92.9)+8.5],b=[-85.1,water-.1,riverZ(-85.1)-8.5];
  const yaw=Math.atan2(b[0]-a[0],b[2]-a[2]),q=layout(...a,yaw,water,rz);
  assert.ok(q.length>6&&q.length<7.1&&Math.abs(Math.tan(q.pitch))<.05);
  for(const x of [-.38,.38]){
    const hx=q.hinge[0]+x*Math.cos(q.yaw)+88,hz=q.hinge[2]-x*Math.sin(q.yaw)-rz;
    assert.ok(Math.abs(hx-landing.x)<landing.w/2&&Math.abs(hz-landing.z)<landing.d/2,'hinge ends sit inside supported footprint');
  }
  for(const x of [-q.width/2,q.width/2]){
    const wx=q.target[0]+x*Math.cos(q.yaw),wz=q.target[2]-x*Math.sin(q.yaw);
    const lx=(wx-a[0])*Math.cos(yaw)-(wz-a[2])*Math.sin(yaw);
    const lz=(wx-a[0])*Math.sin(yaw)+(wz-a[2])*Math.cos(yaw);
    assert.ok(lx>.50&&lx<.84&&lz>-.94&&lz<-.02,'both oblique walking edges overlap deck or sill');
  }
});

test('Far ferry egress follows both authored flights and separates the two holding positions',()=>{
  const {boxes,piles}=dockParts(source);
  const start=source.indexOf('  function ferryFarShoreRoutes(');
  const end=source.indexOf('  boat.userData.ferryFarShoreRoutes=',start);
  assert.ok(start>=0&&end>start,'actual egress function exists');
  const routes=new Function(source.slice(start,end)+'return ferryFarShoreRoutes;')()(
    {landing:[7.88,.43,-6.81]}, {berths:[{candidateIndex:0},{candidateIndex:4}]});
  assert.deepEqual(routes.map(r=>r.candidateIndex),[4,0]);
  const surfaces=boxes.filter(b=>!b.r&&(
    (close(b.x,7.88)&&close(b.w,.96))||
    (close(b.x,8.5)&&close(b.w,2.2))||
    (close(b.x,11)&&(close(b.w,5.2)||close(b.w,5.6)||close(b.w,7.2)))));
  assert.ok(surfaces.length>=42,'actual walking surfaces');
  const radius=.25;
  const overlaps=(p,b)=>Math.hypot(Math.max(0,Math.abs(p[0]-b.x)-b.w/2),
    Math.max(0,Math.abs(p[2]-b.z)-b.d/2))<radius-1e-8;
  for(const route of routes){
    assert.deepEqual(route.path[0],[7.88,.43,-6.81]);
    for(let i=1;i<route.path.length;i++){
      const a=route.path[i-1],b=route.path[i],length=Math.hypot(...b.map((v,j)=>v-a[j]));
      assert.ok(length>0,'no repeated knots');
      const n=Math.ceil(length/.005);
      for(let j=0;j<=n;j++){
        const p=a.map((v,k)=>v+(b[k]-v)*j/n);
        const support=surfaces.filter(q=>overlaps(p,q));
        assert.ok(support.length>0,'footprint has actual support '+p);
        const upper=Math.max(...support.map(q=>q.y+q.h/2));
        assert.ok(p[1]>=upper-1e-8,'continuous guide clears actual treads '+p+' '+upper);
        assert.ok(p[1]-upper<=.17500001,'no rise more than one tread ahead '+p);
        for(const post of piles.filter(q=>close(q.x,7.49)&&close(q.rt,.065))){
          assert.ok(Math.hypot(p[0]-post.x,p[2]-post.z)>=radius+post.rt-1e-8,'return rail post clear');
        }
      }
    }
  }
  const ends=routes.map(r=>r.path.at(-1));
  assert.ok(Math.hypot(ends[0][0]-ends[1][0],ends[0][2]-ends[1][2])>2*radius);
  assert.ok(ends.every(p=>close(p[1],4.945)&&close(p[2],-18.3)));
});


test('Near ferry approach descends the authored stairs from separate holding positions to the exact gangway landing',()=>{
  const {boxes,piles}=dockParts(source);
  const start=source.indexOf('  function ferryNearShoreRoutes(');
  const end=source.indexOf('  boat.userData.ferryNearShoreRoutes=',start);
  assert.ok(start>=0&&end>start,'actual near approach exists');
  const build=new Function(source.slice(start,end)+'return ferryNearShoreRoutes;')();
  const plan={berths:[{candidateIndex:0},{candidateIndex:4}]};
  const landing=[-10,.07,3.22];
  const routes=build({landing},plan);
  assert.deepEqual(routes.map(r=>r.candidateIndex),[0,4]);
  const surfaces=boxes.filter(b=>!b.r&&(
    (close(b.x,-10)&&close(b.w,1.10))||
    (close(b.x,-13)&&(close(b.w,5.2)||close(b.w,5.6)||close(b.w,7.2)))));
  assert.ok(surfaces.length>=28,'actual walking surfaces');
  const radius=.25;
  const overlaps=(p,b)=>Math.hypot(Math.max(0,Math.abs(p[0]-b.x)-b.w/2),
    Math.max(0,Math.abs(p[2]-b.z)-b.d/2))<radius-1e-8;
  // The approach now starts on the Threshold road, outside the Acheron
  // box-only fixture. Include the actual generated road triangles in local
  // coordinates, while retaining all dock checks and the same .175 bound.
  const gs=source.indexOf('  function thresholdRoadVertices(');
  const ge=source.indexOf('  // Solid mainland roads',gs);
  assert.ok(gs>=0&&ge>gs,'actual Threshold road generator');
  const dock=REGIONS.acheron,origin=[dock.x,dock.y,dock.z];
  const vertices=new Function(source.slice(gs,ge)+'return thresholdRoadVertices;')()(REGIONS.threshold,dock);
  const triangles=[];
  for(let j=0;j<vertices.length;j+=9){
    const [a,b,c]=[0,3,6].map(k=>vertices.slice(j+k,j+k+3).map((v,i)=>v-origin[i]));
    const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],den=dx*ez-dz*ex;
    if(Math.abs(den)>1e-9)triangles.push({a,b,c,dx,dz,ex,ez,den});
  }
  assert.ok(triangles.length>0,'nonvertical road faces');
  function roadHeight(x,z){
    let top=-Infinity;
    for(const {a,b,c,dx,dz,ex,ez,den} of triangles){
      const u=((x-a[0])*ez-(z-a[2])*ex)/den,v=(dx*(z-a[2])-dz*(x-a[0]))/den;
      if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)top=Math.max(top,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
    }
    return top;
  }
  for(const route of routes){
    assert.deepEqual(route.path.at(-1),landing);
    for(let i=1;i<route.path.length;i++){
      const a=route.path[i-1],b=route.path[i],length=Math.hypot(...b.map((v,j)=>v-a[j]));
      assert.ok(length>0,'no repeated knots');
      const n=Math.ceil(length/.005);
      for(let j=0;j<=n;j++){
        const p=a.map((v,k)=>v+(b[k]-v)*j/n);
        const support=surfaces.filter(q=>overlaps(p,q));
        let roadTop=roadHeight(p[0],p[2]);
        for(let k=0;k<32;k++){
          const angle=k*Math.PI/16;
          roadTop=Math.max(roadTop,roadHeight(p[0]+radius*Math.cos(angle),p[2]+radius*Math.sin(angle)));
        }
        assert.ok(support.length>0||Number.isFinite(roadTop),'footprint has actual support '+p);
        const upper=Math.max(roadTop,...support.map(q=>q.y+q.h/2));
        assert.ok(p[1]>=upper-1e-8,'guide clears actual treads '+p+' '+upper);
        assert.ok(p[1]-upper<=.17500001,'no rise more than one tread ahead '+p);
        for(const post of piles.filter(q=>close(q.rt,.17)&&q.z>0)){
          assert.ok(Math.hypot(p[0]-post.x,p[2]-post.z)>=radius+post.rt-1e-8,'near rail post clear');
        }
      }
    }
  }
  const starts=routes.map(r=>r.path[0]);
  assert.ok(Math.hypot(starts[0][0]-starts[1][0],starts[0][2]-starts[1][2])>2*radius);
  assert.ok(starts.every(p=>p[2]>23.8&&Number.isFinite(roadHeight(p[0],p[2]))),'starts on actual road outside the portico');
  const holdings=routes.map((r,i)=>r.path.find(p=>close(p[0],i===0?-14.6:-11.4)&&close(p[1],2.145)&&close(p[2],18.3)));
  assert.ok(holdings.every(Boolean),'preserve both original high landing positions');
  assert.ok(Math.hypot(holdings[0][0]-holdings[1][0],holdings[0][2]-holdings[1][2])>2*radius);
  // The same function must preserve the exact absolute landing when the
  // region is translated; the gangway begins at this same world coordinate.
  const offset=[-88,-1.2,67+Math.sin(-88*.018)*12];
  const shifted=build({landing:landing.map((v,i)=>v+offset[i])},plan);
  for(let i=0;i<routes.length;i++){
    assert.deepEqual(shifted[i].path.at(-1),landing.map((v,j)=>v+offset[j]));
    assert.ok(shifted[i].path.every((p,j)=>p.every((v,k)=>close(v,routes[i].path[j][k]+offset[k]))));
  }
});


test('Far ferry holding positions continue over the stone threshold into the actual road surface',()=>{
  const {boxes}=dockParts(source);
  const a=source.indexOf('  function ferryFarShoreRoutes('),b=source.indexOf('  boat.userData.ferryFarShoreRoutes=',a);
  const c=source.indexOf('  function ferryFarRoadRoutes('),d=source.indexOf('  boat.userData.ferryFarRoadRoutes=',c);
  assert.ok(a>=0&&b>a&&c>=0&&d>c,'production shore and road functions exist');
  const shore=new Function(source.slice(a,b)+'return ferryFarShoreRoutes;')();
  const extend=new Function(source.slice(c,d)+'return ferryFarRoadRoutes;')();
  const region={x:-88,y:-1.2,z:67+Math.sin(-88*.018)*12};
  const origin=[region.x,region.y,region.z],world=p=>p.map((v,i)=>v+origin[i]);
  const routes=shore({landing:world([7.88,.43,-6.81])},{berths:[{candidateIndex:0},{candidateIndex:4}]});
  const line=source.split('\n').find(l=>l.startsWith('  path([[REGIONS.acheron.x + 11,'));
  assert.ok(line,'actual road call');
  let roadArgs;
  new Function('path','REGIONS','M',line)((...args)=>{roadArgs=args},{acheron:region},{});
  const gs=source.indexOf('  function northDockRoadVertices('),ge=source.indexOf('  // Retain the actual first upward triangle',gs);
  assert.ok(gs>=0&&ge>gs);
  const build=new Function(source.slice(gs,ge)+'return northDockRoadVertices;')();
  const vertices=build(roadArgs[0],roadArgs[1],roadArgs[4]);
  const first=vertices.slice(0,9);
  const continuations=extend(routes,first);
  assert.deepEqual(continuations.map(r=>r.candidateIndex),[4,0]);
  const platform=boxes.find(q=>close(q.x,11)&&close(q.w,7.2)&&close(q.d,4));
  const threshold=boxes.find(q=>close(q.x,11)&&close(q.w,5.6)&&close(q.d,1.2));
  assert.ok(platform&&threshold);
  const surfaces=[platform,threshold].map(q=>({...q,x:q.x+region.x,y:q.y+region.y,z:q.z+region.z}));
  const triangles=[vertices.slice(0,9),vertices.slice(9,18)].map(v=>[v.slice(0,3),v.slice(3,6),v.slice(6,9)]);
  function height(x,z,tri){
    const [a,b,c]=tri,dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2];
    const den=dx*ez-dz*ex,u=((x-a[0])*ez-(z-a[2])*ex)/den,v=(dx*(z-a[2])-dz*(x-a[0]))/den;
    return u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8?a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]):null;
  }
  const footprint=.25;
  for(let k=0;k<continuations.length;k++){
    const route=continuations[k];
    assert.deepEqual(route.path[0],routes[k].path.at(-1),'no discontinuity at holding position');
    assert.ok(close(route.path.at(-2)[2],region.z-20.4));
    const end=route.path.at(-1);
    assert.ok(end[2]<region.z-20.4-footprint,'end inside road, not at seam');
    assert.ok(triangles.some(tri=>height(end[0],end[2],tri)!==null));
    for(let i=1;i<route.path.length;i++){
      const a=route.path[i-1],b=route.path[i],n=Math.ceil(Math.hypot(...b.map((v,j)=>v-a[j]))/.005);
      assert.ok(n>0);
      for(let j=0;j<=n;j++){
        const p=a.map((v,k)=>v+(b[k]-v)*j/n);
        // Probe the centre and circumference of the conservative footprint
        // against the actual stone boxes and the two upward road triangles.
        for(let m=-1;m<24;m++){
          const x=p[0]+(m<0?0:footprint*Math.cos(m*Math.PI/12)),z=p[2]+(m<0?0:footprint*Math.sin(m*Math.PI/12));
          const tops=surfaces.filter(q=>Math.abs(x-q.x)<=q.w/2+1e-8&&Math.abs(z-q.z)<=q.d/2+1e-8).map(q=>q.y+q.h/2);
          for(const tri of triangles){const y=height(x,z,tri);if(y!==null)tops.push(y);}
          assert.ok(tops.length,'supported footprint '+[x,z]);
          const upper=Math.max(...tops);
          assert.ok(p[1]>=upper-1e-8&&p[1]-upper<=.17500001,'bounded rise/drop '+[p,upper]);
        }
      }
    }
  }
  const ends=continuations.map(r=>r.path.at(-1));
  assert.ok(Math.hypot(ends[0][0]-ends[1][0],ends[0][2]-ends[1][2])>2*footprint);
  assert.deepEqual(extend(routes,[]),[]);
});
