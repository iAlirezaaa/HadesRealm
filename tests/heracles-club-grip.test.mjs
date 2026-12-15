import test from 'node:test';
import assert from 'node:assert/strict';
import { heraclesClubGripDirection } from '../src/heracles-club-grip.mjs';

const shoulder=[-.30,1.11,0],length=Math.hypot(.07,.49,.08);
const palm=direction=>shoulder.map((v,i)=>v+length*direction[i]);
const original=[-.07,-.49,.08].map(v=>v/length);
const bottom=[-.57,.1,-.2],top=[-.55,1.15,-.2];
const axis=top.map((v,i)=>v-bottom[i]);
function shaftDistance(point){
  const delta=point.map((v,i)=>v-bottom[i]);
  const t=delta.reduce((sum,v,i)=>sum+v*axis[i],0)/axis.reduce((sum,v)=>sum+v*v,0);
  assert.ok(t>.2&&t<.8,'grip lies on the middle of the shaft');
  return Math.hypot(...delta.map((v,i)=>v-t*axis[i]));
}
test('old palm cannot reach even the circumscribed club and palm',()=>{
  assert.ok(shaftDistance(palm(original))>.16+.10);
});
test('new palm reaches the club near its surface with the original arm length',()=>{
  const direction=heraclesClubGripDirection(shoulder),point=palm(direction);
  assert.ok(Math.abs(Math.hypot(...direction)-1)<1e-12);
  const distance=shaftDistance(point);
  assert.ok(distance>.13&&distance<.16*Math.cos(Math.PI/8),`shaft distance ${distance}`);
  assert.ok(point[1]>.6&&point[1]<.7);
});
