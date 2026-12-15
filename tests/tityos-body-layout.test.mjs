import test from 'node:test';
import assert from 'node:assert/strict';
import { TITYOS_BODY_LAYOUT as layout } from '../src/tityos-body-layout.mjs';

const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const len=v=>Math.hypot(...v);
const point=(s,t)=>s.from.map((v,i)=>v+(s.to[i]-v)*t);
function insideCylinder(p,s,margin=0){
  const axis=sub(s.to,s.from),q=sub(p,s.from),length=len(axis),t=dot(q,axis)/(length*length);
  const radial=len(sub(p,point(s,t)));
  return Math.min(t*length,(1-t)*length,s.radius*Math.cos(Math.PI/8)-radial)>margin;
}

test('Tityos keeps the head and torso dimensions, with a neck overlapping both solids',()=>{
  const {head,torso,neck}=layout;
  assert.deepEqual(head,{center:[-12,4.3,-2],scale:[2.3,2.15,2]});
  assert.deepEqual(torso,{from:[-8,3.8,-2],to:[5,3.6,-2],radius:2.25});
  // A unit regular icosahedron contains a sphere of radius > .79.
  // Scaling by the smallest axis gives a conservative head interior.
  const headInradius=.79*Math.min(...head.scale);
  assert.ok(len(sub(point(neck,.05),head.center))+.05<headInradius,'neck must enter the head, not just touch its bounding box');
  assert.ok(insideCylinder(point(neck,.95),torso,.05),'neck must enter the octagonal torso');
  assert.ok(neck.radius<torso.radius*.5,'neck must remain narrower than shoulders');
});

test('Tityos neck fills the former open span without enlarging the silhouette vertically',()=>{
  const {head,torso,neck}=layout;
  // Upper bound on head X and lower bound on torso X, even allowing
  // for the slight inclination of the cylinder axis.
  const oldHeadRight=head.center[0]+head.scale[0];
  const axis=sub(torso.to,torso.from);
  const oldTorsoLeft=torso.from[0]-torso.radius*Math.hypot(axis[1],axis[2])/len(axis);
  assert.ok(oldTorsoLeft-oldHeadRight>1.6);
  for(let i=0;i<=20;i++){
    const x=oldHeadRight+(oldTorsoLeft-oldHeadRight)*i/20;
    const t=(x-neck.from[0])/(neck.to[0]-neck.from[0]);
    const p=point(neck,t);
    for(const dz of [-.2,0,.2])assert.ok(insideCylinder([x,p[1],p[2]+dz],neck,.05),'continuous solid through the previous gap');
  }
  assert.ok(Math.max(neck.from[1],neck.to[1])+neck.radius<head.center[1]+head.scale[1]);
});
