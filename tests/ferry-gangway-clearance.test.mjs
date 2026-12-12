import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ferryPose, ferryTransferTimeline, ferryTransferProgress, ferryTransferSample, ferryFarEgressTimeline, ferryFarEgressSample, ferryNearApproachTimeline, ferryNearApproachSample, ferryPassengerSamples } from '../src/living-clock.js';
import { RIVER, riverCenterZ, REGIONS, PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';
import { createPopulationPlan, sampleProcession, soulPoseAt } from '../src/population-plan.js';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');

const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rx=(p,a)=>[p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a)];
const ry=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];
const rz=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]];
const rotate=(p,r)=>rx(ry(rz(p,r[2]),r[1]),r[0]);
const basis=[[1,0,0],[0,1,0],[0,0,1]];
const block=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,'production extraction boundary: '+a);return source.slice(i,j);};
class Vector3 {
  constructor(x,y,z){Object.assign(this,{x,y,z});}
}
class Group {
  constructor(){this.xyz=[0,0,0];this.rotation={x:0,y:0,z:0};this.position={set:(...p)=>{this.xyz=p;}};}
  add(){}
}
const {crossingStart,crossingEnd,crossingYaw,nearGangwayLayout,farGangwayLayout}=new Function('THREE','waterY','riverZ',
  block('  const ferryDraft =','  // Fixed hinge')+
  block('  function farGangwayLayout(','  const gangwayLayout=')+
  block('  function nearGangwayLayout(','  const nearLayout=')+
  'return {crossingStart,crossingEnd,crossingYaw,nearGangwayLayout,farGangwayLayout};'
)({Vector3},RIVER.waterY,riverCenterZ);
const toArray=v=>[v.x,v.y,v.z];
function authoredObstacles(){
  const boat=new Group(),records=[];
  const box=(parent,w,h,l,material,x=0,y=0,z=0,r=[0,0,0])=>{records.push({parent,size:[w,h,l],center:[x,y,z],r});};
  const M={woodEdge:1,stone:2};
  new Function('boat','box','M',
    block('  for (const z of [-1.2, 0.75])','  // Both settled dock')+
    block('  // Both settled dock','  // Charon is')
  )(boat,box,M);
  // The sill is deliberate walking-surface overlap, not an obstacle.
  const fixed=records.filter(o=>o.center[0]!==.72);
  assert.equal(fixed.length,5,'two benches and three fixed gunwale pieces');
  records.length=0;
  const {boardingGate,oar}=new Function('THREE','boat','box','M',
    block('  const boardingGate =','  batch(oar);')+
    'return {boardingGate,oar};'
  )({Group},boat,box,M);
  const gateAssignment=source.match(/boardingGate\.rotation\.x\s*=\s*[^;]+;/)?.[0];
  assert.ok(gateAssignment,'actual hinge rotation');
  new Function('boardingGate','pose',gateAssignment)(boardingGate,{gateOpen:1});
  assert.equal(records.length,3,'gate, oar shaft and blade');
  return [...fixed,...records].map(({parent,size,center,r})=>{
    const pr=[parent.rotation.x,parent.rotation.y,parent.rotation.z];
    return {c:add(parent.xyz,rotate(center,pr)),axes:basis.map(v=>rotate(rotate(v,r),pr)),h:mul(size,.5)};
  });
}
// Positive SAT separation on a unit axis is a conservative lower bound on
// Euclidean surface distance; a non-positive result is not proof of collision.
function separation(a,b){
  const axes=[...a.axes,...b.axes,...a.axes.flatMap(x=>b.axes.map(y=>cross(x,y)))];
  let gap=-Infinity;
  for(const axis of axes){
    const length=Math.hypot(...axis);if(length<1e-9)continue;
    const n=mul(axis,1/length);
    const radius=o=>o.axes.reduce((s,x,i)=>s+Math.abs(dot(x,n))*o.h[i],0);
    gap=Math.max(gap,Math.abs(dot(sub(a.c,b.c),n))-radius(a)-radius(b));
  }
  return gap;
}
function sweep(layout,boat,yaw){
  const hinge=ry(sub(layout.hinge,toArray(boat)),-yaw),relativeYaw=layout.yaw-yaw;
  const samples=1000,angleRange=Math.abs(Math.PI/2-layout.pitch);
  const obstacles=authoredObstacles();let minimum=Infinity;
  for(let i=0;i<=samples;i++){
    const pitch=Math.PI/2+(layout.pitch-Math.PI/2)*i/samples;
    const axes=basis.map(v=>ry(rx(v,-pitch),relativeYaw));
    const plank={c:add(hinge,mul(axes[2],layout.length/2)),axes,h:[layout.width/2,layout.thickness/2,layout.length/2]};
    for(const o of obstacles)minimum=Math.min(minimum,separation(plank,o));
  }
  // Between samples the maximum displacement of any plank vertex from
  // the closest sampled orientation is bounded by radius * delta angle.
  const sweepRadius=Math.hypot(layout.length,layout.thickness/2);
  return {minimum,bound:minimum-sweepRadius*angleRange/(2*samples)};
}
const cases=[
  ['near',nearGangwayLayout(...toArray(crossingStart),crossingYaw,RIVER.waterY,riverCenterZ(-88)),crossingStart,crossingYaw],
  ['far',farGangwayLayout(...toArray(crossingEnd),crossingYaw,RIVER.waterY,riverCenterZ(-88)),crossingEnd,crossingYaw+Math.PI],
];
for(const [name,layout,boat,yaw] of cases)test(name+' gangway maintains .04 conservative clearance throughout its settled-boat sweep',()=>{
  const result=sweep(layout,boat,yaw);
  assert.ok(result.bound>=.04,name+' conservative clearance '+JSON.stringify(result));
  // Keep the walking tip inside the actual sill opening. The native raycast
  // tests separately verify deck and sill geometry and the animated meshes.
  const tip=ry(sub(layout.target,toArray(boat)),-yaw);
  const axes=basis.map(v=>ry(rx(v,-layout.pitch),layout.yaw-yaw));
  for(const edge of [-layout.width/2,layout.width/2]){
    const p=add(tip,add(mul(axes[0],edge),mul(axes[1],layout.thickness/2)));
    assert.ok(p[0]>.50&&p[0]<.84&&p[2]>-.94&&p[2]<-.02,'walking edge remains in opening');
    assert.ok(p[1]>.485&&p[1]<.51,'walking height remains on sill/deck');
  }
});


