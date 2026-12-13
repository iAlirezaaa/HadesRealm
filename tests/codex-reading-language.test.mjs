import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const builder = await readFile(new URL('../scripts/build-codex.mjs', import.meta.url), 'utf8');
const client = new Function(builder.slice(builder.indexOf('const CLIENT_SCRIPT ='),builder.indexOf('function validateKnowledge'))+'\nreturn CLIENT_SCRIPT;')();
const setup = client.slice(client.indexOf('  var readingSelect='),client.indexOf('  function revealHash(){'));

function fixture(saved, blocked=false) {
  const control={hidden:true}, select={value:'',addEventListener(name,fn){assert.equal(name,'change');this.change=fn;}};
  const details=[{open:false},{open:true}], root={dataset:{}}, writes=[];
  const document={documentElement:root,getElementById:id=>id==='codex-reading-language'?select:control,
    querySelectorAll(selector){assert.equal(selector,'.english-reading');return details;}};
  const storage={getItem(){if(blocked)throw Error('blocked');return saved;},setItem(key,value){if(blocked)throw Error('blocked');writes.push([key,value]);}};
  new Function('document','localStorage',setup)(document,storage);
  return {control,select,details,root,writes};
}
test('BK-03 restores English preference, toggles both ways and saves only explicit changes',()=>{
  const f=fixture('en');
  assert.equal(f.root.dataset.catalogLanguage,'en');
  assert.equal(f.select.value,'en');
  assert.equal(f.control.hidden,false);
  assert.ok(f.details.every(x=>x.open));
  assert.deepEqual(f.writes,[]);
  f.select.value='fa';f.select.change();
  assert.equal(f.root.dataset.catalogLanguage,'fa');
  assert.ok(f.details.every(x=>!x.open));
  f.select.value='en';f.select.change();
  assert.ok(f.details.every(x=>x.open));
  assert.deepEqual(f.writes,[['hades-realm.codex-language.v1','fa'],['hades-realm.codex-language.v1','en']]);
});
test('BK-03 invalid or unavailable storage never prevents switching or Persian fallback',()=>{
  for(const f of [fixture('invalid'),fixture(null,true)]) {
    assert.equal(f.select.value,'fa');assert.ok(f.details.every(x=>!x.open));
    f.select.value='en';f.select.change();
    assert.equal(f.root.dataset.catalogLanguage,'en');
    assert.ok(f.details.every(x=>x.open));
  }
});
test('BK-03 English mode only hides translated Persian catalogue bodies on screen',()=>{
  assert.ok(builder.includes('@media screen{html[data-catalog-language="en"] .entry[data-has-english] .persian-reading{display:none}'));
  assert.ok(builder.includes("const hasEnglish = Boolean(item.summaryEn || item.descriptionEn)"));
  assert.ok(builder.includes("hasEnglish ? ' data-has-english' : ''"));
  assert.ok(builder.includes('id="codex-language-controls" hidden'));
  assert.ok(builder.includes('id="codex-reading-language" aria-describedby="codex-language-note"'));
  assert.ok(client.indexOf('setupReadingLanguage();')<client.indexOf('if(location.hash)revealHash()'));
});
