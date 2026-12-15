import test from 'node:test';
import assert from 'node:assert/strict';
import { syncSvgPaths, syncSvgViewport } from '../src/svg-path-mirror.js';

// Minimal DOM fixture; browser QA checks actual SVG output independently.
const NS = 'http://www.w3.org/2000/svg';
class Node {
  constructor(localName, attrs = {}, children = []) {
    this.localName = localName; this.namespaceURI = NS;
    this.map = new Map(Object.entries(attrs)); this.childNodes = children;
  }
  get ownerDocument() { return { createDocumentFragment: () => new Node('#fragment') }; }
  get lastChild() { return this.childNodes.at(-1); }
  get attributes() { return [...this.map].map(([name,value]) => ({name,localName:name,namespaceURI:null,value})); }
  hasChildNodes() { return !!this.childNodes.length; }
  getAttribute(name) { return this.map.get(name) ?? null; }
  setAttribute(name,value) { this.map.set(name,value); }
  removeAttribute(name) { this.map.delete(name); }
  getAttributeNS(_,name) { return this.getAttribute(name); }
  hasAttributeNS(_,name) { return this.map.has(name); }
  setAttributeNS(_,name,value) { this.setAttribute(name,value); }
  removeAttributeNS(_,name) { this.removeAttribute(name); }
  appendChild(node) {
    if (node.localName === '#fragment') {
      for (const child of node.childNodes) this.childNodes.push(child);
      node.childNodes.length = 0;
    } else this.childNodes.push(node);
  }
  replaceChildren(...nodes) { this.childNodes = []; for (const node of nodes) this.appendChild(node); }
  replaceChild(node,old) { this.childNodes[this.childNodes.indexOf(old)] = node; }
  removeChild(node) { this.childNodes.splice(this.childNodes.indexOf(node),1); }
  cloneNode(deep) { return new Node(this.localName,Object.fromEntries(this.map),deep ? this.childNodes.map(n=>n.cloneNode(true)) : []); }
}
const svg = (...children) => new Node('svg',{},children);
const path = (d, style='fill:red') => new Node('path',{d,style});
const snapshot = node => ({name:node.localName,attrs:Object.fromEntries([...node.map].sort()),children:node.childNodes.map(snapshot)});

test('unchanged SVG paths retain identity and incur no live mutations', () => {
  const source = svg(...Array.from({length:400},(_,i)=>path('M'+i+' 0L1 2Z'))), target=svg();
  assert.equal(syncSvgPaths(source,target).inserted,400);
  const old=target.childNodes.slice();
  for(let i=0;i<20;i++) assert.deepEqual(syncSvgPaths(source,target),{reused:400,inserted:0,removed:0,attributeWrites:0,fallback:false});
  assert.ok(old.every((node,i)=>node===target.childNodes[i]));
  assert.deepEqual(snapshot(target),snapshot(source));
});

test('preserves paint order, changing attributes, shrinking and growing', () => {
  const source=svg(path('A'),path('B'),path('C')),target=svg();
  syncSvgPaths(source,target); const first=target.childNodes[0];
  target.childNodes[0].setAttribute('obsolete','yes');
  source.replaceChildren(path('C','fill:blue'),path('A'));
  const stats=syncSvgPaths(source,target);
  assert.equal(stats.removed,1); assert.equal(stats.attributeWrites,4);
  assert.equal(target.childNodes[0],first); assert.deepEqual(snapshot(target),snapshot(source));
  source.appendChild(path('D')); assert.equal(syncSvgPaths(source,target).inserted,1);
  assert.deepEqual(snapshot(target),snapshot(source));
  source.replaceChildren(); assert.equal(syncSvgPaths(source,target).removed,3);
});

test('non-path subtrees are cloned; returning to paths reconciles safely', () => {
  const group=new Node('g',{transform:'translate(1)'},[path('Q')]);
  const source=svg(group),target=svg(path('A'));
  assert.equal(syncSvgPaths(source,target).fallback,true);
  assert.notEqual(target.childNodes[0],group); assert.deepEqual(snapshot(target),snapshot(source));
  source.replaceChildren(path('R')); assert.equal(syncSvgPaths(source,target).fallback,false);
  assert.deepEqual(snapshot(target),snapshot(source));
});

