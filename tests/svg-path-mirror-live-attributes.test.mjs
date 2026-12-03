import test from 'node:test';
import assert from 'node:assert/strict';
import { syncSvgPaths } from '../src/svg-path-mirror.js';
const NS='http://www.w3.org/2000/svg';
function path(attrs){
 const map=new Map(Object.entries(attrs)); const reads=()=>[...map].map(([name,value])=>({name,localName:name,namespaceURI:null,value}));
 const live=new Proxy({}, {get(_,key){if(key===Symbol.iterator)throw new Error('no temporary iteration');if(key==='length')return map.size;return reads()[Number(key)];}});
 return {namespaceURI:NS,localName:'path',hasChildNodes:()=>false,attributes:live,map,hasAttributeNS:(_,n)=>map.has(n),getAttributeNS:(_,n)=>map.get(n)??null,removeAttributeNS:(_,n)=>map.delete(n),setAttributeNS:(_,n,v)=>map.set(n,v)};
}
test('adjacent stale attributes removed from a live list without skipping',()=>{
 const from=path({d:'M0 0',style:'fill:red'}),to=path({d:'M1 1',extra:'a',obsolete:'b',style:'fill:red',tail:'c'});
 const source={childNodes:[from]},target={childNodes:[to]};
 assert.deepEqual(syncSvgPaths(source,target),{reused:1,inserted:0,removed:0,attributeWrites:4,fallback:false});
 assert.deepEqual(Object.fromEntries(to.map),Object.fromEntries(from.map));
 assert.equal(syncSvgPaths(source,target).attributeWrites,0);
 assert.equal(target.childNodes[0],to);
});
test('45,234 retained paths preserve geometry, identity and write count',()=>{
 const source={childNodes:Array.from({length:45234},()=>path({d:'M0 0',style:'fill:red'}))};
 const target={childNodes:Array.from({length:45234},()=>path({d:'M0 0',style:'fill:red'}))};
 const old=target.childNodes.slice();
 assert.deepEqual(syncSvgPaths(source,target),{reused:45234,inserted:0,removed:0,attributeWrites:0,fallback:false});
 assert.ok(old.every((n,i)=>target.childNodes[i]===n));
});
