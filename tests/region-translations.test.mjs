import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const knowledge = JSON.parse(await read('../src/mythology/knowledge.json'));
const ids = ['threshold','taenarum','oceanus','dream-gates'];
test('BK-02 first four regions have complete English fields and preserved references', () => {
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
    assert.ok(region.inhabitantsEn.every(value => typeof value === 'string' && value.trim()));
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
