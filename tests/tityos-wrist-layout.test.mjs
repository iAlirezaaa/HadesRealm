import test from 'node:test';
import assert from 'node:assert/strict';
import { tityosWristLayout } from '../src/tityos-wrist-layout.mjs';

const icoExtent=(1+Math.sqrt(5))/2/Math.hypot(1,(1+Math.sqrt(5))/2);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const len=v=>Math.hypot(...v);
const maxX=(a,b,r)=>b[0]+r*Math.hypot(b[1]-a[1],b[2]-a[2])/len(sub(b,a));

test('both Tityos wrists bridge the old faceted-hand gap without moving either hand',()=>{
  for(const side of [-1,1]){
    const {forearm:f,hand:h}=tityosWristLayout(side);
    assert.deepEqual(h,{center:[7,2.8,-2+side*6.2],scale:[1.1,.55,.7]});
    assert.deepEqual(f.from,[0,2.9,-2+side*6]);
    assert.equal(f.radius,.62);
    const oldEnd=[6,2.8,-2+side*6.2];
    assert.ok(h.center[0]-h.scale[0]*icoExtent-maxX(f.from,oldEnd,f.radius)>.04,'old solids are disjoint even at their X bounds');
    // A regular unit icosahedron contains the sphere of radius .79.
    // The point .05 units inside the new cap lies strictly inside that
    // conservative ellipsoid as well as the octagonal forearm.
    const axis=sub(f.to,f.from),length=len(axis);
    const p=f.to.map((v,i)=>v-.05*axis[i]/length);
    const normalized=sub(p,h.center).map((v,i)=>v/h.scale[i]);
    assert.ok(len(normalized)<.75,'wrist must have positive interior overlap');
    assert.ok(f.to[0]<h.center[0],'forearm must not protrude past the palm');
    for(const x of [6.03,6.04,6.05,6.2]){
      const q=[x,2.8,h.center[2]],d=sub(q,f.from),t=dot(d,axis)/(length*length);
      const radial=len(d.map((v,i)=>v-t*axis[i]));
      assert.ok(t>0&&t<1&&radial<f.radius*Math.cos(Math.PI/8),'skin through old gap');
    }
  }
});

test('wrist layout rejects invalid sides',()=>{
  for(const value of [0,2,undefined])assert.throws(()=>tityosWristLayout(value),RangeError);
});
