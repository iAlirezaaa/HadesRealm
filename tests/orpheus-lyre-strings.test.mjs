import test from 'node:test';
import assert from 'node:assert/strict';
import {ascentLyreStrings} from '../src/orpheus-lyre-strings.mjs';

// The convex planes of Three's detail-zero icosahedron, scaled to the
// soundbox's authored radii. Distances are in lyre-local units.
const phi=(1+Math.sqrt(5))/2, bound=phi**2/Math.hypot(1,phi);
const scale=[.32,.22,.12];
function outsideDistance(point){
  const planes=[[1,1,1],[phi,1/phi,0],[0,phi,1/phi],[1/phi,0,phi]];
  return Math.max(...planes.map(plane=>{
    const n=plane.map((v,i)=>v/scale[i]);
    return (n.reduce((s,v,i)=>s+v*Math.abs(point[i]),0)-bound)/Math.hypot(...n);
  }));
}

test('all seven lyre strings are seated with positive clearance and unchanged upper ends',()=>{
  const strings=ascentLyreStrings();
  assert.equal(strings.length,7);
  for(const [i,{from,to,radius}] of strings.entries()){
    const x=-.22+i*.073;
    assert.deepEqual(to,[x,.68,.02]);
    assert.equal(radius,.007);
    assert.equal(from[0],x);assert.equal(from[2],.02);
    if(i!==0&&i!==6)assert.equal(from[1],.12);
    assert.ok(outsideDistance(from)<-.01,`string ${i} must enter soundbox`);
  }
});

test('the former outer string ends miss even with their full radius',()=>{
  for(const i of [0,6])assert.ok(outsideDistance([-.22+i*.073,.12,.02])>.007);
});
