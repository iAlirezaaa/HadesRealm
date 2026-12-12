import test from 'node:test';
import assert from 'node:assert/strict';
import { syncMotionPair, syncMotionRecord } from '../src/svg-motion-sync.js';

const fields = ['position', 'quaternion', 'scale', 'matrix', 'matrixWorld'];
const ancestorsVisible = object => {
  for (let p = object; p; p = p.parent) if (!p.visible) return false;
  return true;
};
function pair(parentPair = null) {
  const source = { visible: true, parent: parentPair?.source ?? null, geometry: {}, material: {}, renderOrder: 3, frustumCulled: true };
  const clone = { visible: true };
  let copies = 0;
  for (const field of fields) {
    source[field] = { value: field };
    clone[field] = { copy(value) { this.value = value.value; copies++; } };
  }
  return { source, clone, parentPair, sourceVisible: true, copies: () => copies };
}
function recordOf(...pairs) {
  return { source: pairs[0].source, clone: pairs[0].clone, pairs };
}
const sync = record => syncMotionRecord(record, ancestorsVisible, p => syncMotionPair(p, ancestorsVisible));

test('hidden nested branches propagate visibility but skip all five transform copies', () => {
  const root = pair(), hidden = pair(root), leaf = pair(hidden), sibling = pair(root);
  const record = recordOf(root, hidden, leaf, sibling);
  hidden.source.visible = false;
  assert.equal(sync(record), true);
  for (const p of [hidden, leaf]) {
    assert.equal(p.sourceVisible, false);
    assert.equal(p.clone.visible, false);
    assert.equal(p.copies(), 0);
  }
  for (const p of [root, sibling]) {
    assert.equal(p.sourceVisible, true);
    assert.equal(p.clone.visible, true);
    assert.equal(p.copies(), 5);
  }
});

test('reveal restores transforms, geometry, material and ordering including hidden-time changes', () => {
  const root = pair(), branch = pair(root), leaf = pair(branch);
  const record = recordOf(root, branch, leaf);
  sync(record);
  branch.source.visible = false;
  sync(record);
  for (const field of fields) leaf.source[field].value = `new-${field}`;
  Object.assign(leaf.source, { geometry: {}, material: [{ opacity: 0.5 }], renderOrder: -4, frustumCulled: false });
  branch.source.visible = true;
  sync(record);
  assert.equal(leaf.copies(), 10);
  assert.equal(leaf.sourceVisible, true);
  assert.equal(leaf.clone.visible, true);
  for (const field of fields) assert.equal(leaf.clone[field].value, leaf.source[field].value);
  for (const field of ['geometry', 'material', 'renderOrder', 'frustumCulled']) assert.equal(leaf.clone[field], leaf.source[field]);
  assert.equal(root.clone.matrix.value, root.source.matrixWorld.value);
  assert.equal(branch.clone.matrix.value, branch.source.matrix.value);
});

test('a visible source recovers from clone-only occlusion without stale visibility', () => {
  const root = pair(), leaf = pair(root);
  const record = recordOf(root, leaf);
  sync(record);
  root.clone.visible = false;
  leaf.clone.visible = false;
  sync(record);
  assert.equal(root.clone.visible, true);
  assert.equal(leaf.clone.visible, true);
  assert.equal(leaf.sourceVisible, true);
  assert.equal(leaf.copies(), 10);
});
