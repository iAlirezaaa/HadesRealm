import test from 'node:test';
import assert from 'node:assert/strict';
import { ODYSSEUS_SWORD, odysseusSwordHandDirection } from '../src/odysseus-sword-grip.js';

const shoulder = [.3, 1.11, 0], palm = [.07, -.49, .08];
const reach = Math.hypot(...palm);

test('old Odysseus palm misses both shaft and crossguard', () => {
  const a = -.6, [x,y,z] = palm;
  const old = [shoulder[0]+x, shoulder[1]+y*Math.cos(a)-z*Math.sin(a), y*Math.sin(a)+z*Math.cos(a)];
  // Even a circumscribed sphere of the hand misses the old shaft.
  assert.ok(Math.hypot(old[0]-.5,old[2]-.25) > .10+.055);
  assert.ok(Math.abs(old[1]-.94) > .10+.045);
});

test('new sword grip reaches above the guard with the unchanged rigid arm', () => {
  const d = odysseusSwordHandDirection(shoulder);
  assert.ok(Math.abs(Math.hypot(...d)-1)<1e-12);
  const c = d.map((v,i)=>shoulder[i]+v*reach);
  const {x,z,bottom,top,guardY} = ODYSSEUS_SWORD;
  // Center within conservative inscribed radius of the hand; shaft spans it.
  assert.ok(Math.hypot(c[0]-x,c[2]-z)<.075*.79465);
  assert.ok(c[1]>guardY+.045 && c[1]<top);
  assert.equal(bottom,.1);
  assert.equal(top,1.05);
  assert.equal(guardY,.94);
  assert.ok(Math.abs(Math.hypot(...c.map((v,i)=>v-shoulder[i]))-reach)<1e-12);
  console.log('palm center to shaft axis:',Math.hypot(c[0]-x,c[2]-z));
});
