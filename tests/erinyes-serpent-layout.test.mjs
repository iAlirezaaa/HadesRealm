import test from 'node:test';
import assert from 'node:assert/strict';
import { ERINYES_SERPENT_RADIUS, erinyesSerpentPoints } from '../src/erinyes-serpent-layout.mjs';

// The rendered head is an octahedron scaled to these half axes. The
// weighted L1 norm describes its interior exactly, and Cauchy–Schwarz
// bounds every point within the radius of the first tube ring.
const axes=[.20,.245,.19];
const norm=p=>p.reduce((sum,v,i)=>sum+Math.abs(v)/axes[i],0);
const ringBound=ERINYES_SERPENT_RADIUS*Math.hypot(...axes.map(a=>1/a));

test('all five serpent roots and their full start rings lie inside the head',()=>{
  for(let i=0;i<5;i++)assert.ok(norm(erinyesSerpentPoints(i)[0])+ringBound<.95,`root ${i} must be embedded`);
});
test('outer serpent control points, count and radius stay authored',()=>{
  assert.equal(ERINYES_SERPENT_RADIUS,.038);
  for(let i=0;i<5;i++){
    const a=i/5*Math.PI*2;
    const points=erinyesSerpentPoints(i);
    assert.equal(points.length,3);
    assert.deepEqual(points.slice(1),[[Math.cos(a)*.35,.28,Math.sin(a)*.32],[Math.cos(a+.4)*.37,.15,Math.sin(a+.4)*.36]]);
  }
  assert.throws(()=>erinyesSerpentPoints(5),RangeError);
});
