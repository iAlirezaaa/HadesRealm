import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleLandmarkLabels } from '../src/landmark-label-layout.js';

const box = (left, top, width, height) => ({ left, top, right:left + width, bottom:top + height });
const options = { width:1280, height:800, priorityIds:['threshold','acheron','palace'] };
const intersects = (a, b, gap = 0) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > -gap &&
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > -gap;

test('real label widths resolve overlaps that fixed renderer center spacing misses', () => {
  // Centers 146px apart passed the old desktop heuristic, but a 220px title
  // still covered the neighboring title by 74px.
  const candidates = [
    {id:'extra',rect:box(246,300,220,40)},
    {id:'palace',rect:box(100,300,220,40)},
    {id:'acheron',rect:box(500,400,150,40)},
    {id:'threshold',rect:box(720,460,160,40)},
  ];
  assert.ok(intersects(candidates[0].rect,candidates[1].rect));
  assert.deepEqual([...visibleLandmarkLabels(candidates,options)],['threshold','acheron','palace']);
  assert.equal(candidates.length,4,'Filtering labels must not remove destinations from the input');
});

test('the selected destination wins a crowded region before core and secondary labels', () => {
  const candidates = [
    {id:'threshold',rect:box(100,200,170,40)},
    {id:'palace',rect:box(120,210,210,40)},
    {id:'local-place',rect:box(110,205,190,40)},
    {id:'clear-place',rect:box(500,300,150,40)},
  ];
  const original = structuredClone(candidates);
  assert.deepEqual([...visibleLandmarkLabels(candidates,{...options,priorityIds:['local-place',...options.priorityIds]})],['local-place','clear-place']);
  assert.deepEqual([...visibleLandmarkLabels(candidates,options)],['threshold','clear-place']);
  assert.deepEqual(candidates,original,'Repeated layouts must not mutate anchor coordinates or source order');
});

test('viewport and live HUD rectangles still suppress clipped or covered labels', () => {
  const candidates = [
    {id:'left-edge',rect:box(11,200,42,42)},
    {id:'bottom-edge',rect:box(100,747,42,42)},
    {id:'covered',rect:box(600,150,160,40)},
    {id:'near-hud',rect:box(795,150,150,40)},
    {id:'safe',rect:box(400,400,150,40)},
    {id:'zero-size',rect:box(100,100,0,0)},
  ];
  assert.deepEqual([...visibleLandmarkLabels(candidates,{...options,occluders:[box(600,100,200,120),box(0,0,0,0)]})],['safe']);
  assert.equal(visibleLandmarkLabels(candidates,{width:0,height:800}).size,0);
});

test('crowded mobile icons stay inside the viewport without overlapping or hiding every choice', () => {
  const candidates = Array.from({length:42},(_,i) => ({
    id:'place-'+i, rect:box(70+(i%6)*29,200+Math.floor(i/6)*29,42,42),
  }));
  const visible = visibleLandmarkLabels(candidates,{
    width:390,height:844,priorityIds:['place-41','place-0','place-1','place-2'],
    occluders:[box(0,0,390,120),box(0,760,390,84)],
  });
  assert.ok(visible.has('place-41'),'Selected icon must survive crowding');
  assert.ok(visible.size >= 3 && visible.size < candidates.length,'Keep a useful subset of overview controls');
  const shown = candidates.filter(item=>visible.has(item.id));
  for(let i=0;i<shown.length;i++)for(let j=i+1;j<shown.length;j++)assert.equal(intersects(shown[i].rect,shown[j].rect,6),false,shown[i].id+' overlaps '+shown[j].id);
  for(const {rect} of shown)assert.ok(rect.left>=12&&rect.right<=378&&rect.top>=12&&rect.bottom<=832);
  assert.equal(candidates.length,42);
});
