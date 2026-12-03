import test from 'node:test';
import assert from 'node:assert/strict';
import { applyProjectedLandmark } from '../src/landmark-label-layout.js';

function trackedLabel(initiallyHidden = true) {
  const writes = [], state = { hidden: initiallyHidden, left: '', top: '' };
  const element = {
    get hidden() { return state.hidden; },
    set hidden(value) { writes.push(['hidden', value]); state.hidden = value; },
    style: {
      get left() { return state.left; },
      set left(value) { writes.push(['left', value]); state.left = value; },
      get top() { return state.top; },
      set top(value) { writes.push(['top', value]); state.top = value; },
    },
  };
  return { element, writes, state };
}
const canvas = { left: 12, top: 8 };

test('camera movement makes no DOM writes for already hidden, rejected projections', () => {
  const labels = Array.from({ length: 56 }, () => trackedLabel());
  for (let frame = 0; frame < 100; frame++) for (const { element } of labels) {
    assert.equal(applyProjectedLandmark(element, { x: frame * 3, y: frame * 2, visible: false }, null), false);
  }
  assert.equal(labels.reduce((sum, label) => sum + label.writes.length, 0), 0);
});

test('a visible label is hidden once, and its next visible projection updates before revealing', () => {
  const { element, writes, state } = trackedLabel(false);
  assert.equal(applyProjectedLandmark(element, { x: 90, y: 70, visible: false }, canvas), false);
  assert.equal(applyProjectedLandmark(element, { x: 10, y: 20, visible: false }, canvas), false);
  assert.deepEqual(writes, [['hidden', true]]);
  assert.equal(applyProjectedLandmark(element, { x: 40, y: 60, visible: true }, canvas), true);
  assert.deepEqual(writes.slice(1), [['left', '52px'], ['top', '68px'], ['hidden', false]]);
  assert.deepEqual(state, { hidden: false, left: '52px', top: '68px' });
});

test('unchanged visible coordinates cause no writes; a collision-hidden label can be measured again', () => {
  const { element, writes } = trackedLabel();
  const projection = { x: 10.5, y: 21.25, visible: true };
  applyProjectedLandmark(element, projection, canvas);
  writes.length = 0;
  assert.equal(applyProjectedLandmark(element, projection, canvas), true);
  assert.deepEqual(writes, []);
  element.hidden = true; // The real collision pass may reject a candidate.
  writes.length = 0;
  assert.equal(applyProjectedLandmark(element, projection, canvas), true);
  assert.deepEqual(writes, [['hidden', false]]);
  writes.length = 0;
  assert.equal(applyProjectedLandmark(element, projection, { left: 20, top: 8 }), true);
  assert.deepEqual(writes, [['left', '30.5px']]);
});
