import test from 'node:test';
import assert from 'node:assert/strict';
import { orpheusLyreGripDirection } from '../src/orpheus-lyre-grip.mjs';
const shoulder=[.3,1.11,0],length=Math.hypot(.07,.49,.08);
const palm=()=>orpheusLyreGripDirection(shoulder).map((v,i)=>shoulder[i]+v*length);
test('Orpheus supports the lyre with the existing arm length',()=>{
  const d=orpheusLyreGripDirection(shoulder);
  assert.ok(Math.abs(Math.hypot(...d)-1)<1e-12);
  assert.ok(Math.abs(Math.hypot(...palm().map((v,i)=>v-shoulder[i]))-length)<1e-12);
});
test('palm intersects the inscribed soundbox volume, unlike the former idle pose',()=>{
  // All points of a radius-one icosahedron contain the centred inball .79465.
  // Scaling that ball gives a conservative ellipsoid inside the soundbox.
  const p=palm(),c=[.65,.68,.16],s=[.32,.22,.12];
  const v=p.map((x,i)=>(x-c[i])/s[i]);
  const k=Math.min(1,.79465/Math.hypot(...v));
  const q=v.map((x,i)=>c[i]+x*k*s[i]);
  assert.ok(Math.hypot(...p.map((x,i)=>x-q[i]))<.075*.79465,'inscribed palm ball reaches soundbox');
  // Old XYZ Euler pose: z never reaches even the enclosing lyre box.
  for(let i=0;i<=100;i++){
    const b=-.135+.07*i/100;
    const y=.07*Math.sin(b)-.49*Math.cos(b);
    const z=y*Math.sin(-.72)+.08*Math.cos(-.72);
    assert.ok(z-.10>.28,'old palm has no contact at this idle phase');
  }
});
