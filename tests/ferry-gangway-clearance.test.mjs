import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RIVER, riverCenterZ } from '../src/world-layout.js';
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