// Check the complete authored dock assemblies (not only the boat). A cylinder
// is conservatively enclosed by its largest-radius oriented box. The sole
// deliberate overlap is the plank bearing on its own working landing.
function dockObstacles(){
  const records=[], entry=REGIONS.acheron;
  assert.equal(entry.scale,1);
  const record=(size,x,y,z,r,kind)=>records.push({
    c:[entry.x+x,entry.y+y,entry.z+z],axes:basis.map(v=>rotate(v,r)),
    h:mul(size,.5),local:[x,y,z],kind
  });
  const box=(p,w,h,l,m,x=0,y=0,z=0,r=[0,0,0])=>record([w,h,l],x,y,z,r,'box');
  const cylinder=(p,rt,rb,h,m,x=0,y=0,z=0,n,r=[0,0,0])=>{
    const d=2*Math.max(rt,rb);record([d,h,d],x,y,z,r,'pile');
  };
  const M={wood:1,woodEdge:2,stone:3,shade:4,rock:5,bone:6,light:7};
  // Capture the actual portico columns as well as both dock structures.
  const column=(parent,x,z,base,height,radius=.32)=>{
    cylinder(parent,radius*.79,radius,height-.25,M.bone,x,base+(height-.25)/2,z,10);
    cylinder(parent,radius*1.25,radius*.8,.15,M.light,x,base+height-.18,z,8);
    box(parent,radius*2.8,.14,radius*2.8,M.light,x,base+height-.035,z);
  };
  new Function('addRegion','box','cylinder','column','M',
    block("  addRegion('acheron',","  // Test the ferry")
  )((id,build)=>{assert.equal(id,'acheron');build({});},box,cylinder,column,M);
  return records;
}
for(const [name,l] of cases)test(name+' gangway clears both dock assemblies including recessed pile heads',()=>{
  const obstacles=dockObstacles();
  const bearing=obstacles.filter(o=>o.kind==='box'&&Math.abs(o.local[0]-(name==='near'?-10:7.88))<1e-8
    &&Math.abs(o.h[0]-(name==='near'?.55:.48))<1e-8&&Math.abs(o.h[2]-(name==='near'?.48:.45))<1e-8);
  assert.equal(bearing.length,1,'exclude only its intended bearing landing');
  const landing=bearing[0],top=landing.c[1]+landing.h[1];
  const supports=obstacles.filter(o=>o.kind==='pile'&&Math.abs(o.c[0]-landing.c[0])<.31
    &&Math.abs(o.c[2]-landing.c[2])<.28&&Math.abs(o.h[0]-.15)<1e-8);
  assert.equal(supports.length,4,'all four landing piles remain');
  for(const p of supports){
    const embed=p.c[1]+p.h[1]-(top-2*landing.h[1]);
    assert.ok(embed>=.049999&&embed<=.051,'pile still positively embedded in landing');
    assert.ok(Math.abs(p.c[1]-p.h[1]-(REGIONS.acheron.y-3))<1e-8,'unchanged pile foundation');
  }
  const samples=1000,angleRange=Math.abs(Math.PI/2-l.pitch);
  const error=Math.hypot(l.length,l.thickness/2)*angleRange/(2*samples);
  let minimum=Infinity;
  for(let i=0;i<=samples;i++){
    const p=Math.PI/2+(l.pitch-Math.PI/2)*i/samples;
    const axes=basis.map(v=>ry(rx(v,-p),l.yaw));
    const plank={c:add(l.hinge,mul(axes[2],l.length/2)),axes,h:[l.width/2,l.thickness/2,l.length/2]};
    for(const o of obstacles){
      if(o===landing)continue;
      // The broad phase uses bounding spheres only to skip pairs whose
      // guaranteed distance is already greater than the required margin.
      const sphereGap=Math.hypot(...sub(plank.c,o.c))-Math.hypot(...plank.h)-Math.hypot(...o.h);
      const gap=sphereGap>.1+error?sphereGap:separation(plank,o);
      minimum=Math.min(minimum,gap);
    }
  }
  assert.ok(minimum-error>=.025,name+' conservative dock clearance '+JSON.stringify({minimum,bound:minimum-error}));
});

 // Passenger capacity must include the inboard end of the moving oar, not
 // just the rectangular deck area. Model a conservative passenger box.
