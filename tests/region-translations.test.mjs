import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const knowledge = JSON.parse(await read('../src/mythology/knowledge.json'));
const ids = ['threshold','taenarum','oceanus','dream-gates','acheron','charon-dock','unburied-shore','cerberus-gate','asphodel','judgement','palace','persephone-garden','styx','cocytus','phlegethon','acherousia'];
test('BK-02 sixteen translated regions have complete English fields and preserved references', () => {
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

test('BK-02 central realms preserve traditions, precise citations and artistic boundaries', () => {
  const byId = id => knowledge.regions.find(entry => entry.id === id);
  const expected = {
    asphodel: ['geo-odyssey24:24.1–18','geo-odyssey11:11.539; 11.572–575'],
    judgement: ['geo-gorgias:523e–524a','geo-odyssey11:11.567–571'],
    palace: ['geo-theogony:767–774','geo-hymn-demeter:334–385','plato-cratylus:۴۰۳a–۴۰۴b؛ نام پلوتون و فراوانیِ برخاسته از زمین','getty-pluto:شیء 71.AA.438؛ شاخ فراوانی','getty-underworld-krater:بخش ۱؛ هادس و پرسفونه در کاخ'],
    'persephone-garden': ['geo-odyssey10:10.508–512','geo-hymn-demeter:371–374; 405–413'],
  };
  for (const [id, refs] of Object.entries(expected)) {
    assert.deepEqual(byId(id).sources.map(ref => ref.id + ':' + ref.passage), refs);
  }
  assert.match(byId('asphodel').descriptionEn, /do not restrict Asphodel to a fixed moral category/);
  assert.match(byId('judgement').descriptionEn, /Gorgias/);
  assert.match(byId('judgement').statusNoteEn, /specifically Platonic/);
  assert.match(byId('palace').descriptionEn, /supplies no floor plan/);
  assert.match(byId('palace').designNoteEn, /not an excavated room/);
  assert.match(byId('persephone-garden').descriptionEn, /poplars and willows/);
  assert.match(byId('persephone-garden').statusNoteEn, /not be conflated/);
});

test('BK-02 river traditions retain distinct courses and precise source references', () => {
  const byId = id => knowledge.regions.find(entry => entry.id === id);
  const expected = {
    styx: ['geo-theogony:775–806','geo-odyssey10:10.513–514','geo-aeneid6:6.438–439'],
    cocytus: ['geo-odyssey10:10.513–515','geo-phaedo:113b–114b'],
    phlegethon: ['geo-odyssey10:10.513–515','geo-phaedo:112e–113c; 114a–b'],
    acherousia: ['geo-phaedo:113a; 113d–114b'],
  };
  for (const [id, refs] of Object.entries(expected)) {
    assert.deepEqual(byId(id).sources.map(ref => ref.id + ':' + ref.passage), refs);
  }
  assert.match(byId('styx').designNoteEn, /Roman Aeneid 6\.439/);
  assert.match(byId('cocytus').designNoteEn, /Homeric and Platonic connections separately/);
  assert.match(byId('phlegethon').statusNoteEn, /not necessarily a river of lava/);
  assert.match(byId('acherousia').designNoteEn, /not a new religious doctrine/);
});
