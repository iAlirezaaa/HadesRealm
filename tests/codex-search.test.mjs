import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { matchesCodexEntry } from '../src/codex-search.js';

const knowledge = JSON.parse(await readFile(new URL('../src/mythology/knowledge.json', import.meta.url), 'utf8'));
const byId = id => knowledge.characters.find(c => c.id === id);

test('codex searches visible bilingual fields and supports multiword queries', () => {
  const sample = {"title":{"fa":"كتابِ جهان","en":"The Atlas"},"traditionEn":"Roman reception","appearanceEn":"Silver pillars","locationsEn":["Oath water","Far shore"],"aliases":["Underworld"],"sourceIds":["hidden-secret"]};
  assert.equal(matchesCodexEntry(sample, ' ATLAS   ROMAN '), true);
  assert.equal(matchesCodexEntry(sample, 'silver shore'), true);
  assert.equal(matchesCodexEntry(sample, 'oath water'), true);
  assert.equal(matchesCodexEntry(sample, 'کتاب'), true);
  assert.equal(matchesCodexEntry({title:{fa:'راه‌ارواح'}}, 'راه ارواح'), true);
  assert.equal(matchesCodexEntry(sample, 'hidden-secret'), false);
  assert.equal(matchesCodexEntry(sample, '[object Object]'), false);
  assert.equal(matchesCodexEntry(sample, 'atlas missing'), false);
  assert.equal(matchesCodexEntry(sample, '  '), true);
  assert.equal(matchesCodexEntry(null, 'anything'), false);
  assert.equal(matchesCodexEntry({title:'A source',passage:'6.18–21',traditionEn:'Roman'}, 'Roman 6.18'), true);
});

test('cosmic character accounts retain complete bilingual fields and precise references', () => {
  const expected = {
  "erinyes": [
    "hesiod-theogony:۱۷۶–۱۸۷",
    "apollodorus-1:۱.۱.۴",
    "aeschylus-eumenides:۴۶–۵۶؛ ۳۲۱–۳۹۶؛ ۱۰۲۱–۱۰۴۷",
    "ovid-met4:۴.۴۴۷–۴۵۴"
  ],
  "styx": [
    "hesiod-theogony:۷۷۵–۸۰۶"
  ],
  "iris": [
    "hesiod-theogony:۷۷۵–۸۰۶"
  ],
  "hecatoncheires": [
    "hesiod-theogony:۱۴۷–۱۵۳؛ ۶۱۷–۷۳۵؛ ۸۱۵–۸۱۹",
    "apollodorus-1:۱.۲.۱"
  ],
  "titans": [
    "hesiod-theogony:۶۱۷–۷۳۵",
    "apollodorus-1:۱.۲.۱"
  ],
  "shades": [
    "homer-od11:۱۱.۱۵۲–۲۲۴؛ ۳۸۷–۵۶۷",
    "homer-od24:۲۴.۱–۲۲"
  ]
};
  const sources = new Set(knowledge.sources.map(s => s.id));
  const regions = new Set(knowledge.regions.map(r => r.id));
  for (const [id, refs] of Object.entries(expected)) {
    const e = byId(id);
    assert.ok(e, id);
    for (const key of ['roleEn','descriptionEn','appearanceEn','traditionEn','designNoteEn','regionLinkNoteEn']) {
      assert.equal(typeof e[key], 'string', id + '.' + key);
      assert.ok(e[key].trim().length > 10);
      assert.doesNotMatch(e[key], /[\u0600-\u06ff]/u);
    }
    assert.equal(e.locationsEn.length, e.locations.length);
    assert.ok(e.locationsEn.every(x => typeof x === 'string' && x.trim() && !/[\u0600-\u06ff]/u.test(x)));
    assert.deepEqual(e.sources.map(s => s.id + ':' + s.passage), refs);
    assert.ok(e.sources.every(s => sources.has(s.id)));
    assert.ok(e.regionIds.length && e.regionIds.every(r => regions.has(r)));
  }
  assert.match(byId('erinyes').descriptionEn, /alternative genealogies/);
  assert.match(byId('hecatoncheires').designNoteEn, /literary number of limbs separately/);
  assert.match(byId('titans').descriptionEn, /inaccurate to say that all Titans are prisoners/);
  assert.match(byId('shades').descriptionEn, /Ajax even refuses/);
  assert.equal(matchesCodexEntry(byId('iris'), 'golden vessel'), true);
  assert.equal(matchesCodexEntry(byId('styx'), 'silver pillars'), true);
});

test('interactive codex applies the same search to entries and sources', async () => {
  const lore = await readFile(new URL('../src/world-lore.js', import.meta.url), 'utf8');
  assert.match(lore, /knowledge\.sources\.filter\(item=>matchesCodexEntry\(item,query\)\)/);
  assert.match(lore, /knowledge\[category\]\.filter\(item=>matchesCodexEntry\(item,query\)\)/);
});
