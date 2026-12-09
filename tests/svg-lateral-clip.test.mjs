import test from 'node:test';
import assert from 'node:assert/strict';
import { outsideLateralClip } from '../src/svg-lateral-clip.js';
const box = (x, y, z) => ({ min: { x:x[0], y:y[0], z:z[0] }, max: { x:x[1], y:y[1], z:z[1] } });
const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const perspective = [1,0,0,0, 0,1,0,0, 0,0,1,-1, 0,0,0,0];
test('rejects only boxes wholly beyond a lateral plane; keeps touching and straddling boxes', () => {
  for (const axis of [0,1]) for (const sign of [-1,1]) {
    const ranges = [[-.2,.2],[-.2,.2],[-1,1]];
    ranges[axis] = sign < 0 ? [-3,-2] : [2,3];
    assert.equal(outsideLateralClip(box(...ranges), identity), true);
    ranges[axis] = sign < 0 ? [-2,-1] : [1,2];
    assert.equal(outsideLateralClip(box(...ranges), identity), false);
    ranges[axis] = sign < 0 ? [-2,-.5] : [.5,2];
    assert.equal(outsideLateralClip(box(...ranges), identity), false);
  }
});
test('perspective keeps eye-plane, near/far and nonfinite cases conservative', () => {
  assert.equal(outsideLateralClip(box([5,6],[0,1],[-2,-1]), perspective), true);
  assert.equal(outsideLateralClip(box([1,2],[0,1],[-2,-1]), perspective), false);
  assert.equal(outsideLateralClip(box([5,6],[0,1],[-1,1]), perspective), false);
  assert.equal(outsideLateralClip(box([5,6],[0,1],[1,2]), perspective), false);
  assert.equal(outsideLateralClip(box([0,.1],[0,.1],[-100,-99]), perspective), false);
  assert.equal(outsideLateralClip(box([NaN,1],[0,1],[-2,-1]), perspective), false);
  assert.equal(outsideLateralClip(box([2,1],[0,1],[-2,-1]), perspective), false);
});
test('matches an exhaustive eight-corner reference for seeded affine and perspective boxes', () => {
  let state = 20261202;
  const random = () => ((state = (Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  let rejected = 0;
  for(let i=0;i<5000;i++) {
    const m = Array.from({length:16},()=>random()*4-2);
    const ranges = Array.from({length:3},()=>{const a=random()*10-5;return [a,a+random()*4]});
    const points=[];
    for(const x of ranges[0])for(const y of ranges[1])for(const z of ranges[2]) {
      points.push([0,1,2,3].map(k=>m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12]));
    }
    const expected = points.every(p=>p[3]>1e-7) && [0,1].some(k=>[-1,1].some(s=>points.every(p=>p[3]+s*p[k]<-1e-7)));
    const actual=outsideLateralClip(box(...ranges),m);
    assert.equal(actual,expected,`case ${i}`); if(actual) rejected++;
  }
  assert.ok(rejected>100);
});
test('keeps a padded viewport edge for SVG overdraw', () => {
  const edge = box([1.005,1.02],[0,.1],[-1,1]);
  assert.equal(outsideLateralClip(edge,identity),true);
  assert.equal(outsideLateralClip(edge,identity,.01,.01),false);
  assert.equal(outsideLateralClip(box([1.02,1.03],[0,.1],[-1,1]),identity,.01,.01),true);
});
