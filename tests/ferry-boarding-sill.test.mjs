import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Read the real authored boxes before material batching. This test has no
// Three.js dependency; the separate native raycast checks the finished mesh.
function deckParts(source) {
  const start=source.indexOf('box(boat, 1.25, 0.12, 3.5');
  const end=source.indexOf('  // Charon is an elderly',start);
  assert.ok(start>=0&&end>start,'exact production extraction');
  const boxes=[];
  new Function('boat','box','M',source.slice(start,end))({},(p,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),{dark:'dark',woodEdge:'woodEdge'});
  return boxes;
}
const close=(a,b)=>Math.abs(a-b)<1e-8;
function checkBoardingSill(source) {
  const boxes=deckParts(source),deck=boxes.find(b=>b.m==='dark');
  const lip=boxes.find(b=>b.w===.24),rails=boxes.filter(b=>b.x===.8).sort((a,b)=>a.z-b.z);
  const opposite=boxes.filter(b=>b.x===-.8);
  assert.ok(lip&&rails.length===2&&opposite.length===1,'positive-X boarding opening');
  const start=rails[0].z+rails[0].d/2,end=rails[1].z-rails[1].d/2;
  assert.ok(close(end-start,.92)&&close(lip.d,.90));
  assert.ok(close(lip.z-lip.d/2-start,.01)&&close(end-lip.z-lip.d/2,.01),'sill leaves seams at rails');
  assert.ok(close(rails[0].z-rails[0].d/2,-1.75)&&close(rails[1].z+rails[1].d/2,1.75),'preserve gunwale ends');
  assert.ok(close(opposite[0].d,3.5),'opposite gunwale intact');
  assert.ok(close(deck.y+deck.h/2-(lip.y+lip.h/2),.005),'no coplanar overlapping tops');
  assert.ok(close(deck.w/2-(lip.x-lip.w/2),.025),'positive deck lap');
  assert.ok(close(.38-(lip.y-lip.h/2),.015),'positive hull lap');
  const benches=boxes.filter(b=>b.w===1.5);
  assert.equal(benches.length,2);
  assert.ok(benches.every(b=>Math.abs(b.z-lip.z)>(b.d+lip.d)/2),'opening lies between benches');
}
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
test('Ferry boarding sill opens the working-side rail and bears on the deck and hull',()=>checkBoardingSill(source));
