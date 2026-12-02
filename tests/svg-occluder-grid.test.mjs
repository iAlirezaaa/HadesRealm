import test from 'node:test';
import assert from 'node:assert/strict';
import { createOccluderGrid } from '../src/svg-occluder-grid.js';
const box = (minX,minY,maxX,maxY) => ({minX,minY,maxX,maxY});
const bounds = o => o;
function brute(objects,x,y,px,py) {
  return objects.filter(b => x >= b.minX-px && x <= b.maxX+px && y >= b.minY-py && y <= b.maxY+py);
}
test('grid preserves exact ordered candidates across cell and viewport edges', () => {
  const grid = createOccluderGrid();
  const objects = [box(-Infinity,-Infinity,Infinity,Infinity),box(Infinity,Infinity,-Infinity,-Infinity),box(-2,-2,-1,-1),box(0,0,.125,.125),box(.9,.9,2,2),box(-.2,-.5,.5,.3)];
  for (const [px,py] of [[1/390,1/844],[1/320,1/568],[0,0]]) {
    grid.rebuild(objects,bounds,px,py);
    for (const x of [-2,-1,-.999,-.125,0,.125,.999,1,2,NaN]) for (const y of [-2,-1,0,.125,1,2]) {
      const out=[]; grid.query(x,y,out); assert.deepEqual(out,brute(objects,x,y,px,py));
    }
  }
});
test('seeded broad phase agrees with full scans and reduces examined objects', () => {
  const grid = createOccluderGrid(); let state=1234;
  const random = () => ((state = (Math.imul(state,1664525)+1013904223)>>>0)/2**32);
  const objects = Array.from({length:2000},()=>{const x=random()*3-1.5,y=random()*3-1.5;return box(x,y,x+random()*.12,y+random()*.12);});
  objects.push(box(-Infinity,-Infinity,Infinity,Infinity));
  const px=1/390,py=1/844; grid.rebuild(objects,bounds,px,py);
  let examined=0;
  for(let i=0;i<3000;i++){const x=random()*2-1,y=random()*2-1,out=[];examined+=grid.query(x,y,out);assert.deepEqual(out,brute(objects,x,y,px,py));}
  assert.ok(examined<objects.length*3000/10, `examined ${examined}`);
  console.log(`synthetic candidate bounds examined: ${examined} / ${objects.length*3000}`);
});
test('rebuild removes stale bounds, preserves order and replaces output',()=>{
  const grid=createOccluderGrid(),a=box(0,0,0,0),b=box(-1,-1,1,1),out=[{}];
  grid.rebuild([a,b],bounds,0,0);grid.query(0,0,out);assert.deepEqual(out,[a,b]);
  a.minX=a.maxX=.8;grid.rebuild([b,a],bounds,0,0);grid.query(0,0,out);assert.deepEqual(out,[b]);
  grid.query(.8,0,out);assert.deepEqual(out,[b,a]);
  grid.rebuild([],bounds,0,0);grid.query(0,0,out);assert.deepEqual(out,[]);
});
