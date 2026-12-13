import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const knowledge = JSON.parse(await read('../src/mythology/knowledge.json'));
const ids = ['threshold','taenarum','oceanus','dream-gates','acheron','charon-dock','unburied-shore','cerberus-gate','asphodel','judgement','palace','persephone-garden','styx','cocytus','phlegethon','acherousia','lethe','mnemosyne','elysium','isles-blessed','waystation','tartarus','titan-prison','punishments','sisyphus-slope','tantalus-pool','night-house','avernus','mourning-fields','hades-treasury','palace-halls','orpheus-ascent','forgetfulness-seats','danaid-court','tityos-rock','tiresias-precinct','erinyes-sanctuary','ascalaphus-orchard','menoetes-pasture','horn-ivory-gates','warriors-meadow','psyche-descent'];
test('BK-02 all forty-two translated regions have complete English fields and preserved references', () => {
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

test('BK-02 final regional batch preserves sources and completes English tradition metadata', () => {
  const byId = id => knowledge.regions.find(entry => entry.id === id);
  assert.equal(knowledge.regions.length, 42);
  assert.equal(new Set(ids).size, 42);
  assert.deepEqual([...ids].sort(), knowledge.regions.map(entry => entry.id).sort());
  const expected = {
  "orpheus-ascent": [
    "apollodorus-1:1.3.2",
    "geo-ovid10:10.49–63؛ بازگشت و نگاهِ اورفئوس"
  ],
  "forgetfulness-seats": [
    "apollodorus-epitome:E.1.23–24",
    "apollodorus-2:2.5.12"
  ],
  "danaid-court": [
    "ovid-met4:4.462–463",
    "apollodorus-2:2.1.4–5",
    "pausanias-10:10.31.9"
  ],
  "tityos-rock": [
    "homer-od11:11.576–581"
  ],
  "tiresias-precinct": [
    "homer-od10:10.487–540",
    "homer-od11:11.90–151"
  ],
  "erinyes-sanctuary": [
    "aeschylus-eumenides:46–56؛ 321–396؛ 1021–1047",
    "apollodorus-1:1.1.4",
    "ovid-met4:4.447–454؛ مارهای مو در بازخوانی رومی"
  ],
  "ascalaphus-orchard": [
    "apollodorus-1:1.5.3",
    "apollodorus-2:2.5.12",
    "ovid-met5:5.533–550"
  ],
  "menoetes-pasture": [
    "apollodorus-2:2.5.12"
  ],
  "horn-ivory-gates": [
    "geo-odyssey19:19.560–569",
    "geo-odyssey24:24.1–18؛ برای مقایسهٔ دروازه‌های خورشید"
  ],
  "warriors-meadow": [
    "geo-aeneid-warriors:6.477–493"
  ],
  "psyche-descent": [
    "apuleius-ass6:6.18–21"
  ]
};
  for (const [id, refs] of Object.entries(expected)) {
    assert.deepEqual(byId(id).sources.map(ref => ref.id + ':' + ref.passage), refs);
  }
  for (const region of knowledge.regions) {
    const tradition = region.traditionEn || region.tradition;
    assert.ok(typeof tradition === 'string' && tradition.trim());
    assert.doesNotMatch(tradition, /[\u0600-\u06ff]/u);
  }
  assert.match(byId('orpheus-ascent').designNoteEn, /not two independent/);
  assert.match(byId('forgetfulness-seats').designNoteEn, /no travel marker/);
  assert.match(byId('danaid-court').descriptionEn, /need not be the same group/);
  assert.match(byId('tityos-rock').descriptionEn, /not an imprisoned Titan/);
  assert.match(byId('tiresias-precinct').descriptionEn, /rather than claiming/);
  assert.match(byId('erinyes-sanctuary').descriptionEn, /does not reconstruct/);
  assert.match(byId('ascalaphus-orchard').descriptionEn, /Demeter transforms.*Persephone/);
  assert.match(byId('menoetes-pasture').descriptionEn, /not the Titan/);
  assert.match(byId('horn-ivory-gates').descriptionEn, /distinct from Hermes/);
  assert.match(byId('warriors-meadow').designNoteEn, /Roman label/);
  assert.match(byId('psyche-descent').designNoteEn, /does not collect money/);
});
test('The English regional book explicitly includes its tradition label', async () => {
  const builder = await read('../scripts/build-codex.mjs');
  assert.match(builder, /field\('Tradition', category === 'regions' \? \(item\.traditionEn \|\| item\.tradition\) : item\.traditionEn\)/);
});

test('BK-02 character batch has complete English fields, intact references and mapped locations', () => {
  const sourceIds = new Set(knowledge.sources.map(entry => entry.id));
  const regionIds = new Set(knowledge.regions.map(entry => entry.id));
  for (const id of ['hades','persephone','demeter','hermes','charon','cerberus','hecate','cupid']) {
    const entry = knowledge.characters.find(item => item.id === id);
    assert.ok(entry, id);
    for (const key of ['roleEn','descriptionEn','appearanceEn','traditionEn','designNoteEn','regionLinkNoteEn']) {
      assert.equal(typeof entry[key], 'string', id + '.' + key);
      assert.ok(entry[key].trim().length > 10, id + '.' + key);
      assert.doesNotMatch(entry[key], /[\u0600-\u06ff]/u);
    }
    assert.equal(entry.locationsEn.length, entry.locations.length);
    assert.ok(entry.locationsEn.every(value => typeof value === 'string' && value.trim() && !/[\u0600-\u06ff]/u.test(value)));
    assert.ok(entry.sources.length && entry.sources.every(ref => sourceIds.has(ref.id) && ref.passage));
    assert.ok(entry.regionIds.length && entry.regionIds.every(id => regionIds.has(id)));
  }
  const byId = id => knowledge.characters.find(item => item.id === id);
  assert.match(byId('hades').descriptionEn, /Ploutos.*distinct figure/);
  assert.match(byId('persephone').descriptionEn, /one third.*Ovid divides the year into halves/);
  assert.match(byId('cerberus').descriptionEn, /fifty heads.*three heads/);
  assert.match(byId('charon').descriptionEn, /single fare or rite/);
});
test('English character book includes role and related-place interpretation', async () => {
  const builder = await read('../scripts/build-codex.mjs');
  assert.match(builder, /field\('Role', category === 'characters' \? item\.roleEn : null\)/);
  assert.match(builder, /field\('Related place links', category === 'characters' \? item\.regionLinkNoteEn : null\)/);
  const lore = await read('../src/world-lore.js');
  assert.match(lore, /localized\(item,'regionLinkNote'\)/);
});

test('BK-02 Night and judges preserve complete English fields, exact sources and visitor agency', () => {
  const sourceIds = new Set(knowledge.sources.map(s => s.id));
  const regionIds = new Set(knowledge.regions.map(r => r.id));
  const expected = {
  "thanatos": [
    "hesiod-theogony:۷۵۸–۷۶۶",
    "euripides-alcestis:۱–۷۶؛ ۸۴۳–۸۶۰؛ ۱۱۴۰–۱۱۴۸",
    "pausanias-5:۵.۱۸.۱"
  ],
  "hypnos": [
    "hesiod-theogony:۷۴۴–۷۶۶",
    "pausanias-5:۵.۱۸.۱"
  ],
  "nyx": [
    "hesiod-theogony:۷۴۴–۷۶۶",
    "pausanias-5:۵.۱۸.۱"
  ],
  "minos": [
    "homer-od11:۱۱.۵۶۷–۵۷۱",
    "plato-gorgias:۵۲۳e–۵۲۴a"
  ],
  "rhadamanthys": [
    "geo-odyssey4:4.561–569",
    "plato-gorgias:۵۲۳e–۵۲۴b",
    "pindar-olympian2:2.75–80"
  ],
  "aeacus": [
    "plato-gorgias:۵۲۳e–۵۲۴a",
    "apollodorus-3:۳.۱۲.۶"
  ]
};
  const phrases = {
  "thanatos": [
    "distinct from Hades",
    "skeleton-with-scythe"
  ],
  "hypnos": [
    "does not make them identical",
    "directly available"
  ],
  "nyx": [
    "not a precise map",
    "artistic interpretation"
  ],
  "minos": [
    "should not be retrojected",
    "must not receive moral scores"
  ],
  "rhadamanthys": [
    "not a classification of visitors today",
    "must not enter the visitor"
  ],
  "aeacus": [
    "distinct witnesses",
    "must not depend on a key"
  ]
};
  for (const [id, refs] of Object.entries(expected)) {
    const entry = knowledge.characters.find(c => c.id === id);
    assert.ok(entry, id);
    for (const key of ['roleEn','descriptionEn','appearanceEn','traditionEn','designNoteEn','regionLinkNoteEn']) {
      assert.equal(typeof entry[key], 'string', id + '.' + key);
      assert.ok(entry[key].trim().length > 10, id + '.' + key);
      assert.doesNotMatch(entry[key], /[\u0600-\u06ff]/u);
    }
    assert.equal(entry.locationsEn.length, entry.locations.length);
    assert.ok(entry.locationsEn.every(value => typeof value === 'string' && value.trim() && !/[\u0600-\u06ff]/u.test(value)));
    assert.deepEqual(entry.sources.map(ref => ref.id + ':' + ref.passage), refs);
    assert.ok(entry.sources.every(ref => sourceIds.has(ref.id)));
    assert.ok(entry.regionIds.length && entry.regionIds.every(id => regionIds.has(id)));
    for (const phrase of phrases[id]) {
      assert.ok([entry.descriptionEn, entry.appearanceEn, entry.designNoteEn].some(value => value.includes(phrase)), id + ': ' + phrase);
    }
  }
});

test('BK-02 living travellers and witnesses preserve complete English articles and source distinctions', () => {
  const expected = {
  "tiresias": [
    "homer-od10:۱۰.۴۸۷–۴۹۵",
    "homer-od11:۱۱.۹۰–۱۵۱"
  ],
  "elpenor": [
    "homer-od11:۱۱.۵۱–۸۳"
  ],
  "odysseus": [
    "homer-od10:۱۰.۵۰۳–۵۴۰",
    "homer-od11:۱۱.۱–۵۰؛ ۹۰–۲۲۴؛ ۶۲۸–۶۴۰"
  ],
  "orpheus": [
    "apollodorus-1:۱.۳.۲"
  ],
  "eurydice": [
    "apollodorus-1:۱.۳.۲"
  ],
  "heracles": [
    "apollodorus-2:۲.۵.۱۲",
    "homer-od11:۱۱.۶۰۱–۶۲۷"
  ],
  "theseus-pirithous": [
    "apollodorus-epitome:۱.۲۳–۲۴",
    "apollodorus-2:۲.۵.۱۲"
  ],
  "alcestis": [
    "euripides-alcestis:۸۴۳–۸۶۰؛ ۱۱۴۰–۱۱۴۸",
    "apollodorus-1:۱.۹.۱۵"
  ],
  "psyche": [
    "apuleius-ass6:۶.۱۸–۲۱"
  ]
};
  const phrases = {
  "tiresias": [
    "even after death",
    "personal future"
  ],
  "elpenor": [
    "cannot establish a universal rule",
    "world of the living"
  ],
  "odysseus": [
    "not a step-by-step tour",
    "involuntarily cast"
  ],
  "orpheus": [
    "without separate evidence",
    "penalize camera control"
  ],
  "eurydice": [
    "author's invention",
    "her a perspective"
  ],
  "heracles": [
    "without using weapons",
    "phantom of Heracles"
  ],
  "theseus-pirithous": [
    "Pirithous remains",
    "never erase"
  ],
  "alcestis": [
    "at the tomb",
    "Kore sends her back"
  ],
  "psyche": [
    "Roman and literary",
    "not a permanent inhabitant"
  ]
};
  const sourceIds = new Set(knowledge.sources.map(s => s.id));
  const regionIds = new Set(knowledge.regions.map(r => r.id));
  for (const [id, refs] of Object.entries(expected)) {
    const entry = knowledge.characters.find(c => c.id === id);
    assert.ok(entry, id);
    for (const key of ['roleEn','descriptionEn','appearanceEn','traditionEn','designNoteEn','regionLinkNoteEn']) {
      assert.equal(typeof entry[key], 'string', id + '.' + key);
      assert.ok(entry[key].trim().length > 10, id + '.' + key);
      assert.doesNotMatch(entry[key], /[\u0600-\u06ff]/u);
    }
    assert.equal(entry.locationsEn.length, entry.locations.length);
    assert.ok(entry.locationsEn.every(value => typeof value === 'string' && value.trim() && !/[\u0600-\u06ff]/u.test(value)));
    assert.deepEqual(entry.sources.map(ref => ref.id + ':' + ref.passage), refs);
    assert.ok(entry.sources.every(ref => sourceIds.has(ref.id)));
    assert.ok(entry.regionIds.length && entry.regionIds.every(id => regionIds.has(id)));
    for (const phrase of phrases[id]) {
      assert.ok([entry.descriptionEn, entry.appearanceEn, entry.designNoteEn].some(value => value.includes(phrase)), id + ': ' + phrase);
    }
  }
  assert.match(knowledge.characters.find(c => c.id === 'psyche').traditionEn, /^Roman;/);
});

test('BK-02 all 41 characters have complete bilingual accounts and final batch preserves source distinctions', () => {
  assert.equal(knowledge.characters.length, 41);
  assert.equal(new Set(knowledge.characters.map(c => c.id)).size, 41);
  const sourceIds = new Set(knowledge.sources.map(s => s.id));
  const regionIds = new Set(knowledge.regions.map(r => r.id));
  for (const c of knowledge.characters) {
    for (const key of ['roleEn','descriptionEn','appearanceEn','traditionEn','designNoteEn','regionLinkNoteEn']) {
      assert.equal(typeof c[key], 'string', c.id + '.' + key);
      assert.ok(c[key].trim().length > 10, c.id + '.' + key);
      assert.doesNotMatch(c[key], /[\u0600-\u06ff]/u);
    }
    assert.ok(Array.isArray(c.locationsEn), c.id);
    assert.equal(c.locationsEn.length, c.locations.length, c.id);
    assert.ok(c.locationsEn.every(value => typeof value === 'string' && value.trim() && !/[\u0600-\u06ff]/u.test(value)), c.id);
    assert.ok(c.sources.length && c.sources.every(ref => sourceIds.has(ref.id) && ref.passage), c.id);
    assert.ok(c.regionIds.length && c.regionIds.every(id => regionIds.has(id)), c.id);
    for (const key of ['roleFa','descriptionFa','appearanceFa','designNoteFa','regionLinkNoteFa']) {
      assert.ok(typeof c[key] === 'string' && c[key].trim(), c.id + '.' + key);
    }
  }
  const expected = {
  "sisyphus": [
    "homer-od11:۱۱.۵۹۳–۶۰۰"
  ],
  "tantalus": [
    "homer-od11:۱۱.۵۸۲–۵۹۲"
  ],
  "tityus": [
    "homer-od11:۱۱.۵۷۶–۵۸۱"
  ],
  "ixion": [
    "apollodorus-epitome:۱.۲۰",
    "ovid-met4:۴.۴۵۷–۴۶۳"
  ],
  "danaids": [
    "apollodorus-2:۲.۱.۴–۵",
    "ovid-met4:۴.۴۶۲–۴۶۳",
    "pausanias-10:۱۰.۳۱.۹"
  ],
  "ascalaphus": [
    "apollodorus-1:۱.۵.۳",
    "apollodorus-2:۲.۵.۱۲",
    "ovid-met5:۵.۵۳۳–۵۵۰"
  ],
  "menoetes": [
    "apollodorus-2:۲.۵.۱۲"
  ],
  "eurynomus": [
    "pausanias-10:۱۰.۲۸.۷"
  ],
  "aeneas": [
    "geo-aeneid-bough:۶.۱۲۴–۱۵۵؛ به‌ویژه ۱۳۶–۱۴۸",
    "geo-aeneid-avernus:۶.۲۵۵–۲۶۳",
    "geo-aeneid-mourning:۶.۴۵۰–۴۷۶"
  ],
  "cumaean-sibyl": [
    "geo-aeneid-bough:۶.۱۲۴–۱۵۵",
    "geo-aeneid-avernus:۶.۲۵۸–۲۶۳"
  ],
  "dido": [
    "geo-aeneid-mourning:۶.۴۴۰–۴۷۶؛ به‌ویژه ۴۶۹–۴۷۴"
  ],
  "warrior-shades": [
    "geo-aeneid-warriors:6.477–493"
  ]
};
  const phrases = {
  "sisyphus": "editorial choice",
  "tantalus": "does not explain the cause",
  "tityus": "not Prometheus",
  "ixion": "Tartarus is not its explicit location",
  "danaids": "may instead be the uninitiated",
  "ascalaphus": "seven seeds also belong to this version",
  "menoetes": "not the Titan",
  "eurynomus": "not as a universal administrator",
  "aeneas": "Roman literary tradition",
  "cumaean-sibyl": "not the same as Hermes",
  "dido": "does not enact the whole continuation",
  "warrior-shades": "neither a list of all heroes"
};
  for (const [id, refs] of Object.entries(expected)) {
    const c = knowledge.characters.find(item => item.id === id);
    assert.ok(c, id);
    assert.deepEqual(c.sources.map(ref => ref.id + ':' + ref.passage), refs, id);
    assert.ok(c.descriptionEn.includes(phrases[id]), id + ': source distinction');
  }
});