function passengerPlan(){
  return new Function(block('  function ferryPassengerPlan(','  boat.userData.ferryPassengerPlan=')+'return ferryPassengerPlan();')();
}
function passengerBox(p,plan){
  return {c:[p[0],p[1]+plan.height/2,p[2]],axes:basis,h:[plan.radius,plan.height/2,plan.radius]};
}
function deckRouteClearance(plan){
  const obstacles=authoredObstacles();
  const parked=[];
  let min=Infinity;
  for(const berth of plan.berths){
    for(let j=1;j<berth.path.length;j++){
      const a=berth.path[j-1],b=berth.path[j],length=Math.hypot(...sub(b,a)),steps=Math.ceil(length/.01);
      for(let k=0;k<=steps;k++){
        const p=add(a,mul(sub(b,a),k/steps)),box=passengerBox(p,plan);
        assert.ok(Math.abs(p[0])+plan.radius<=.625&&Math.abs(p[2])+plan.radius<=1.75,'whole footprint stays on main deck');
        for(const o of [...obstacles,...parked])min=Math.min(min,separation(box,o)-length/(2*steps));
      }
    }
    parked.push(passengerBox(berth.path.at(-1),plan));
  }
  return min;
}
function movingShaftClearance(points,plan){
  const o=authoredObstacles()[6];
  const pivotMatch=source.match(/oar\.position\.set\(([^)]+)\)/);
  assert.ok(pivotMatch,'actual oar pivot');
  const pivot=pivotMatch[1].split(',').map(Number);
  const assignments=source.match(/oar\.rotation\.y = [^;]+;\s*oar\.rotation\.x = [^;]+;/)?.[0];
  assert.ok(assignments,'actual stroke equations');
  const strokeRotation=new Function('oar','strokePhase','pose',assignments+'return [oar.rotation.x,oar.rotation.y,0];');
  let min=Infinity;
  for(let i=0;i<=40;i++)for(let j=0;j<=100;j++){
    const r=strokeRotation({rotation:{}},j*Math.PI*2/100,{stroke:i/40});
    const moving={c:add(pivot,rotate(sub(o.c,pivot),r)),axes:o.axes.map(v=>rotate(v,r)),h:o.h};
    for(const p of points)min=Math.min(min,separation(moving,passengerBox(p,plan)));
  }
  return min;
}
test('Ferry reserves two sequential deck paths and keeps the third candidate waiting',()=>{
  const p=passengerPlan();
  assert.deepEqual(p.berths.map(b=>b.candidateIndex),[0,4]);
  assert.deepEqual(p.reserve,[8]);
  assert.equal(p.radius,.25);
  assert.ok(deckRouteClearance(p)>.025,'positive conservative clearance along both internal routes');
});
test('Occupied ferry berths clear the moving shaft; the third forward slot is not safe to certify',()=>{
  const p=passengerPlan();
  const actual=movingShaftClearance(p.berths.map(b=>b.path.at(-1)),p);
  assert.ok(actual>.15,'sampled moving shaft clearance: '+actual);
  assert.ok(movingShaftClearance([[-.34,.49,-.12]],p)<0,'forward-slot conservative overlap rejects an unverified third berth');
});

 
// Trace the full landing-to-berth centreline against the real authored
// walking surfaces. This checks support, not full-body collision or animation.
function transferRoutes(layout,origin,yaw,plan){
  return new Function(block('  function ferryTransferRoutes(','  const transferPlan=')+'return ferryTransferRoutes;')()(layout,origin,yaw,plan);
}
function deckWalkingSurfaces(){
  const out=[],box=(p,w,h,l,m,x=0,y=0,z=0)=>out.push({c:[x,y,z],h:[w/2,h/2,l/2]});
  const deck=source.match(/box\(boat, 1\.25, [^;]+;/)?.[0];
  const sill=source.match(/box\(boat, 0\.24, [^;]+;/)?.[0];
  assert.ok(deck&&sill,'actual deck and sill calls');
  new Function('boat','box','M',deck+sill)({},box,{dark:1,woodEdge:2});
  return out;
}
function supportAt(p,layout,origin,yaw,landing,surfaces){
  const eps=1e-7,heights=[];
  const inside=(p,b)=>Math.abs(p[0]-b.c[0])<=b.h[0]+eps&&Math.abs(p[2]-b.c[2])<=b.h[2]+eps;
  if(inside(p,landing))heights.push(landing.c[1]+landing.h[1]);
  const q=ry(sub(p,layout.hinge),-layout.yaw);
  const y=(Math.sin(layout.pitch)*q[2]+layout.thickness/2)/Math.cos(layout.pitch);
  const v=rx([q[0],y,q[2]],layout.pitch);
  if(Math.abs(v[0])<=layout.width/2+eps&&v[2]>=-eps&&v[2]<=layout.length+eps)heights.push(layout.hinge[1]+y);
  const local=ry(sub(p,toArray(origin)),-yaw);
  for(const b of surfaces)if(inside(local,b))heights.push(origin.y+b.c[1]+b.h[1]);
  return heights.length?Math.max(...heights):null;
}
for(const [name,layout,origin,yaw] of cases)test(name+' transfer centerlines connect actual landing, plank, sill and both berths without unsupported samples',()=>{
  const plan=passengerPlan(),routes=transferRoutes(layout,origin,yaw,plan);
  assert.deepEqual(routes.map(r=>r.candidateIndex),[0,4]);
  assert.deepEqual(plan.reserve,[8]);
  const landing=dockObstacles().find(o=>o.kind==='box'&&Math.abs(o.local[0]-(name==='near'?-10:7.88))<1e-8
    &&Math.abs(o.h[0]-(name==='near'?.55:.48))<1e-8&&Math.abs(o.h[2]-(name==='near'?.48:.45))<1e-8);
  assert.ok(landing,'actual supported landing');
  const surfaces=deckWalkingSurfaces();
  for(const route of routes){
    assert.deepEqual(route.path[0],layout.landing);
    const end=ry(sub(route.path.at(-1),toArray(origin)),-yaw);
    const berth=plan.berths.find(b=>b.candidateIndex===route.candidateIndex).path.at(-1);
    assert.ok(Math.hypot(...sub(end,berth))<1e-8,'actual berth endpoint');
    for(let i=1;i<route.path.length;i++){
      const a=route.path[i-1],b=route.path[i],n=Math.ceil(Math.hypot(...sub(b,a))/.01);
      assert.ok(n>0,'nondegenerate route segment');
      for(let k=0;k<=n;k++){
        const p=add(a,mul(sub(b,a),k/n)),h=supportAt(p,layout,origin,yaw,landing,surfaces);
        assert.ok(h!==null,'unsupported '+name+' '+JSON.stringify(p));
        assert.ok(Math.abs(p[1]-h)<=.015,'surface contact '+name+' '+JSON.stringify({p,h}));
      }
    }
  }
});
test('Transfer data uses near boarding order and reversed far disembarking order; no third passenger',()=>{
  const plan=passengerPlan(),boat={userData:{ferryPassengerPlan:plan}};
  const [n,f]=cases;
  new Function('boat','nearLayout','gangwayLayout','crossingStart','crossingEnd','crossingYaw',
    block('  function ferryTransferRoutes(','  const nearGangwayRoot='))(
    boat,n[1],f[1],n[2],f[2],n[3]);
  const routes=boat.userData.ferryTransferRoutes;
  assert.deepEqual(routes.boarding.map(r=>r.candidateIndex),[0,4]);
  assert.deepEqual(routes.disembarking.map(r=>r.candidateIndex),[4,0]);
  assert.deepEqual(routes.reserve,[8]);
  for(const r of routes.disembarking)assert.deepEqual(r.path.at(-1),f[1].landing);
  // Both routes must be independent arrays, even where they share a plank.
  const before=routes.boarding[1].path[0][0];
  routes.boarding[0].path[0][0]+=100;
  assert.equal(routes.boarding[1].path[0][0],before);
});

function actualTransferData(){
  const plan=passengerPlan(),boat={userData:{ferryPassengerPlan:plan}},[n,f]=cases;
  new Function('boat','nearLayout','gangwayLayout','crossingStart','crossingEnd','crossingYaw',
    block('  function ferryTransferRoutes(','  const nearGangwayRoot='))(
    boat,n[1],f[1],n[2],f[2],n[3]);
  return boat.userData.ferryTransferRoutes;
}
test('Actual ferry landing routes fit sequentially in fully deployed windows across UTC days',()=>{
  const routes=actualTransferData(),base=Date.UTC(2026,11,3);
  for(const day of [-1,0,1])for(let i=0;i<480;i++){
    const start=base+day*86400000+i*180000,plan=ferryTransferTimeline(start,routes);
    assert.ok(plan,'both full routes must fit at the bounded speed');
    assert.deepEqual(plan.boarding.map(j=>j.candidateIndex),[0,4]);
    assert.deepEqual(plan.disembarking.map(j=>j.candidateIndex),[4,0]);
    assert.deepEqual(plan.reserve,[8]);
    for(const phase of ['boarding','disembarking']){
      const jobs=plan[phase],window=plan.windows[phase];
      assert.ok(jobs[0].start>=window[0]+.249999);
      assert.ok(jobs[1].end<=window[1]-.249999);
      assert.ok(jobs[1].start-jobs[0].end>=.249999);
      for(const j of jobs){
        assert.ok(j.speed===1.6&&j.ramp>0);
        const at=s=>ferryTransferProgress(start+s*1000,plan);
        const a=at(j.start+.001),b=at((j.start+j.end)/2),c=at(j.end-.001);
        assert.equal(a.candidateIndex,j.candidateIndex);
        assert.equal(b.phase,phase);
        assert.ok(a.progress<.001&&Math.abs(b.progress-.5)<.001&&c.progress>.999);
        for(const t of [j.start+.001,(j.start+j.end)/2,j.end-.001]){
          const p=ferryPose(start+t*1000);
          assert.ok(p.moored&&p.gateOpen===1&&p[phase==='boarding'?'nearGangway':'farGangway']===1);
        }
        const mid=(j.start+j.end)/2;
        assert.ok((at(mid+.001).progress-at(mid-.001).progress)*j.length/.002<=1.601);
      }
      assert.equal(ferryTransferProgress(start+(jobs[0].end+.1)*1000,plan),null);
    }
    assert.equal(ferryTransferProgress(start+180000,plan),null,'stale plan must not replay');
  }
});
test('Exact Dec 8 narrow far window finishes both landing routes before the gangway folds',()=>{
  const start=Date.UTC(2026,11,8,20,15),routes=actualTransferData();
  const plan=ferryTransferTimeline(start,routes);
  assert.ok(plan);
  assert.ok(plan.windows.disembarking[1]-plan.windows.disembarking[0]<10.01);
  assert.ok(start+plan.disembarking[1].end*1000<Date.parse('2026-12-08T20:16:29.027Z'));
  const t=Date.parse('2026-12-08T20:16:29.527Z');
  assert.equal(ferryTransferProgress(t,plan),null);
  const mid=start+(plan.disembarking[0].start+plan.disembarking[0].end)*500;
  assert.deepEqual(ferryTransferProgress(mid,plan),ferryTransferProgress(mid,ferryTransferTimeline(mid,routes)));
});
test('Transfer timing fails closed for malformed routes and an overlong far path',()=>{
  const routes=actualTransferData(),stamp=Date.UTC(2026,11,3);
  routes.disembarking[0].path[1][0]+=100;
  assert.equal(ferryTransferTimeline(stamp,routes),null);
  const duplicate=actualTransferData();duplicate.reserve.push(0);
  assert.equal(ferryTransferTimeline(stamp,duplicate),null);
  const invalid=actualTransferData();invalid.boarding[0].path[0][1]=NaN;
  assert.equal(ferryTransferTimeline(stamp,invalid),null);
  assert.equal(ferryTransferTimeline(stamp,null),null);
});

test('Active transfer contact point follows actual 3D route length without jumping at joints',()=>{
  const routes=actualTransferData(),base=Date.UTC(2026,11,8,20,15);
  const timeline=ferryTransferTimeline(base,routes);
  assert.ok(timeline);
  for(const phase of ['boarding','disembarking'])for(const job of timeline[phase]){
    const route=routes[phase].find(r=>r.candidateIndex===job.candidateIndex);
    let previous=null;
    const duration=job.end-job.start;
    for(let i=0;i<=1000;i++){
      const local=job.start+.001+(duration-.002)*i/1000;
      const stamp=base+local*1000;
      const sample=ferryTransferSample(stamp,timeline,routes);
      assert.ok(sample&&sample.candidateIndex===job.candidateIndex);
      const a=route.path[sample.segment],b=route.path[sample.segment+1];
      const prefix=route.path.slice(0,sample.segment+1).reduce((s,p,j,arr)=>j?s+Math.hypot(...sub(p,arr[j-1])):s,0);
      assert.ok(Math.abs(prefix+Math.hypot(...sub(sample.position,a))-sample.distance)<1e-8);
      assert.ok(Math.abs(Math.hypot(...sub(sample.position,a))+Math.hypot(...sub(sample.position,b))-Math.hypot(...sub(b,a)))<1e-8);
      if(previous){
        assert.ok(sample.distance>=previous.distance);
        assert.ok(Math.hypot(...sub(sample.position,previous.position))<=sample.distance-previous.distance+1e-8);
      }else assert.ok(Math.hypot(...sub(sample.position,route.path[0]))<.00001);
      if(i===1000)assert.ok(Math.hypot(...sub(sample.position,route.path.at(-1)))<.00001);
      previous=sample;
    }
  }
});
test('Transfer contact sampling is deterministic, fails closed for stale data and half-open bridges',()=>{
  const routes=actualTransferData(),base=Date.UTC(2026,11,8,20,15);
  const timeline=ferryTransferTimeline(base,routes),job=timeline.disembarking[0];
  const stamp=base+(job.start+job.end)*500;
  const first=ferryTransferSample(stamp,timeline,routes);
  assert.ok(first);
  assert.equal(ferryTransferSample(Date.parse('2026-12-08T20:16:29.527Z'),timeline,routes),null);
  assert.equal(ferryTransferSample(base+180000,timeline,routes),null);
  assert.equal(ferryTransferSample(stamp,timeline,null),null);
  assert.deepEqual(first,ferryTransferSample(stamp,ferryTransferTimeline(stamp,routes),routes));
  const bad=actualTransferData();bad.disembarking[0].path[1][0]+=10;
  assert.equal(ferryTransferSample(stamp,timeline,bad),null);
  const duplicate=actualTransferData();duplicate.disembarking.push(duplicate.disembarking[0]);
  assert.equal(ferryTransferSample(stamp,timeline,duplicate),null);
});

test('Transfer rejects a displaced or reversed same-length route without changing its valid UTC sample',()=>{
  const routes=actualTransferData(),base=Date.UTC(2026,11,8,20,15);
  const timeline=ferryTransferTimeline(base,routes);
  for(const phase of ['boarding','disembarking'])for(const job of timeline[phase]){
    const stamp=base+(job.start+job.end)*500;
    const original=ferryTransferSample(stamp,timeline,routes);
    assert.ok(original);
    const moved=actualTransferData();
    const route=moved[phase].find(r=>r.candidateIndex===job.candidateIndex);
    // Rigid translation by a binary-exact .25 preserves every segment length.
    const length=path=>path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(...sub(p,path[i])),0);
    route.path=route.path.map(p=>[p[0],p[1]+.25,p[2]]);
    assert.ok(Math.abs(length(route.path)-job.length)<1e-8);
    assert.equal(ferryTransferSample(stamp,timeline,moved),null,'stale geometry must not move contact above deck');
    const reversed=actualTransferData();
    reversed[phase].find(r=>r.candidateIndex===job.candidateIndex).path.reverse();
    assert.equal(ferryTransferSample(stamp,timeline,reversed),null,'reversed coordinates must not pass on equal length');
    assert.deepEqual(ferryTransferSample(stamp,timeline,actualTransferData()),original);
  }
});
test('Transfer rejects missing or sparse route coordinates and missing active phase jobs',()=>{
  const routes=actualTransferData(),base=Date.UTC(2026,11,8,20,15);
  const timeline=ferryTransferTimeline(base,routes),job=timeline.disembarking[0];
  const stamp=base+(job.start+job.end)*500;
  const sparse=actualTransferData();
  delete sparse.disembarking[0].path[1];
  assert.equal(ferryTransferTimeline(base,sparse),null);
  assert.equal(ferryTransferSample(stamp,timeline,sparse),null);
  const incomplete=actualTransferData();
  delete incomplete.disembarking[0].path[1][1];
  assert.equal(ferryTransferTimeline(base,incomplete),null);
  assert.equal(ferryTransferSample(stamp,timeline,incomplete),null);
  assert.equal(ferryTransferProgress(stamp,{...timeline,disembarking:null}),null);
  assert.equal(ferryTransferSample(stamp,{...timeline,disembarking:null},routes),null);
});

function actualFarEgressData(){
  const routes=actualTransferData(),plan=passengerPlan(),layout=cases[1][1];
  const shore=new Function(block('  function ferryFarShoreRoutes(','  boat.userData.ferryFarShoreRoutes=')+'return ferryFarShoreRoutes;')()(layout,plan);
  const line=source.split('\n').find(l=>l.startsWith('  path([[REGIONS.acheron.x + 11,'));
  assert.ok(line);
  const build=new Function(block('  function northDockRoadVertices(','  // Retain the actual first upward triangle')+'return northDockRoadVertices;')();
  let surface;
  new Function('path','REGIONS','M',line)((p,w,m,d,s)=>{surface=build(p,w,s).slice(0,9);},REGIONS,{});
  const road=new Function(block('  function ferryFarRoadRoutes(','  boat.userData.ferryFarRoadRoutes=')+'return ferryFarRoadRoutes;')()(shore,surface);
  return {routes,shore,road};
}
test('Far egress starts at each actual disembark endpoint, clears the next passenger and holds distinct road endpoints',()=>{
  const {routes,shore,road}=actualFarEgressData(),base=Date.UTC(2026,11,8,20,15);
  const transfer=ferryTransferTimeline(base,routes),plan=ferryFarEgressTimeline(base,transfer,routes,shore,road);
  assert.ok(plan);
  assert.deepEqual(plan.jobs.map(j=>j.candidateIndex),[4,0]);
  for(const [i,j] of plan.jobs.entries()){
    assert.equal(j.start,transfer.disembarking[i].end);
    assert.deepEqual(j.path[0],routes.disembarking[i].path.at(-1));
    assert.deepEqual(j.path.at(-1),road[i].path.at(-1));
    assert.ok(j.end<180);
  }
  for(let t=plan.jobs[0].start+.001;t<179.9;t+=.025){
    const stamp=base+t*1000,samples=ferryFarEgressSample(stamp,plan),cross=ferryTransferSample(stamp,transfer,routes);
    const actors=samples.map(s=>s.position);
    if(cross?.phase==='disembarking'&&!samples.some(s=>s.candidateIndex===cross.candidateIndex))actors.push(cross.position);
    if(actors.length===2)assert.ok(Math.hypot(actors[0][0]-actors[1][0],actors[0][2]-actors[1][2])>.5,'robe footprints must not overlap');
  }
  const end=ferryFarEgressSample(base+179000,plan);
  assert.ok(end.length===2&&end.every(p=>p.arrived));
  assert.deepEqual(end.map(p=>p.position),road.map(r=>r.path.at(-1)));
  assert.deepEqual(ferryFarEgressSample(base+180000,plan),[]);
});
test('Far egress plans fit across UTC days and reject discontinuous or altered geometry',()=>{
  const {routes,shore,road}=actualFarEgressData(),base=Date.UTC(2026,11,3);
  for(const day of [-1,0,5])for(let i=0;i<480;i++){
    const stamp=base+day*86400000+i*180000,transfer=ferryTransferTimeline(stamp,routes);
    const plan=ferryFarEgressTimeline(stamp,transfer,routes,shore,road);
    assert.ok(plan&&plan.jobs.every(j=>j.end<180));
    const t=stamp+(plan.jobs[0].start+1)*1000;
    assert.deepEqual(ferryFarEgressSample(t,plan),ferryFarEgressSample(t,ferryFarEgressTimeline(t,transfer,routes,shore,road)));
  }
  const transfer=ferryTransferTimeline(base,routes),bad=JSON.parse(JSON.stringify(shore));
  bad[0].path[0][0]+=.1;
  assert.equal(ferryFarEgressTimeline(base,transfer,routes,bad,road),null);
  const wrong=JSON.parse(JSON.stringify(road));wrong[0].path[0][1]+=.1;
  assert.equal(ferryFarEgressTimeline(base,transfer,routes,shore,wrong),null);
});

function actualNearApproachData(){
  const routes=actualTransferData(),plan=passengerPlan(),layout=cases[0][1];
  const shore=new Function(block('  function ferryNearShoreRoutes(','  boat.userData.ferryNearShoreRoutes=')+'return ferryNearShoreRoutes;')()(layout,plan);
  return {routes,shore};
}
test('Near approach starts in the preceding UTC slot and meets each boarding job without footprint overlap',()=>{
  const {routes,shore}=actualNearApproachData(),base=Date.UTC(2026,11,8,20,15);
  const transfer=ferryTransferTimeline(base,routes),plan=ferryNearApproachTimeline(base,transfer,routes,shore);
  assert.ok(plan);
  assert.deepEqual(plan.jobs.map(j=>j.candidateIndex),[0,4]);
  assert.ok(plan.jobs[0].start<0&&plan.jobs[1].start<0);
  for(const [i,j] of plan.jobs.entries()){
    assert.equal(j.end,transfer.boarding[i].start);
    assert.deepEqual(j.path[0],shore[i].path[0]);
    assert.deepEqual(j.path.at(-1),routes.boarding[i].path[0]);
    const at=ferryNearApproachSample(base+(j.end-.001)*1000,plan).find(s=>s.candidateIndex===j.candidateIndex);
    assert.ok(at&&Math.hypot(...at.position.map((v,k)=>v-j.path.at(-1)[k]))<.001);
  }
  const before=ferryNearApproachSample(base-1,plan),after=ferryNearApproachSample(base,plan);
  assert.equal(before.length,2);assert.equal(after.length,2);
  for(const p of before){
    const q=after.find(s=>s.candidateIndex===p.candidateIndex);
    assert.ok(Math.hypot(...p.position.map((v,k)=>v-q.position[k]))<=.00161);
  }
  for(let t=plan.jobs[0].start+.001;t<plan.jobs[1].end;t+=.025){
    const stamp=base+t*1000,actors=ferryNearApproachSample(stamp,plan);
    const crossing=ferryTransferSample(stamp,transfer,routes);
    if(crossing?.phase==='boarding'&&!actors.some(s=>s.candidateIndex===crossing.candidateIndex))actors.push(crossing);
    if(actors.length===2)assert.ok(Math.hypot(actors[0].position[0]-actors[1].position[0],actors[0].position[2]-actors[1].position[2])>.5,'approach and boarding robes must not overlap at '+t);
  }
  assert.deepEqual(ferryNearApproachSample(base+180000,plan),[]);
});
test('Near approach is deterministic over UTC days, rejects mismatched seams and reserves the third shade',()=>{
  const {routes,shore}=actualNearApproachData(),base=Date.UTC(2026,11,3);
  for(const day of [-1,0,5])for(let i=0;i<480;i++){
    const stamp=base+day*86400000+i*180000,transfer=ferryTransferTimeline(stamp,routes);
    const plan=ferryNearApproachTimeline(stamp,transfer,routes,shore);
    assert.ok(plan&&plan.jobs.every(j=>j.start<0&&j.end>=0));
    const t=stamp-1000;
    assert.deepEqual(ferryNearApproachSample(t,plan),ferryNearApproachSample(t,ferryNearApproachTimeline(t+2000,transfer,routes,shore)));
    assert.ok(ferryNearApproachSample(t,plan).every(s=>s.slot===plan.slot&&!transfer.reserve.includes(s.candidateIndex)));
  }
  const transfer=ferryTransferTimeline(base,routes),bad=JSON.parse(JSON.stringify(shore));
  bad[0].path.at(-1)[1]+=.1;
  assert.equal(ferryNearApproachTimeline(base,transfer,routes,bad),null);
  assert.equal(ferryNearApproachTimeline(base,transfer,routes,[shore[0],shore[0]]),null);
  assert.equal(ferryNearApproachTimeline(base+180000,transfer,routes,shore),null);
  assert.equal(ferryNearApproachTimeline(base,transfer,{...routes,boarding:[{candidateIndex:0,path:null},routes.boarding[1]]},shore),null);
});

test('Composed ferry contact identity survives the UTC boundary and retains boat-local berths',()=>{
  const {routes,shore,road}=actualFarEgressData(),near=actualNearApproachData().shore;
  const base=Date.UTC(2026,11,8,20,15),berths=passengerPlan();
  const get=stamp=>{
    const transfer=ferryTransferTimeline(stamp,routes);
    const a=ferryNearApproachTimeline(stamp,transfer,routes,near);
    const e=ferryFarEgressTimeline(stamp,transfer,routes,shore,road);
    const next=stamp+180000,na=ferryNearApproachTimeline(next,ferryTransferTimeline(next,routes),routes,near);
    return ferryPassengerSamples(stamp,transfer,berths,
      [...ferryNearApproachSample(stamp,a),...ferryNearApproachSample(stamp,na)],
      ferryTransferSample(stamp,transfer,routes),ferryFarEgressSample(stamp,e));
  };
  const before=get(base-1),after=get(base);
  const slot=ferryPose(base).slot;
  assert.equal(before.length,4);assert.equal(after.length,2);
  for(const p of after){
    const q=before.find(s=>s.id===p.id);
    assert.ok(q&&Math.hypot(...sub(p.position,q.position))<=.00161);
    assert.equal(p.slot,slot);
  }
  const plan=ferryTransferTimeline(base,routes);
  const stamp=base+(ferryPose(base).depart+1)*1000;
  const aboard=get(stamp);
  assert.equal(aboard.length,2);
  for(const p of aboard){
    assert.equal(p.phase,'aboard');assert.equal(p.frame,'boat');
    assert.deepEqual(p.position,berths.berths.find(b=>b.candidateIndex===p.candidateIndex).path.at(-1));
  }
  for(const phase of ['boarding','disembarking'])for(const j of plan[phase]){
    const p=get(base+(j.start+j.end)*500).find(s=>s.candidateIndex===j.candidateIndex);
    assert.ok(p);assert.equal(p.phase,phase);assert.equal(p.frame,'world');
  }
  const close=get(Date.parse('2026-12-08T20:16:29.527Z'));
  assert.equal(close.length,2);assert.ok(close.every(p=>p.phase==='egress'));
  for(const day of [-1,0,5])for(let t=0;t<180;t+=.25){
    const time=base+day*86400000+t*1000,records=get(time);
    assert.ok(records.length===2||records.length===4,'complete pair at '+new Date(time).toISOString());
    assert.equal(new Set(records.map(p=>p.id)).size,records.length);
    assert.ok(records.every(p=>!berths.reserve.includes(p.candidateIndex)));
    assert.deepEqual(records,get(time));
  }
});
test('Composed contacts fail closed on missing transfer data or ambiguous role samples',()=>{
  const {routes,shore}=actualNearApproachData(),base=Date.UTC(2026,11,8,20,15);
  const transfer=ferryTransferTimeline(base,routes),plan=ferryNearApproachTimeline(base,transfer,routes,shore);
  const samples=ferryNearApproachSample(base,plan),berths=passengerPlan();
  assert.equal(ferryPassengerSamples(base,transfer,berths,samples,null,[]).length,2);
  assert.deepEqual(ferryPassengerSamples(base,transfer,berths,[...samples,samples[0]],null,[]),[]);
  assert.deepEqual(ferryPassengerSamples(base,transfer,berths,[],null,[]),[]);
  const active=base+(transfer.boarding[0].start+.01)*1000;
  assert.deepEqual(ferryPassengerSamples(active,transfer,berths,ferryNearApproachSample(active,plan),null,[]),[]);
});

test('Ferry endpoint appearance stays stationary and fades before the UTC identity is recycled',()=>{
  const {routes,shore,road}=actualFarEgressData(),near=actualNearApproachData().shore;
  const base=Date.UTC(2026,11,8,20,15),berths=passengerPlan();
  const get=stamp=>{
    const transfer=ferryTransferTimeline(stamp,routes);
    const a=ferryNearApproachTimeline(stamp,transfer,routes,near);
    const e=ferryFarEgressTimeline(stamp,transfer,routes,shore,road);
    const next=stamp+180000,na=ferryNearApproachTimeline(next,ferryTransferTimeline(next,routes),routes,near);
    return ferryPassengerSamples(stamp,transfer,berths,
      [...ferryNearApproachSample(stamp,a),...ferryNearApproachSample(stamp,na)],
      ferryTransferSample(stamp,transfer,routes),ferryFarEgressSample(stamp,e));
  };
  for(const day of [-1,0,5]){
    const stamp=base+day*86400000,transfer=ferryTransferTimeline(stamp,routes);
    const a=ferryNearApproachTimeline(stamp,transfer,routes,near);
    const e=ferryFarEgressTimeline(stamp,transfer,routes,shore,road);
    for(const j of a.jobs){
      const id=a.slot+':'+j.candidateIndex;
      const sample=t=>get(stamp+t*1000).find(p=>p.id===id);
      const hidden=sample(j.start-2.001);
      assert.ok(!hidden||hidden.gain===0);
      const half=sample(j.start-1),full=sample(j.start);
      assert.ok(half&&Math.abs(half.gain-.5)<.000001&&half.phase==='waiting');
      assert.deepEqual(half.position,j.path[0]);
      assert.ok(full&&full.gain>.999999);
      assert.ok(Math.hypot(...sub(full.position,j.path[0]))<.000001);
      assert.equal(sample(j.start+.1).gain,1);
    }
    for(const j of e.jobs){
      const id=e.slot+':'+j.candidateIndex;
      const sample=t=>get(stamp+t*1000).find(p=>p.id===id);
      assert.equal(sample(j.end-.1).gain,1);
      const half=sample(j.end+1),gone=sample(j.end+2.001);
      assert.ok(half&&Math.abs(half.gain-.5)<.000001&&half.phase==='arrived');
      assert.deepEqual(half.position,j.path.at(-1));
      assert.equal(gone.gain,0);
      assert.deepEqual(gone.position,j.path.at(-1));
      assert.equal(sample(179.999).gain,0);
      assert.equal(sample(180),undefined);
    }
    for(const phase of ['boarding','disembarking'])for(const j of transfer[phase]){
      const p=get(stamp+(j.start+j.end)*500).find(p=>p.candidateIndex===j.candidateIndex&&p.slot===transfer.slot);
      assert.equal(p.gain,1,'never fade on a moving bridge');
    }
    assert.ok(get(stamp+(ferryPose(stamp).depart+1)*1000).every(p=>p.gain===1));
  }
});
test('Composed contacts reject invalid endpoint visibility instead of exposing a partial travelling pair',()=>{
  const {routes,shore}=actualNearApproachData(),base=Date.UTC(2026,11,8,20,15);
  const transfer=ferryTransferTimeline(base,routes),plan=ferryNearApproachTimeline(base,transfer,routes,shore);
  const samples=ferryNearApproachSample(base,plan);
  for(const gain of [undefined,NaN,Infinity,-.01,1.01]){
    assert.deepEqual(ferryPassengerSamples(base,transfer,passengerPlan(),
      [{...samples[0],gain},samples[1]],null,[]),[]);
  }
});

test('Actual UTC shore-to-bridge and bridge-to-shore headings are continuous for both ferry roles',()=>{
  const near=actualNearApproachData(),far=actualFarEgressData();
  const routes=near.routes,base=Date.UTC(2026,11,8,20,15);
  const transfer=ferryTransferTimeline(base,routes);
  const approach=ferryNearApproachTimeline(base,transfer,routes,near.shore);
  const egress=ferryFarEgressTimeline(base,transfer,far.routes,far.shore,far.road);
  assert.ok(approach&&egress);
  const data={ferryNearShoreRoutes:near.shore,ferryTransferRoutes:routes,ferryFarEgressTiming:egress};
  const walkingYaw=new Function(block('  function ferryPassengerYaw(','  function updateFerryPassengers(')+'return ferryPassengerWalkingYaw;')();
  const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  for(const id of [0,4]){
    const b=transfer.boarding.find(j=>j.candidateIndex===id),d=transfer.disembarking.find(j=>j.candidateIndex===id);
    for(const [t,left,right] of [[b.start,'approach','boarding'],[d.end,'disembarking','egress']]){
      const before=base+t*1000-1,after=base+t*1000+1;
      const a=left==='approach'?ferryNearApproachSample(before,approach).find(q=>q.candidateIndex===id):ferryTransferSample(before,transfer,routes);
      const z=right==='boarding'?ferryTransferSample(after,transfer,routes):ferryFarEgressSample(after,egress).find(q=>q.candidateIndex===id);
      assert.ok(a&&z&&a.candidateIndex===id&&z.candidateIndex===id,'actual phase samples');
      const y1=walkingYaw({...a,phase:left},data),y2=walkingYaw({...z,phase:right},data);
      assert.ok(Number.isFinite(y1)&&Number.isFinite(y2));
      assert.ok(angle(y1,y2)<.03,'heading seam '+id+' '+left+' -> '+right+': '+angle(y1,y2));
      assert.ok(Math.hypot(...sub(a.position,z.position))<.01,'contact unchanged across seam');
    }
  }
});


test('Actual UTC deck headings meet both walking contacts and turn continuously at the far dock',()=>{
  const near=actualNearApproachData(),far=actualFarEgressData(),routes=near.routes;
  const {walking,deck}=new Function(block('  function ferryPassengerYaw(','  function updateFerryPassengers(')+'return {walking:ferryPassengerWalkingYaw,deck:ferryPassengerDeckYaw};')();
  const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  const base=Date.UTC(2026,11,8,20,15);
  for(const day of [-1,0,5]){
    const stamp=base+day*86400000,transfer=ferryTransferTimeline(stamp,routes),pose=ferryPose(stamp);
    const data={ferryNearShoreRoutes:near.shore,ferryTransferRoutes:routes,ferryFarEgressTiming:ferryFarEgressTimeline(stamp,transfer,routes,far.shore,far.road)};
    assert.ok(transfer&&data.ferryFarEgressTiming);
    for(const id of [0,4]){
      const b=transfer.boarding.find(j=>j.candidateIndex===id),d=transfer.disembarking.find(j=>j.candidateIndex===id);
      const p={candidateIndex:id,phase:'aboard',frame:'boat',position:passengerPlan().berths.find(r=>r.candidateIndex===id).path.at(-1)};
      const yaw=t=>deck(p,data,crossingYaw+ferryPose(stamp+t*1000).turn,crossingYaw);
      const entering=ferryTransferSample(stamp+b.end*1000-1,transfer,routes);
      const leaving=ferryTransferSample(stamp+d.start*1000+1,transfer,routes);
      assert.ok(entering&&leaving&&entering.candidateIndex===id&&leaving.candidateIndex===id);
      assert.ok(angle(walking(entering,data),yaw(b.end+.001))<.03,'board to berth '+id);
      assert.ok(angle(yaw(d.start-.001),walking(leaving,data))<.03,'berth to exit '+id);
      const before=JSON.stringify(p),start=yaw(pose.far);
      let last=start;
      for(let i=1;i<=240;i++){
        const current=yaw(pose.far+12*i/240);
        assert.ok(Number.isFinite(current)&&angle(current,last)<.04,'continuous far turn');
        last=current;
      }
      assert.equal(yaw(pose.far),start,'seek deterministic');
      assert.equal(JSON.stringify(p),before,'contact record unchanged');
    }
  }
});

test('Near road staging crosses the authored road, sill and upper landing with supported robe footprints',()=>{
  const {shore}=actualNearApproachData(),plan=passengerPlan(),dock=REGIONS.acheron;
  const vertices=new Function(block('  function thresholdRoadVertices(','  // Solid mainland roads')+
    'return thresholdRoadVertices;')()(REGIONS.threshold,dock);
  const obstacles=dockObstacles();
  const floors=obstacles.filter(o=>o.kind==='box'&&o.c[1]+o.h[1]<=dock.y+2.145+1e-8&&
    o.axes.every((v,i)=>v.every((n,j)=>Math.abs(n-basis[i][j])<1e-9)));
  const roadHeight=(x,z)=>{
    let h=-Infinity;
    for(let i=0;i<vertices.length;i+=9){
      const a=vertices.slice(i,i+3),b=vertices.slice(i+3,i+6),c=vertices.slice(i+6,i+9);
      const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-9)continue;
      const u=((x-a[0])*ez-(z-a[2])*ex)/det,v=(dx*(z-a[2])-dz*(x-a[0]))/det;
      if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)h=Math.max(h,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
    }
    return h;
  };
  for(const route of shore){
    const path=route.path.slice(0,8);
    const queue=PROCESSION_ROUTES.find(r=>r.id==='waiting-shore');
    assert.ok(queue&&Math.hypot(path[0][0]-queue.points.at(-1)[0],path[0][2]-queue.points.at(-1)[2])<queue.width/2,'staging centre reaches the actual queue corridor');
    assert.ok(path[0][2]>dock.z+25,'new start outside the portico on the existing road');
    assert.ok(Math.abs(path[2][2]-(dock.z+24.2))<1e-8,'preserve old road approach start');
    assert.ok(Math.abs(path[3][2]-(dock.z+20.4))<1e-8,'actual road/sill seam');
    assert.ok(Math.abs(path[7][2]-(dock.z+18.3))<1e-8,'preserve original upper landing contact');
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j],n=Math.ceil(Math.hypot(...sub(b,a))/.025);
      for(let k=0;k<=n;k++){
        const p=add(a,mul(sub(b,a),k/n)),body=passengerBox(p,plan);
        for(let i=0;i<32;i++){
          const angle=i*Math.PI/16,x=p[0]+plan.radius*Math.cos(angle),z=p[2]+plan.radius*Math.sin(angle);
          let h=roadHeight(x,z);
          for(const o of floors)if(Math.abs(x-o.c[0])<=o.h[0]+1e-8&&Math.abs(z-o.c[2])<=o.h[2]+1e-8)h=Math.max(h,o.c[1]+o.h[1]);
          assert.ok(Number.isFinite(h),'no unsupported footprint '+JSON.stringify({p,x,z}));
          assert.ok(p[1]-h>=-1e-7&&p[1]-h<=.21,'no penetration or unsupported rise '+JSON.stringify({p,h}));
          if(j<=2)assert.ok(p[1]-roadHeight(x,z)<=.04000001,'queue-facing road hem guide within .04');
          if(j===3&&z>=dock.z+20.4)assert.ok(p[1]-roadHeight(x,z)<=.035,'road hem guide within .035');
        }
        for(const o of obstacles)assert.ok(separation(body,o)>=-1e-7,'conservative body intersects dock/portico '+JSON.stringify({p,o}));
      }
    }
  }
});


