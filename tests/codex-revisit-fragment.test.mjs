import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const builder = await readFile(new URL('../scripts/build-codex.mjs', import.meta.url), 'utf8');

function fixture(source) {
  const client = new Function(source.slice(source.indexOf('const CLIENT_SCRIPT ='),source.indexOf('function validateKnowledge'))+'\nreturn CLIENT_SCRIPT;')();
  const listeners = {};
  const field = value => ({value,addEventListener(name,fn){this[name]=fn;}});
  const input=field(''), select=field('all'), language=field('en');
  const control={hidden:true}, message={}, empty={hidden:true}, form=field('');
  const parent={hidden:false,textContent:'Acheron',dataset:{category:'regions'}};
  const catalog={hidden:false,querySelectorAll:()=>[parent],querySelector:()=>null};
  let scrolls=0;
  const target={hidden:false,open:false,closest(key){return key==='[data-catalog-section]'?catalog:key==='[data-entry]'?parent:this;},scrollIntoView(){scrolls++;}};
  const elements={'codex-query':input,'codex-category':select,'search-message':message,'codex-search':form,'codex-reading-language':language,'codex-language-controls':control,'no-results':empty,'english-region-acheron':target};
  const document={documentElement:{dataset:{}},getElementById:id=>elements[id]||null,querySelectorAll(selector){
    return selector==='[data-entry]'?[parent]:selector==='[data-catalog-section]'?[catalog]:selector==='.english-reading'?[target]:[];
  },addEventListener(name,fn){listeners[name]=fn;}};
  const window={addEventListener(name,fn){listeners[name]=fn;}};
  const location={hash:'#english-region-acheron'};
  const writes=[];
  new Function('document','window','location','localStorage','requestAnimationFrame',client)(document,window,location,{getItem:()=> 'en',setItem:(...args)=>writes.push(args)},fn=>fn());
  function filter(){input.value='absent';select.value='characters';input.input();}
  function click(options={}) {
    let prevented=false;
    const anchor={target:options.target||'',hasAttribute:name=>name==='download'&&Boolean(options.download),getAttribute:()=>options.href??location.hash};
    const event={button:0,...options,target:{closest:()=>anchor},preventDefault(){prevented=true;}};
    listeners.click?.(event);
    return prevented;
  }
  return {input,select,parent,catalog,target,filter,click,scrolls:()=>scrolls,writes,location};
}

test('BK-03 repeated fragment reveals filtered destination without changing saved language or history',()=>{
  const f=fixture(builder);f.filter();
  assert.equal(f.parent.hidden,true);assert.equal(f.catalog.hidden,true);
  f.target.open=false;const before=f.scrolls();
  assert.equal(f.click(),true);
  assert.equal(f.input.value,'');assert.equal(f.select.value,'all');
  assert.equal(f.parent.hidden,false);assert.equal(f.catalog.hidden,false);
  assert.equal(f.target.open,true);assert.equal(f.scrolls(),before+1);
  assert.equal(f.location.hash,'#english-region-acheron');assert.deepEqual(f.writes,[]);
});

test('BK-03 repeated-fragment handler leaves ordinary navigation and modified clicks alone',()=>{
  const f=fixture(builder);f.filter();
  const before=f.scrolls();
  for(const options of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1},{defaultPrevented:true},{href:'#another'},{href:'https://example.com'},{target:'_blank'},{download:true}]) {
    assert.equal(f.click(options),false);
    assert.equal(f.parent.hidden,true);
  }
  assert.equal(f.scrolls(),before);assert.deepEqual(f.writes,[]);
});
