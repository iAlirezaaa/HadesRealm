import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const knowledge = JSON.parse(await read('../src/mythology/knowledge.json'));
const ids = ['threshold','taenarum','oceanus','dream-gates','acheron','charon-dock','unburied-shore','cerberus-gate'];
test('BK-02 eight translated regions have complete English fields and preserved references', () => {
  const sourceIds = new Set(knowledge.sources.map(source => source.id));
  for (const id of ids) {
    const region = knowledge.regions.find(entry => entry.id === id);
    assert.ok(region, id);
    for (const key of ['descriptionEn','statusNoteEn','visualIdentityEn','designNoteEn']) {
      assert.equal(typeof region[key], 'string', id + '.' + key);
      assert.ok(region[key].trim().length > 30, id + '.' + key);
      assert.doesNotMatch(region[key], /[\u0600-\u06ff]/u);
    }
    assert.equal(region.inhabitantsEn.length, region.inhabitants.length);
    assert.ok(region.inhabitantsEn.every(value => typeof value === 'string' && value.trim() && !/[\u0600-\u06ff]/u.test(value)));
    assert.ok(region.sources.length && region.sources.every(ref => sourceIds.has(ref.id) && ref.passage));
    assert.ok(region.connections.every(connection => knowledge.regions.some(entry => entry.id === connection)));
  }
});
test('Both English readers use translated tradition and environmental fields', async () => {
  const lore = await read('../src/world-lore.js');
  const builder = await read('../scripts/build-codex.mjs');
  assert.match(lore, /item\.statusNoteEn\|\|item\.variantNoteEn/);
  assert.match(builder, /item\.statusNoteEn \|\| item\.variantNoteEn/);
  assert.match(builder, /item\.inhabitantsEn \|\| item\.locationsEn/);
  assert.match(builder, /item\.visualIdentityEn \|\| item\.appearanceEn/);
});

test('BK-02 crossing entries retain the precise Greek and Roman source links', () => {
  const expected = {
    'acheron': ['geo-odyssey10:10.513–515','geo-pausanias10:10.28.1–2'],
    'charon-dock': ['geo-pausanias10:10.28.1–2','met-charon:شیء 21.88.17؛ لباس کار، کلاه و قایقران'],
    'unburied-shore': ['geo-iliad23:23.65–76','homer-od11:11.51–83','geo-aeneid-burial:6.325–330'],
    'cerberus-gate': ['geo-theogony:767–774','geo-apollodorus2:2.5.12'],
  };
  for (const [id, refs] of Object.entries(expected)) {
    const region = knowledge.regions.find(entry => entry.id === id);
    assert.deepEqual(region.sources.map(ref => ref.id + ':' + ref.passage), refs);
  }
  const unburied = knowledge.regions.find(entry => entry.id === 'unburied-shore');
  assert.match(unburied.descriptionEn, /Virgil's Roman account/);
  assert.match(unburied.designNoteEn, /living world/);
});
