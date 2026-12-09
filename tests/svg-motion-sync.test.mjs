import test from 'node:test';
import assert from 'node:assert/strict';
import { syncMotionRecord } from '../src/svg-motion-sync.js';

function fixture(count = 3) {
  const parent = { visible: true, parent: null };
  const source = { visible: true, parent, position: 0 };
  const clone = { visible: true, position: 0 };
  const pairs = [{ source, clone, sourceVisible: true }];
  for (let i = 1; i < count; i++) pairs.push({ source: { visible: true, position: i }, clone: { visible: true, position: i }, sourceVisible: true });
  const record = { source, clone, pairs };
  let visits = 0;
  const ancestorsVisible = object => {
    for (let p = object; p; p = p.parent) if (!p.visible) return false;
    return true;
  };
  const syncPair = pair => {
    visits++;
    pair.sourceVisible = pair.source.visible;
    pair.clone.visible = pair.sourceVisible;
    pair.clone.position = pair.source.position;
  };
  return { parent, record, run: () => syncMotionRecord(record, ancestorsVisible, syncPair), visits: () => visits };
}

test('invisible root and invisible ancestor suppress the whole clone without pair copies', () => {
  const f = fixture(400);
  f.record.source.visible = false;
  assert.equal(f.run(), false);
  assert.equal(f.record.clone.visible, false);
  assert.equal(f.record.pairs[0].sourceVisible, false);
  f.record.source.visible = true;
  f.parent.visible = false;
  assert.equal(f.run(), false);
  assert.equal(f.visits(), 0);
});

test('revealing a root refreshes every descendant including changes made while hidden', () => {
  const f = fixture();
  f.parent.visible = false;
  f.run();
  f.record.pairs[1].source.position = 42;
  f.record.pairs[2].source.visible = false;
  f.parent.visible = true;
  assert.equal(f.run(), true);
  assert.equal(f.visits(), 3);
  assert.equal(f.record.clone.visible, true);
  assert.equal(f.record.pairs[1].clone.position, 42);
  assert.equal(f.record.pairs[2].clone.visible, false);
});

test('visible root retains the full original update order', () => {
  const f = fixture(20);
  const order = [];
  assert.equal(syncMotionRecord(f.record, () => true, pair => order.push(pair)), true);
  assert.deepEqual(order, f.record.pairs);
});
