import test from 'node:test';
import assert from 'node:assert/strict';
import { DANAID_VESSEL_POSE, danaidSupportingHandDirection } from '../src/danaid-vessel-grip.js';

const shoulder = [.3, 1.11, 0];
const palm = [.07, -.49, .08];
const reach = Math.hypot(...palm);
const pose = DANAID_VESSEL_POSE;
function inVessel(point) {
  const [x, y, z] = point.map((v, i) => (v - pose.position[i]) / pose.scale);
  const cx = Math.cos(-pose.rotationX), sx = Math.sin(-pose.rotationX);
  const cz = Math.cos(-pose.rotationZ), sz = Math.sin(-pose.rotationZ);
  const y1 = cx*y - sx*z;
  return [cz*x - sz*y1, sz*x + cz*y1, sx*y + cx*z];
}

test('original Danaid palm is separated from the entire tilted vessel', () => {
  for (let i=0; i<=100; i++) {
    const angle = -2.27 + .14*i/100;
    const [x,y,z] = palm;
    const old = [shoulder[0]+x, shoulder[1]+y*Math.cos(angle)-z*Math.sin(angle), y*Math.sin(angle)+z*Math.cos(angle)];
    // Every part of the vessel is above local y=0; the palm's largest
    // semiaxis is .10 actor units, so this proves positive clearance.
    assert.ok(-inVessel(old)[1]*pose.scale > .10);
  }
});

test('supporting hand reaches the underside without stretching or moving the vessel', () => {
  const direction = danaidSupportingHandDirection(shoulder);
  assert.ok(Math.abs(Math.hypot(...direction)-1)<1e-12);
  const center = direction.map((v,i)=>shoulder[i]+v*reach);
  const [x,y,z] = inVessel(center);
  // Project the palm onto the actual octagonal bottom face.
  for (let i=0;i<8;i++) {
    const a=(i+.5)*Math.PI/4;
    assert.ok(x*Math.sin(a)+z*Math.cos(a) < .22*Math.cos(Math.PI/8));
  }
  // The .075 minimum semiaxis times the regular icosahedron's inradius
  // ratio (.79465) gives a conservative rotation-independent contact bound.
  assert.ok(y<0 && -y*pose.scale < .075*.79465 - .005);
  assert.deepEqual(pose.position,[.32,1.7,.28]);
  assert.equal(pose.scale,.72);
  assert.equal(pose.rotationX,-.8);
  assert.equal(pose.rotationZ,-.46);
  console.log('palm-to-base plane distance (actor units):', -y*pose.scale);
});
