import test from 'node:test';
import assert from 'node:assert/strict';
import { projectOccluderBounds } from '../src/svg-occluder-bounds.js';

// Column-major unit-focal-length perspective transform (w = -z). The
// broad phase only needs x, y and w, not the depth row of the projection.
const perspective = [1,0,0,0, 0,1,0,0, 0,0,-1,-1, 0,0,-.2,0];
const box = (x0,y0,z0,x1,y1,z1) => ({min:{x:x0,y:y0,z:z0},max:{x:x1,y:y1,z:z1}});
const contains = (b,x,y) => x>=b.minX && x<=b.maxX && y>=b.minY && y<=b.maxY;

test('eye-plane crossing cannot reject an actual forward ray', () => {
  const b=box(.1,-.1,-1,.2,.1,1);
  // Old eight-corner projection gave x in [-.2,.2], but the ray at
  // NDC x=.75 intersects x=.15 at z=-.2, ahead of the eye.
  const bounds=projectOccluderBounds(b,perspective);
  assert.ok(contains(bounds,.75,0));
  assert.equal(bounds.minX,-Infinity);
  assert.equal(bounds.maxX,Infinity);
});
test('a corner exactly on the eye plane is conservatively retained', () => {
  const bounds=projectOccluderBounds(box(.1,-.1,-1,.2,.1,0),perspective);
  assert.ok(contains(bounds,.75,0));
});
test('ordinary forward boxes keep tight finite bounds and reuse output', () => {
  const out={version:7};
  assert.equal(projectOccluderBounds(box(1,-2,-4,2,2,-2),perspective,out),out);
  assert.deepEqual(out,{version:7,minX:.25,minY:-1,maxX:1,maxY:1});
  assert.equal(contains(out,-.5,0),false);
});
test('a box wholly behind the perspective eye is not a forward candidate', () => {
  const bounds=projectOccluderBounds(box(.1,-.1,1,.2,.1,2),perspective);
  assert.equal(contains(bounds,0,0),false);
});
test('orthographic matrices preserve finite projected bounds', () => {
  const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  assert.deepEqual(projectOccluderBounds(box(-.2,-.4,-2,.3,.6,2),identity),{minX:-.2,minY:-.4,maxX:.3,maxY:.6});
});
test('invalid projection fails open rather than hiding an occluder', () => {
  const invalid=[...perspective];invalid[15]=NaN;
  assert.ok(contains(projectOccluderBounds(box(0,0,-2,1,1,-1),invalid),.75,.75));
});