// Exact prior browser evidence must remain valid after prepending the queue road.
test('Queue-facing staging preserves prior road and sill UTC contacts',()=>{
  const {routes,shore}=actualNearApproachData(),base=Date.UTC(2026,11,8,20,15);
  const transfer=ferryTransferTimeline(base,routes),plan=ferryNearApproachTimeline(base,transfer,routes,shore);
  const expected=[[0,'20:14:44.156',[-102.72,.77,77.30072874254454]],[0,'20:14:45.885',[-102.72,.857962016339904,74.59083479925036]],[4,'20:14:48.259',[-102.08,.77,77.30063513101139]],[4,'20:14:49.988',[-102.08,.8580468067029404,74.59079603794154]]];
  for(const [id,time,position] of expected){
    const p=ferryNearApproachSample(Date.parse('2026-12-08T'+time+'Z'),plan).find(s=>s.candidateIndex===id);
    assert.ok(p&&!p.waiting&&p.gain===1);
    assert.ok(Math.hypot(...sub(p.position,position))<.002,'prior capture contact retained '+time);
  }
});

// Keep the ambient procession outside the ferry's supported boarding pocket.
// The atlas/corridor endpoint remains available for the future identity handoff.
test('Waiting-shore crowd leaves a clear ferry staging pocket without losing population identities',()=>{
  const {shore}=actualNearApproachData();
  const routes=PROCESSION_ROUTES, crowd=createPopulationPlan({districts:CROWD_DISTRICTS,routes});
  const original=createPopulationPlan({districts:CROWD_DISTRICTS,routes:routes.map(r=>{
    const {terminalClearance,...rest}=r;return rest;
  })});
  const key='waiting-shore',route=crowd.routes.find(r=>r.id===key),authored=routes.find(r=>r.id===key);
  assert.equal(crowd.total,4800);assert.deepEqual(crowd.distribution,original.distribution);
  assert.deepEqual(crowd.records.map(r=>r.id),original.records.map(r=>r.id));
  assert.deepEqual(crowd.records.filter(r=>r.zoneId!==key),original.records.filter(r=>r.zoneId!==key));
  assert.equal(crowd.records.filter(r=>r.zoneId===key).length,330);
  assert.ok(Math.abs(route.length-(original.routes.find(r=>r.id===key).length-5))<1e-8);
  assert.deepEqual(authored.points.at(-1),[-105,.7,85]);
  // Conservative horizontal envelope: ferry robe radius .25 plus a crowd
  // robe up to .31 * 1.83/1.7 * 1.10, with extra tolerance for sampling.
  const clearance=.65;
  const dist=(p,a,b)=>{const dx=b[0]-a[0],dz=b[2]-a[2],u=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz)));return Math.hypot(p.x-a[0]-u*dx,p.z-a[2]-u*dz);};
  for(let i=0;i<=Math.ceil(route.length/.05);i++)for(const lateral of [-route.width*.5,0,route.width*.5]){
    const p=sampleProcession(route,route.length*i/Math.ceil(route.length/.05),lateral);
    for(const {path} of shore)assert.ok(dist(p,path[0],path[1])>clearance,'ambient lane overlaps reserved boarding pocket');
  }
  for(const record of crowd.records.filter(r=>r.zoneId===key))for(const t of [0,13,60,145,86400,1790000000]){
    const p=soulPoseAt(record,t);
    for(const {path} of shore)assert.ok(dist(p,path[0],path[1])>clearance,'crowd record enters staging pocket '+record.id);
  }
});


