import test from 'node:test';
import assert from 'node:assert/strict';
import { danaidDrainLayout } from '../src/danaid-drain-layout.js';

const radius = p => Math.hypot(p[0], p[2]);
const feet = Array.from({length:6}, (_,i) => [3.65*Math.sin(i*Math.PI/3), 3.65*Math.cos(i*Math.PI/3)]);
const crossRadius = .055*.053; // maximum animated local transverse scale
const near = (a,b) => Math.abs(a-b)<1e-9;

test('six downhill drain axes clear the feet and stay below the wall', () => {
  const flows = danaidDrainLayout();
  assert.equal(flows.length,6);
  for (const {from,to} of flows) {
    assert.ok(from[1]>to[1]);
    assert.ok(near(radius(from),3.6));
    for(let i=0;i<=100;i++) {
      const p=from.map((x,j)=>x+(to[j]-x)*i/100);
      assert.ok(p[1]+crossRadius<.6,'wall clearance');
      for (const [x,z] of feet) {
        assert.ok(Math.abs(p[0]-x)>.325+crossRadius || Math.abs(p[2]-z)>.325+crossRadius,'foot clearance');
      }
    }
  }
});

test('all drain endpoints land on exposed octagonal water outside the shell', () => {
  for (const {to} of danaidDrainLayout()) {
    assert.ok(near(to[1],.36));
    for (let i=0;i<8;i++) {
      const a=(i+.5)*Math.PI/4;
      assert.ok(to[0]*Math.sin(a)+to[2]*Math.cos(a)+crossRadius<4.6*Math.cos(Math.PI/8),'water footprint');
    }
    const maxWallNormal=Math.max(...Array.from({length:12},(_,i)=>to[0]*Math.sin(i*Math.PI/6)+to[2]*Math.cos(i*Math.PI/6)));
    assert.ok(maxWallNormal-crossRadius>4.24,'outside wall');
  }
});
