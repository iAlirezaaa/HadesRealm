import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const knowledge = JSON.parse(await read('../src/mythology/knowledge.json'));
const builder = await read('../scripts/build-codex.mjs');

// Exercise the actual HTML assembly without running the full research build.
function renderer(source) {
  const begin = source.indexOf('const sourceLinks =');
  const end = source.indexOf('  function catalogSection(', begin);
  assert.ok(begin >= 0 && end > begin);
  const helpers = source.slice(source.indexOf('const esc ='),source.indexOf('const normalize ='));
  return new Function('knowledge', 'Intl', helpers + `
    const sourceById = new Map(knowledge.sources.map(x=>[x.id,x]));
    const regionById = new Map(knowledge.regions.map(x=>[x.id,x]));
    const characterById = new Map(knowledge.characters.map(x=>[x.id,x]));
    const TRADITIONS = {}, KIND_NAMES = {};
    const traditionLabel = value=>value;
    const plan = {isDetailedRegion:()=>true,mapPlaceForRegion:()=>null,regionPhase:()=>1};
    const phaseById = new Map([[1,{}]]);
  ` + source.slice(begin,end) + '\nreturn entryHTML;')(knowledge,Intl);
}
test('BK-03 English reading anchors, linked entries and references are present across the catalogue', () => {
  const render = renderer(builder);
  const types = {regions:'region',characters:'character',stories:'story'};
  for (const [category,type] of Object.entries(types)) for (const [i,item] of knowledge[category].entries()) {
    const html = render(item,category,i);
    const start = html.indexOf('<details class="english-reading"');
    assert.ok(start >= 0,item.id);
    const english = html.slice(start,html.indexOf('</details>',start));
    assert.ok(english.includes('id="english-'+type+'-'+item.id+'"'),item.id);
    assert.ok(english.includes('Sources and references'),item.id);
    for(const ref of item.sources) assert.ok(english.includes('href="#source-'+ref.id+'"'),item.id+':'+ref.id);
    assert.ok(english.includes('Read source ↗'),item.id);
    if(category==='regions') assert.ok(english.includes('<h4>Summary</h4>'),item.id);
    for(const id of category==='regions'?item.connections||[]:category==='characters'?item.regionIds||[]:[]) assert.ok(english.includes('href="#english-region-'+id+'"'),item.id+':'+id);
    if(category==='stories') for(const id of item.characters||[]) assert.ok(english.includes('href="#english-character-'+id+'"'),item.id+':'+id);
    assert.ok(html.slice(html.indexOf('</details>',start)).includes('متن منبع ↗'),item.id);
  }
});
test('BK-03 a filtered English deep link reveals its hidden parent even when its category remains visible', () => {
  const source = builder.slice(builder.indexOf('const CLIENT_SCRIPT ='),builder.indexOf('function validateKnowledge'));
  const client = new Function(source+'\nreturn CLIENT_SCRIPT;')();
  const f = client.slice(client.indexOf('function revealHash(){'),client.indexOf('  window.addEventListener("hashchange"'));
  const parent={hidden:true}, catalog={hidden:false}, input={value:'another article'}, select={value:'regions'};
  let applied=0,scrolled=0;
  const target={hidden:false,open:false,closest(key){return key==='[data-catalog-section]'?catalog:key==='[data-entry]'?parent:this},scrollIntoView(){scrolled++}};
  const document={getElementById:id=>id==='english-region-threshold'?target:null};
  new Function('document','location','input','select','apply','requestAnimationFrame',f+'\nrevealHash();')(document,{hash:'#english-region-threshold'},input,select,()=>{applied++;parent.hidden=false},fn=>fn());
  assert.equal(applied,1);assert.equal(input.value,'');assert.equal(select.value,'all');assert.equal(parent.hidden,false);assert.equal(target.open,true);assert.equal(scrolled,1);
});
