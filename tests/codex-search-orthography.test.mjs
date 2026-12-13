import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { matchesCodexEntry } from '../src/codex-search.js';

const knowledge = JSON.parse(await readFile(new URL('../src/mythology/knowledge.json', import.meta.url), 'utf8'));
const builder = await readFile(new URL('../scripts/build-codex.mjs', import.meta.url), 'utf8');
const client = new Function(builder.slice(builder.indexOf('const CLIENT_SCRIPT ='), builder.indexOf('function validateKnowledge')) + '\nreturn CLIENT_SCRIPT;')();
const normalize = new Function(client.split('\n').find(line=>line.includes('var normalize=function')) + '\nreturn normalize;')();
const readerMatches = (text,query) => normalize(query).split(' ').filter(Boolean).every(term=>normalize(text).includes(term));

test('BK-03 finds the actual vocalized Ovid source with ordinary Persian and either digit script',()=>{
  const source=knowledge.sources.find(item=>item.id==='ovid-met5');
  assert.ok(source);
  assert.match(source.title,/پروسِرپینا/);
  const text=[source.title,source.author,source.work,source.passage,source.url,source.id].join(' ');
  for(const query of ['پروسرپینا','پروسرپینا 5.341','پروسِرپینا ٥.٣٤١','پروسِرپینا ۵.۳۴۱']){
    assert.equal(matchesCodexEntry(source,query),true,query);
    assert.equal(readerMatches(text,query),true,query);
  }
  for(const query of ['پروسرپینا 5.999','پروسرپینا unrelated']){
    assert.equal(matchesCodexEntry(source,query),false,query);
    assert.equal(readerMatches(text,query),false,query);
  }
});

test('BK-03 both search surfaces fold diacritics and digits without changing title data or hidden IDs',()=>{
  for(const [title,query,expected] of [
    ['Menoitēs','Menoites','menoites'],['كتابِ','کتاب','کتاب'],
    ['پروسِرپینا','پروسرپینا','پروسرپینا'],['۵.۳۴۱','5.341','5.341'],
    ['٥.٣٤١','5.341','5.341'],['راه‌ارواح','راه ارواح','راه ارواح'],
    ['آئنیاس','آئنیاس','آئنیاس'],['هـادس','هادس','هادس'],
    ['  SILVER   Shore ','silver shore','silver shore']
  ]){
    assert.equal(normalize(title),expected);
    assert.equal(readerMatches(title,query),true);
    assert.equal(matchesCodexEntry({title},query),true);
  }
  assert.equal(matchesCodexEntry({title:'Menoitēs',id:'hidden-secret'},'hidden-secret'),false);
  assert.equal(matchesCodexEntry({title:'آئنیاس'},'اینیاس'),false);
});
