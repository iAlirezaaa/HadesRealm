import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const knowledge = JSON.parse(await read('../src/mythology/knowledge.json'));
const ids = ['threshold','taenarum','oceanus','dream-gates','acheron','charon-dock','unburied-shore','cerberus-gate','asphodel','judgement','palace','persephone-garden','styx','cocytus','phlegethon','acherousia','lethe','mnemosyne','elysium','isles-blessed','waystation','tartarus','titan-prison','punishments','sisyphus-slope','tantalus-pool','night-house','avernus','mourning-fields','hades-treasury','palace-halls'];
test('BK-02 thirty-one translated regions have complete English fields and preserved references', () => {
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

test('BK-02 memory, blessed destinations and authored waystation retain distinct traditions', () => {
  const byId = id => knowledge.regions.find(entry => entry.id === id);
  const expected = {
    lethe: ['geo-republic:621a–b','geo-aeneid6:703–751'],
    mnemosyne: ['geo-petelia:Petelia tablet, opening instructions','geo-getty-tablet:Object inscription','geo-getty-variants:Take the Right Path'],
    elysium: ['geo-odyssey4:4.561–569','geo-aeneid6:637–678'],
    'isles-blessed': ['geo-works-days:167–173; note 5 at 169','pindar-olympian2:2.61–83, especially 68–80','geo-gorgias:523b; 524a'],
    waystation: ['geo-odyssey24:24.1–18؛ فقط مضمونِ راهبری، نه شاهدِ بنای پاسگاه'],
  };
  for (const [id, refs] of Object.entries(expected)) {
    assert.deepEqual(byId(id).sources.map(ref => ref.id + ':' + ref.passage), refs);
  }
  assert.match(byId('lethe').statusNoteEn, /River Ameles/);
  assert.match(byId('lethe').designNoteEn, /must not erase/);
  assert.match(byId('mnemosyne').statusNoteEn, /not a universal instruction/);
  assert.match(byId('elysium').descriptionEn, /not a universal reward/);
  assert.match(byId('isles-blessed').statusNoteEn, /Three harvests do not establish the number of islands/);
  assert.equal(byId('waystation').kind, 'project-landmark');
  assert.match(byId('waystation').traditionEn, /Project design/);
  assert.match(byId('waystation').descriptionEn, /not a building named in an ancient source/);
});

test('BK-02 abyss, Titans and punishments preserve distinct testimony and visitor agency', () => {
  const byId = id => knowledge.regions.find(entry => entry.id === id);
  const expected = {
    tartarus: ['geo-iliad8:8.13–16','geo-theogony:713–744','geo-gorgias:523b; 525a–c'],
    'titan-prison': ['geo-theogony:147–153; 713–735; 807–819'],
    punishments: ['geo-odyssey11:11.576–600','geo-ovid10:10.40–48','geo-pausanias10:10.31.9–12','geo-ixion:E.1.20'],
    'sisyphus-slope': ['geo-odyssey11:11.593–600'],
    'tantalus-pool': ['geo-odyssey11:11.582–592'],
  };
  for (const [id, refs] of Object.entries(expected)) {
    assert.deepEqual(byId(id).sources.map(ref => ref.id + ':' + ref.passage), refs);
  }
  assert.match(byId('tartarus').descriptionEn, /cosmic prison are distinct traditions/);
  assert.match(byId('tartarus').designNoteEn, /not an engineering measurement/);
  assert.match(byId('titan-prison').descriptionEn, /815–819/);
  assert.match(byId('titan-prison').designNoteEn, /does not denote an evil species/);
  assert.match(byId('punishments').designNoteEn, /not automatically the Danaids/);
  assert.match(byId('punishments').descriptionEn, /Roman account/);
  assert.match(byId('sisyphus-slope').designNoteEn, /must never reset/);
  assert.match(byId('tantalus-pool').designNoteEn, /stable and accessible/);
});

test('BK-02 cosmic dwellings, Roman itinerary and authored architecture preserve source boundaries', () => {
  const byId = id => knowledge.regions.find(entry => entry.id === id);
  const expected = {
    'night-house': ['geo-theogony:744–766'],
    avernus: ['geo-aeneid6:237–263; 295–330','geo-aeneid-avernus:۶.۲۳۶–۲۶۳','geo-aeneid-bough:۶.۱۳۶–۱۴۸'],
    'mourning-fields': ['geo-aeneid6:440–476','geo-aeneid-mourning:۶.۴۴۰–۴۷۶'],
    'hades-treasury': ['plato-cratylus:403a–404b','orphic-plouton:18.4–7؛ در ترجمهٔ Taylor بخش XVII'],
    'palace-halls': ['geo-theogony:767–774','geo-hymn-demeter:334–385','getty-underworld-krater:بخش ۱؛ هادس و پرسفونه در کاخ'],
  };
  for (const [id, refs] of Object.entries(expected)) {
    assert.deepEqual(byId(id).sources.map(ref => ref.id + ':' + ref.passage), refs);
  }
  assert.match(byId('night-house').designNoteEn, /Death is not Hades himself/);
  assert.match(byId('avernus').descriptionEn, /Roman literary reception/);
  assert.match(byId('avernus').designNoteEn, /need not pass through Avernus/);
  assert.match(byId('mourning-fields').statusNoteEn, /not an exact or permanent equivalent/);
  assert.match(byId('hades-treasury').statusNoteEn, /authored project elements/);
  assert.match(byId('hades-treasury').designNoteEn, /no inventory, coins or purchases/);
  assert.match(byId('palace-halls').descriptionEn, /not an archaeologically documented floor plan/);
  assert.match(byId('palace-halls').visualIdentityEn, /two equally weighted seats/);
});