test('viewport sync leaves display classes and transparency unchanged', () => {
  const source=new Node('svg',{viewBox:'-50 -50 100 100',width:'100',height:'100',style:'background:red'});
  const target=new Node('svg',{class:'motion',style:'background:transparent',width:'10'});
  syncSvgViewport(source,target); assert.equal(target.getAttribute('viewBox'),source.getAttribute('viewBox'));
  assert.equal(target.getAttribute('height'),'100'); assert.equal(target.getAttribute('width'),'100');
  assert.equal(target.getAttribute('class'),'motion'); assert.equal(target.getAttribute('style'),'background:transparent');
  source.removeAttribute('height'); syncSvgViewport(source,target); assert.equal(target.getAttribute('height'),null);
});

test('standard d/style paths bypass generic attribute membership scans', () => {
  const from=path('A','fill:red'), to=path('B','fill:blue');
  let scans=0;
  const original=from.hasAttributeNS.bind(from);
  from.hasAttributeNS=(...args)=>{ scans++; return original(...args); };
  const source=svg(from), target=svg(to);
  assert.equal(syncSvgPaths(source,target).attributeWrites,2);
  assert.equal(scans,0);
  assert.equal(target.childNodes[0],to);
  assert.deepEqual(snapshot(target),snapshot(source));
  assert.equal(syncSvgPaths(source,target).attributeWrites,0);
  assert.equal(scans,0);
});

test('two attributes are not enough when a path lacks d or style', () => {
  const source=svg(new Node('path',{d:'',opacity:'0'})),target=svg(path('A'));
  assert.equal(syncSvgPaths(source,target).attributeWrites,3);
  assert.deepEqual(snapshot(target),snapshot(source));
  source.replaceChildren(path('',''));
  assert.equal(syncSvgPaths(source,target).attributeWrites,2);
  assert.deepEqual(snapshot(target),snapshot(source));
});

test('growing a projection batches the new suffix without replacing retained paths', () => {
  const source = svg(path('A'), path('B')), target = svg();
  syncSvgPaths(source, target);
  const retained = target.childNodes.slice();
  for (let i = 0; i < 8000; i++) source.appendChild(path(String(i)));
  const append = target.appendChild.bind(target);
  let calls = 0;
  target.appendChild = node => { calls++; append(node); };
  assert.deepEqual(syncSvgPaths(source, target), {reused:2,inserted:8000,removed:0,attributeWrites:0,fallback:false});
  assert.equal(calls, 1);
  assert.equal(target.childNodes[0], retained[0]);
  assert.equal(target.childNodes[1], retained[1]);
  assert.deepEqual(snapshot(target), snapshot(source));
});

test('mixed projection clones a large subtree without spreading a variadic node list', () => {
  const source = svg(new Node('g', {transform:'translate(1)'}, [path('Q')])), target = svg(path('old'));
  for (let i = 0; i < 140000; i++) source.appendChild(path(String(i)));
  const replace = target.replaceChildren.bind(target);
  target.replaceChildren = (...nodes) => { assert.equal(nodes.length, 1); replace(...nodes); };
  assert.deepEqual(syncSvgPaths(source, target), {reused:0,inserted:140001,removed:1,attributeWrites:0,fallback:true});
  assert.equal(target.childNodes.length, source.childNodes.length);
  assert.deepEqual(snapshot(target.childNodes[0]), snapshot(source.childNodes[0]));
  for (let i = 1; i < source.childNodes.length; i++) {
    assert.equal(target.childNodes[i].getAttribute('d'), source.childNodes[i].getAttribute('d'));
    assert.equal(target.childNodes[i].getAttribute('style'), source.childNodes[i].getAttribute('style'));
  }
  assert.notEqual(target.childNodes[0], source.childNodes[0]);
});
