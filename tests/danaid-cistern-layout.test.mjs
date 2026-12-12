import test from 'node:test';
import assert from 'node:assert/strict';
import { CISTERN_PLINTH as p, CISTERN_WATER as w } from '../src/danaid-cistern-layout.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('Danaid collecting water keeps its surface and octagonal footprint',()=>{
  close(p.y-p.height/2,0);
  close(p.y+p.height/2,.25);
  close(w.y+w.height/2,.36);
  close(w.radius,4.6);
  close(p.radius,5.3);
  assert.ok(w.radius<p.radius);
});

test('Danaid collecting water enters the plinth instead of floating',()=>{
  const overlap=p.y+p.height/2-(w.y-w.height/2);
  assert.ok(overlap>=.005 && overlap<=.02,`plinth/water overlap ${overlap}`);
  assert.ok(w.y-w.height/2>p.y-p.height/2);
});