// A passenger box translates without changing its conservative orientation.
// Intersect the SAT time intervals on every separating axis, so a thin rail
// between two sampled poses cannot escape detection. Touching a tread is not
// a penetration; keep the same numerical tolerance as the road tests.
function sweptPassengerOverlap(a,b,plan,o){
  const box=passengerBox(a,plan),velocity=sub(b,a);
  let lo=0,hi=1;
  for(const axis of [...basis,...o.axes,...basis.flatMap(x=>o.axes.map(y=>cross(x,y)))]){
    const length=Math.hypot(...axis);
    if(length<1e-9)continue;
    const n=mul(axis,1/length);
    const radius=v=>v.axes.reduce((sum,x,i)=>sum+Math.abs(dot(x,n))*v.h[i],0);
    const limit=radius(box)+radius(o)-1e-7;
    const start=dot(sub(box.c,o.c),n),speed=dot(velocity,n);
    if(Math.abs(speed)<1e-12){
      if(Math.abs(start)>=limit)return false;
    }else{
      const t0=(-limit-start)/speed,t1=(limit-start)/speed;
      lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
      if(lo>=hi)return false;
    }
  }
  return true;
}
function shoreRoadTop(vertices,x,z){
  let h=-Infinity;
  for(let i=0;i<vertices.length;i+=9){
    const a=vertices.slice(i,i+3),b=vertices.slice(i+3,i+6),c=vertices.slice(i+6,i+9);
    const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;
    if(Math.abs(det)<1e-9)continue;
    const u=((x-a[0])*ez-(z-a[2])*ex)/det,v=(dx*(z-a[2])-dz*(x-a[0]))/det;
    if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)h=Math.max(h,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
  }
  return h;
}
function shoreSupport(p,plan,floors,vertices){
  // The hem has a finite footprint. At the authored .02 plank seams its
  // centre can be over a seam while its edges are supported. At a riser the
  // high edge deliberately leads: measure the highest support, not the
  // lowest tread under the back of the robe.
  let highest=-Infinity;
  for(let i=-1;i<32;i++){
    const angle=i*Math.PI/16,x=p[0]+(i<0?0:plan.radius*Math.cos(angle)),z=p[2]+(i<0?0:plan.radius*Math.sin(angle));
    let h=shoreRoadTop(vertices,x,z);
    for(const o of floors)if(Math.abs(x-o.c[0])<=o.h[0]+1e-8&&Math.abs(z-o.c[2])<=o.h[2]+1e-8)
      h=Math.max(h,o.c[1]+o.h[1]);
    highest=Math.max(highest,h);
  }
  return p[1]-highest;
}
for(const bank of ['near','far'])test(bank+' complete ferry shore paths clear the dock and retain hem support through every stair and road seam',()=>{
  const plan=passengerPlan(),obstacles=dockObstacles(),dock=REGIONS.acheron;
  let routes,vertices;
  if(bank==='near'){
    routes=actualNearApproachData().shore;
    vertices=new Function(block('  function thresholdRoadVertices(','  // Solid mainland roads')+'return thresholdRoadVertices;')()(REGIONS.threshold,dock);
  }else{
    const far=actualFarEgressData();
    routes=far.shore.map(r=>({candidateIndex:r.candidateIndex,path:r.path.concat(far.road.find(q=>q.candidateIndex===r.candidateIndex).path.slice(1))}));
    const line=source.split('\n').find(l=>l.startsWith('  path([[REGIONS.acheron.x + 11,'));
    const build=new Function(block('  function northDockRoadVertices(','  // Retain the actual first upward triangle')+'return northDockRoadVertices;')();
    assert.ok(line);
    new Function('path','REGIONS','M',line)((p,w,m,d,s)=>{vertices=build(p,w,s);},REGIONS,{});
  }
  // Only flat, sufficiently wide dock treads/planks/landings below the
  // relevant bank's upper platform can be walking support. All other
  // authored boxes, cylinders, rails, piles, stringers and portico columns
  // still participate in the independent swept-body collision test.
  const top=dock.y+(bank==='near'?2.145:4.945);
  const floors=obstacles.filter(o=>o.kind==='box'&&o.h[0]>=.48&&o.h[2]>=.13&&o.h[1]<=.225+1e-8&&o.c[1]+o.h[1]<=top+1e-8&&
    o.axes.every((v,i)=>v.every((n,j)=>Math.abs(n-basis[i][j])<1e-9)));
  assert.ok(floors.length>20&&vertices.length>9);
  assert.deepEqual(routes.map(r=>r.candidateIndex).sort((a,b)=>a-b),[0,4]);
  let samples=0,pairs=0,maxGap=0;
  for(const {candidateIndex,path} of routes){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=Math.hypot(...sub(b,a)),n=Math.ceil(length/.025);
      assert.ok(n>0);
      for(const o of obstacles){
        pairs++;
        assert.ok(!sweptPassengerOverlap(a,b,plan,o),'continuous dock penetration '+JSON.stringify({bank,candidateIndex,i,obstacle:o.local}));
      }
      for(let k=0;k<=n;k++){
        const p=add(a,mul(sub(b,a),k/n)),gap=shoreSupport(p,plan,floors,vertices);
        samples++;maxGap=Math.max(maxGap,gap);
        assert.ok(Number.isFinite(gap)&&gap>=-1e-7&&gap<=.17500001,'unsupported hem or penetration '+JSON.stringify({bank,candidateIndex,i,p,gap}));
      }
    }
    // Negative controls: a lifted actor has no contact; a narrow obstacle
    // placed halfway along a clear segment must be detected by the sweep.
    const a=path[0],b=path[1],middle=mul(add(a,b),.5);
    assert.ok(shoreSupport(add(a,[0,1,0]),plan,floors,vertices)>.175);
    const fake={c:add(middle,[0,plan.height/2,0]),axes:basis,h:[.005,.05,.005]};
    assert.ok(sweptPassengerOverlap(a,b,plan,fake));
  }
  // Explicit tunnelling control: neither endpoint overlaps this thin obstacle.
  const thin={c:[1,plan.height/2,0],axes:basis,h:[.005,.05,.005]};
  assert.ok(separation(passengerBox([0,0,0],plan),thin)>0&&separation(passengerBox([2,0,0],plan),thin)>0);
  assert.ok(sweptPassengerOverlap([0,0,0],[2,0,0],plan,thin));
  assert.ok(samples>1000&&pairs>1000);
});
