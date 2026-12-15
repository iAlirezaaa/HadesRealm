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

test('document fragments transfer children in order and remain detached and reusable', () => {
  const target = new SvgElement('svg'), tail = path('tail');
  target.appendChild(tail);
  const fragment = target.ownerDocument.createDocumentFragment();
  const a = path('A'), b = path('B'), c = path('C');
  assert.equal(fragment.nodeType, 11);
  assert.equal(fragment.ownerDocument, target.ownerDocument);
  fragment.appendChild(a); fragment.appendChild(b);
  assert.equal(a.parentNode, fragment);
  assert.equal(target.insertBefore(fragment, tail), fragment);
  assert.deepEqual(target.childNodes, [a, b, tail]);
  assert.equal(fragment.childNodes.length, 0);
  assert.equal(fragment.parentNode, null);
  assert.equal(a.parentNode, target); assert.equal(b.parentNode, target);
  fragment.appendChild(c);
  target.replaceChildren(fragment);
  assert.deepEqual(target.childNodes, [c]);
  assert.equal(c.parentNode, target);
  assert.equal(a.parentNode, null); assert.equal(b.parentNode, null); assert.equal(tail.parentNode, null);
  assert.equal(fragment.childNodes.length, 0);
  assert.equal(fragment.parentNode, null);
  assert.equal(target.appendChild(fragment), fragment);
  assert.deepEqual(target.childNodes, [c]);
  assert.equal(c.cloneNode(true).ownerDocument, target.ownerDocument);
});
