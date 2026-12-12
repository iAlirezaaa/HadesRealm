import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Exercise exact production code without renderer dependencies.
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const begin=source.indexOf('  function ferryPassengerYaw(');
const end=source.indexOf('  function updateFerryPassengers() {',begin);
assert.ok(begin>=0&&end>begin);
const yaw=Function(source.slice(begin,end)+';return ferryPassengerYaw;')();
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const near=(a,b,tol=1e-8)=>assert.ok(angle(a,b)<tol,'heading '+a+' versus '+b);
test('heading follows straight routes and endpoints',()=>{
  const path=[[0,0,0],[0,0,3],[0,0,6]];
  for(const z of [0,.01,1,3,5.99,6])near(yaw([0,0,z],path),0);
  for(const z of [0,2,6])near(yaw([0,0,z],path.slice().reverse()),Math.PI);
});
test('right-angle landing turns continuously',()=>{
  const path=[[0,0,0],[0,0,2],[2,0,2]];
  near(yaw([0,0,1],path),0);
  near(yaw([0,0,2],path),Math.PI/4);
  near(yaw([1,0,2],path),Math.PI/2);
  let prev=0;
  for(let k=0;k<=200;k++){
    const s=1.5+k*.005,p=s<=2?[0,0,s]:[s-2,0,2],next=yaw(p,path);
    assert.ok(angle(next,prev)<.03,'no abrupt right-angle turn');prev=next;
  }
});
test('vertical risers and duplicates do not reset heading',()=>{
  const path=[[0,0,0],[0,0,1],[0,0,1],[0,.175,1],[0,.175,2]];
  for(const p of [[0,0,.99],[0,0,1],[0,.09,1],[0,.175,1],[0,.175,1.01]])near(yaw(p,path),0);
  near(yaw([0,.5,0],[[0,0,0],[0,1,0]]),0);
  near(yaw([0,0,0],[]),0);
});
test('atan2 branch preserves orientation continuity',()=>{
  const path=[[.2,0,2],[0,0,0],[.2,0,-2]];
  assert.ok(angle(yaw([.0001,0,.001],path),yaw([.0001,0,-.001],path))<.01);
  near(yaw([0,0,0],path),Math.PI);
});
test('heading is stateless and does not mutate route or contact',()=>{
  const path=Object.freeze([[0,0,0],[0,.2,1],[1,.2,1]].map(Object.freeze));
  const p=Object.freeze([0,.2,1]),first=yaw(p,path);
  yaw([1,.2,1],path);yaw([0,0,0],path);
  assert.equal(yaw(p,path),first);assert.ok(Number.isFinite(first));
});

test('heading window crosses a connected phase seam without an orientation jump',()=>{
  const a=[[0,0,0],[0,0,2]],b=[[0,0,2],[2,0,2]];
  near(yaw([0,0,2],a,undefined,b),Math.PI/4);
  near(yaw([0,0,2],b,a),Math.PI/4);
  assert.ok(angle(yaw([0,0,1.999],a,undefined,b),yaw([.001,0,2],b,a))<.01);
});
test('disconnected phase neighbours cannot change heading or steal projection',()=>{
  const a=[[0,0,0],[0,0,2]],b=[[1,0,2],[2,0,2]];
  near(yaw([0,0,2],a,undefined,b),0);
  near(yaw([1,0,2],b,a),Math.PI/2);
  const loop=[[0,0,2],[1,0,2],[1,0,0],[0,0,0]];
  near(yaw([0,0,.25],a,undefined,loop),0);
});
