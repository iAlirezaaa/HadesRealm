import test from 'node:test';
import assert from 'node:assert/strict';
import { SvgElement } from './fixtures/svg-element.mjs';
import { syncSvgPaths, syncSvgViewport } from '../src/svg-path-mirror.js';

const XLINK = 'http://www.w3.org/1999/xlink';
const path = d => { const node = new SvgElement('path'); node.setAttribute('d', d); return node; };

test('SVG fixture clones independently and maintains namespace and parent links', () => {
  const svg = new SvgElement('svg'), child = path('M0 0');
  svg.setAttribute('width', 390); svg.classList.add('motion');
  child.setAttributeNS(XLINK, 'xlink:href', '#a'); svg.appendChild(child);
  const shallow = svg.cloneNode(false), deep = svg.cloneNode(true);
  assert.equal(shallow.childElementCount, 0);
  assert.equal(shallow.getAttribute('class'), 'motion');
  assert.equal(deep.firstChild.getAttributeNS(XLINK, 'href'), '#a');
  assert.notEqual(deep.firstChild, child);
  assert.equal(deep.firstChild.parentNode, deep);
  deep.firstChild.setAttributeNS(XLINK, 'xlink:href', '#b');
  assert.equal(child.getAttributeNS(XLINK, 'href'), '#a');
  shallow.appendChild(child);
  assert.equal(svg.childElementCount, 0);
  assert.equal(child.parentNode, shallow);
});

test('real path mirror can reuse, mutate and detach paths in the Ixion fixture', () => {
  const source = new SvgElement('svg'), target = source.cloneNode(false);
  const a = path('M0 0'), b = path('M1 1');
  source.appendChild(a); source.appendChild(b);
  source.setAttribute('width', 390); source.setAttribute('height', 844);
  syncSvgViewport(source, target);
  assert.equal(target.getAttribute('height'), '844');
  assert.equal(syncSvgPaths(source, target).inserted, 2);
  const first = target.firstChild, last = target.lastChild;
  assert.notEqual(first, a);
  assert.deepEqual(syncSvgPaths(source, target), { reused: 2, inserted: 0, removed: 0, attributeWrites: 0, fallback: false });
  a.setAttributeNS(XLINK, 'xlink:href', '#new'); a.setAttribute('d', 'M2 2'); b.remove();
  assert.deepEqual(syncSvgPaths(source, target), { reused: 1, inserted: 0, removed: 1, attributeWrites: 2, fallback: false });
  assert.equal(target.firstChild, first); assert.equal(first.getAttribute('d'), 'M2 2');
  assert.equal(first.getAttributeNS(XLINK, 'href'), '#new'); assert.equal(last.parentNode, null);
  a.removeAttributeNS(XLINK, 'href');
  assert.equal(syncSvgPaths(source, target).attributeWrites, 1);
  assert.equal(first.getAttributeNS(XLINK, 'href'), null);
  source.replaceChildren(new SvgElement('g'));
  assert.equal(syncSvgPaths(source, target).fallback, true);
  assert.equal(first.parentNode, null);
  assert.equal(target.firstChild.localName, 'g');
  assert.equal(target.firstChild.parentNode, target);
  source.replaceChildren(path('M3 3'));
  assert.equal(syncSvgPaths(source, target).inserted, 1);
  assert.equal(target.firstChild.localName, 'path');
});
