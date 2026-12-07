import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  WORLD_PLACES, FIRST_JOURNEY, PHASES, REGION_GROUPS, REGION_PHASES,
  mapPlaceForRegion, regionPhase, isDetailedRegion,
} from '../src/world-plan.js';
import { createProgress, openDestination } from '../src/journey-state.js';
import { REGIONS } from '../src/world-layout.js';

const knowledge = JSON.parse(await readFile(new URL('../src/mythology/knowledge.json', import.meta.url), 'utf8'));
const atlas = JSON.parse(await readFile(new URL('../src/atlas.json', import.meta.url), 'utf8'));
const sourceById = new Map(knowledge.sources.map(source => [source.id, source]));
const regionById = new Map(knowledge.regions.map(region => [region.id, region]));
const characterById = new Map(knowledge.characters.map(character => [character.id, character]));
const phaseById = new Map(PHASES.map(phase => [phase.id, phase]));
const firstChapter = ['threshold', 'acheron', 'cerberus-gate', 'judgement'];
const originalPlaces = [...firstChapter, 'asphodel', 'palace', 'tartarus', 'elysium', 'night-house'];
const phaseTwoRegions = ['asphodel', 'palace', 'persephone-garden', 'styx', 'cocytus', 'unburied-shore'];
const phaseThreeRegions = ['tartarus','titan-prison','phlegethon','punishments','sisyphus-slope','tantalus-pool','elysium','isles-blessed'];
const phaseFourRegions = ['night-house','dream-gates','mnemosyne','lethe','acherousia','taenarum','oceanus','avernus','mourning-fields'];
const phaseFiveRegions = ['hades-treasury','palace-halls','charon-dock','orpheus-ascent','forgetfulness-seats','danaid-court','tityos-rock','tiresias-precinct','erinyes-sanctuary','ascalaphus-orchard','menoetes-pasture','horn-ivory-gates','warriors-meadow','psyche-descent','waystation'];
const detailedPlaces = [...firstChapter, ...phaseTwoRegions,...phaseThreeRegions,...phaseFourRegions,...phaseFiveRegions];
const detailedRegions = [...detailedPlaces];

// Migration contract checked against the previous site's atlas before the move.
// Keep identity and outbound URLs stable; editorial copy may evolve independently.
const existingDestinations = {
  'second-brain-os': 'https://github.com/iAlirezaaa/second-brain-os',
  'veyra-browser': 'https://github.com/iAlirezaaa/veyra-browser',
  cerberus: 'https://github.com/iAlirezaaa/Cerberus',
  'agent-skills': 'https://github.com/iAlirezaaa/agent-skills',
  'mcp-for-blender-setup': 'https://github.com/iAlirezaaa/mcp-for-blender-setup',
  blockout: 'https://github.com/iAlirezaaa/blockout',
  cozyclay: 'https://github.com/iAlirezaaa/CozyClay',
  nodus: 'https://github.com/iAlirezaaa/nodus',
  'typing-machine': 'https://github.com/iAlirezaaa/typing-machine',
  nyx: 'https://github.com/iAlirezaaa/nyx',
  repositories: 'https://github.com/iAlirezaaa?tab=repositories',
  blog: 'https://ialirezaaa.github.io/fa/blog/',
  'animation-notes': 'https://ialirezaaa.github.io/fa/blog/notes/animation/',
  'cinema-notes': 'https://ialirezaaa.github.io/fa/blog/notes/cinema/',
  systems: 'https://ialirezaaa.github.io/systems/',
  'the-writer-live': 'https://github.com/iAlirezaaa/the-writer-live',
  'brand-library': 'https://ialirezaaa.github.io/hades/library/',
  airis: 'https://t.me/AirisFeed',
  'ai-fundamentals': 'https://ialirezaaa.github.io/fa/blog/categories/fundamentals/',
  'ai-research': 'https://ialirezaaa.github.io/fa/blog/categories/papers/',
  work: 'https://ialirezaaa.github.io/work/',
  instagram: 'https://www.instagram.com/hades.3rd/',
  'director-assistant': 'https://github.com/iAlirezaaa/Director_Assisstant',
  'skyvision-brand-system': 'https://github.com/iAlirezaaa/skyvision-brand-system',
  'rolling-ball': 'https://github.com/iAlirezaaa/Rolling-Ball',
  boardloom: 'https://github.com/iAlirezaaa/boardloom',
  'tehran-digital-twin': 'https://github.com/iAlirezaaa/tehran-digital-twin',
  'personal-site': 'https://ialirezaaa.github.io/',
  linkedin: 'https://ae.linkedin.com/in/ialirezaaa',
  telegram: 'https://t.me/Ialirezaaa',
  'github-profile': 'https://github.com/iAlirezaaa',
  'site-source': 'https://github.com/iAlirezaaa/iAlirezaaa.github.io',
  'profile-source': 'https://github.com/iAlirezaaa/iAlirezaaa',
  contact: 'https://ialirezaaa.github.io/contact/',
  'hades-brand': 'https://ialirezaaa.github.io/hades/',
};

function text(value, label) {
  assert.equal(typeof value, 'string', `${label} must be text`);
  assert.ok(value.trim(), `${label} must not be empty`);
  assert.doesNotMatch(value, /\\u[0-9a-f]{4}/i, `${label} contains a displayed Unicode escape instead of readable text`);
}

function bilingual(value, label) {
  assert.ok(value && typeof value === 'object', `${label} must have both language labels`);
  text(value.fa, `${label}.fa`);
  text(value.en, `${label}.en`);
}

function unique(values, label) {
  assert.equal(new Set(values).size, values.length, `${label} must not contain duplicate IDs`);
}

function stringList(value, label, { allowEmpty = false } = {}) {
  assert.ok(Array.isArray(value), `${label} must be an array`);
  assert.ok(allowEmpty || value.length > 0, `${label} must not be empty`);
  value.forEach((item, index) => text(item, `${label}[${index}]`));
  unique(value, label);
}

function references(entry, label) {
  assert.ok(Array.isArray(entry.sources) && entry.sources.length > 0, `${label} needs primary-source references`);
  unique(entry.sources.map(ref => ref.id), `${label}.sources`);
  for (const ref of entry.sources) {
    assert.ok(sourceById.has(ref.id), `${label} references missing source ${ref.id}`);
    text(ref.passage, `${label}.sources.${ref.id}.passage`);
  }
}

function https(value, label) {
  text(value, label);
  const url = new URL(value);
  assert.equal(url.protocol, 'https:', `${label} must use HTTPS`);
  assert.ok(url.hostname, `${label} must have a hostname`);
  assert.equal(url.username, '', `${label} must not contain credentials`);
  assert.equal(url.password, '', `${label} must not contain credentials`);
}

test('the research bundle has the complete release scope and stable, unique IDs', () => {
  assert.equal(knowledge.schemaVersion, 1);
  assert.match(knowledge.researchedAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Number.isFinite(Date.parse(knowledge.researchedAt)));
  bilingual(knowledge.scope, 'scope');
  for (const [name, count] of Object.entries({ sources: 56, regions: 42, characters: 42, stories: 10 })) {
    assert.ok(Array.isArray(knowledge[name]), `${name} must be a collection`);
    assert.equal(knowledge[name].length, count, `${name} release coverage changed`);
    unique(knowledge[name].map(entry => entry.id), name);
    for (const entry of knowledge[name]) {
      assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${name}.${entry.id} needs a stable public token`);
    }
  }
  // IDs are scoped by collection: Styx can be both a region and a deity.
});


// LIVE-01 adds a single new group without replacing any of the 41 retained IDs.
test('Oneiroi extend the existing character coverage and link to their sourced habitat', () => {
  const retained = ["hades","persephone","demeter","hermes","charon","cerberus","hecate","thanatos","hypnos","nyx","minos","rhadamanthys","aeacus","erinyes","styx","iris","hecatoncheires","titans","shades","tiresias","elpenor","odysseus","orpheus","eurydice","heracles","theseus-pirithous","alcestis","psyche","cupid","sisyphus","tantalus","tityus","ixion","danaids","ascalaphus","menoetes","eurynomus","aeneas","cumaean-sibyl","dido","warrior-shades"];
  assert.deepEqual([...characterById.keys()].sort(), [...retained, 'oneiroi'].sort());
  const dreams = characterById.get('oneiroi');
  bilingual(dreams.title, 'oneiroi.title');
  text(dreams.descriptionFa, 'oneiroi.descriptionFa');
  text(dreams.descriptionEn, 'oneiroi.descriptionEn');
  assert.deepEqual(dreams.regionIds, ['dream-gates']);
  assert.ok(regionById.get('dream-gates').inhabitants.some(name => name.includes('ارواح رؤیا')));
  assert.deepEqual(dreams.sources.map(ref => ref.id).sort(), ['geo-odyssey24', 'hesiod-theogony']);
  references(dreams, 'oneiroi');
});

test('every source has an inspectable HTTPS URL, provenance and a passage locator', () => {
  assert.equal(new Set(knowledge.sources.map(source => source.url)).size, 52, 'passage records and distinct source pages remain separate counts');
  for (const source of knowledge.sources) {
    for (const field of ['title', 'author', 'work', 'passage', 'tradition']) text(source[field], `source.${source.id}.${field}`);
    https(source.url, `source.${source.id}.url`);
  }
});

test('regions retain sourced accounts, variant notes and separate project interpretations', () => {
  for (const region of knowledge.regions) {
    const label = `region.${region.id}`;
    bilingual(region.title, `${label}.title`);
    bilingual(region.summary, `${label}.summary`);
    for (const field of ['descriptionFa', 'tradition', 'statusNote', 'visualIdentityFa', 'designNoteFa', 'kind']) text(region[field], `${label}.${field}`);
    assert.notEqual(region.descriptionFa, region.designNoteFa, `${label} must not replace its account with the design proposal`);
    stringList(region.inhabitants, `${label}.inhabitants`);
    stringList(region.aliases, `${label}.aliases`, { allowEmpty: true });
    stringList(region.connections, `${label}.connections`);
    for (const id of region.connections) assert.ok(regionById.has(id), `${label} connects to missing region ${id}`);
    references(region, label);
  }
});

test('characters keep descriptive locations separate from valid, qualified atlas links', () => {
  for (const character of knowledge.characters) {
    const label = `character.${character.id}`;
    bilingual(character.title, `${label}.title`);
    for (const field of ['roleFa', 'descriptionFa', 'appearanceFa', 'tradition', 'designNoteFa', 'regionLinkNoteFa']) text(character[field], `${label}.${field}`);
    assert.notEqual(character.descriptionFa, character.designNoteFa, `${label} needs separate account and interpretation`);
    stringList(character.locations, `${label}.locations`);
    stringList(character.regionIds, `${label}.regionIds`);
    for (const id of character.regionIds) assert.ok(regionById.has(id), `${label} links to missing region ${id}`);
    references(character, label);
  }
});

test('stories reference known characters and keep their accounts separate from gameplay suggestions', () => {
  for (const story of knowledge.stories) {
    const label = `story.${story.id}`;
    bilingual(story.title, `${label}.title`);
    text(story.summaryFa, `${label}.summaryFa`);
    text(story.designNoteFa, `${label}.designNoteFa`);
    text(story.summaryEn, `${label}.summaryEn`);
    text(story.designNoteEn, `${label}.designNoteEn`);
    assert.notEqual(story.summaryEn, story.designNoteEn, `${label} needs a distinct English project interpretation`);
    assert.notEqual(story.summaryFa, story.designNoteFa, `${label} needs a distinct project interpretation`);
    stringList(story.characters, `${label}.characters`);
    for (const id of story.characters) assert.ok(characterById.has(id), `${label} references missing character ${id}`);
    references(story, label);
  }
});

test('all 42 regions have an explicit build phase and a resolvable camera location', () => {
  assert.deepEqual(Object.keys(REGION_PHASES).sort(), [...regionById.keys()].sort(), 'phase assignments must cover exactly the research regions');
  unique(PHASES.map(phase => phase.id), 'phases');
  assert.deepEqual(PHASES.map(phase => phase.id).sort(), [1, 2, 3, 4, 5]);
  unique(WORLD_PLACES.map(place => place.id), 'world places');
  assert.equal(WORLD_PLACES.length, 42);
  assert.deepEqual(Object.keys(REGIONS).sort(), WORLD_PLACES.map(place => place.id).sort(), 'every independent destination needs its own camera anchor');
  for (const phase of PHASES) {
    bilingual(phase.title, `phase.${phase.id}.title`);
    text(phase.descriptionFa, `phase.${phase.id}.descriptionFa`);
    assert.equal(phase.status, 'ready');
  }
  for (const place of WORLD_PLACES) {
    assert.ok(regionById.has(place.id), `map landmark ${place.id} lacks a research entry`);
    bilingual(place.title, `place.${place.id}.title`);
    text(place.icon, `place.${place.id}.icon`);
    assert.equal(place.phase, regionPhase(place.id), `${place.id} has contradictory map and research phases`);
    for (const field of ['x','y','z','height','radius','span','scale']) {
      assert.ok(Number.isFinite(REGIONS[place.id][field]), `${place.id} has an invalid camera ${field}`);
    }
  }
  for (const [id, proxyId] of Object.entries(REGION_GROUPS)) {
    assert.ok(regionById.has(id), `camera proxy key ${id} has no region`);
    assert.ok(WORLD_PLACES.some(place => place.id === proxyId), `camera proxy ${id} points to missing landmark ${proxyId}`);
  }
  const distribution = {};
  for (const region of knowledge.regions) {
    const phase = regionPhase(region.id);
    assert.ok(phaseById.has(phase), `${region.id} must reference an existing phase`);
    assert.equal(phase, REGION_PHASES[region.id]);
    distribution[phase] = (distribution[phase] || 0) + 1;
    const place = mapPlaceForRegion(region.id);
    assert.ok(place && WORLD_PLACES.some(candidate => candidate.id === place.id), `${region.id} has no usable camera destination`);
    assert.equal(place.id, WORLD_PLACES.some(candidate => candidate.id === region.id) ? region.id : REGION_GROUPS[region.id]);
  }
  assert.deepEqual(distribution, { 1: 4, 2: 6, 3: 8, 4: 9, 5: 15 });
  assert.equal(mapPlaceForRegion('missing-region'), null);
  assert.equal(regionPhase('missing-region'), null);
  assert.equal(isDetailedRegion('missing-region'), false);
});

test('all forty-two completed environments have independent detailed settings', () => {
  assert.deepEqual(WORLD_PLACES.filter(place => place.status === 'ready').map(place => place.id).sort(), [...detailedPlaces].sort());
  assert.deepEqual(knowledge.regions.filter(region => isDetailedRegion(region.id)).map(region => region.id).sort(), [...detailedRegions].sort());
  for (const place of WORLD_PLACES) {
    assert.equal(place.status, detailedPlaces.includes(place.id) ? 'ready' : 'planned', `${place.id} has an incorrect completion claim`);
  }
  assert.equal(mapPlaceForRegion('charon-dock').id, 'charon-dock', 'The expanded harbour has an independent anchor while the original ferry remains at Acheron');
  assert.equal(regionPhase('charon-dock'), 5);
  for (const region of knowledge.regions) {
    assert.equal(isDetailedRegion(region.id), detailedRegions.includes(region.id), `${region.id} conflates available research with a completed environment`);
  }
});

test('all five phases retain their own scope while every researched place has a detailed setting', () => {
  assert.deepEqual(knowledge.regions.filter(region => regionPhase(region.id) === 2).map(region => region.id).sort(), [...phaseTwoRegions].sort());
  assert.deepEqual(WORLD_PLACES.filter(place => place.phase === 2 && place.status === 'ready').map(place => place.id).sort(), [...phaseTwoRegions].sort());
  assert.deepEqual(WORLD_PLACES.filter(place=>place.phase===3&&place.status==='ready').map(place=>place.id).sort(),[...phaseThreeRegions].sort());
  assert.deepEqual(knowledge.regions.filter(region => regionPhase(region.id) === 4).map(region => region.id).sort(), [...phaseFourRegions].sort());
  assert.deepEqual(WORLD_PLACES.filter(place=>place.phase===4&&place.status==='ready').map(place=>place.id).sort(),[...phaseFourRegions].sort());
  assert.deepEqual(PHASES.filter(phase => phase.status === 'ready').map(phase => phase.id), [1,2,3,4,5]);
  assert.deepEqual(PHASES.filter(phase => phase.status === 'partial').map(phase => phase.id), []);
  assert.deepEqual(PHASES.filter(phase => phase.status === 'planned').map(phase => phase.id), []);
  for (const region of knowledge.regions.filter(region => regionPhase(region.id) === 4)) {
    assert.equal(isDetailedRegion(region.id), true, `${region.id} now needs its own completed setting`);
  }
});

test('the original shortcut order and phase-two/three anchors survive the eight new outer destinations', () => {
  assert.deepEqual(WORLD_PLACES.slice(0,9).map(place => place.id), originalPlaces);
  const localParents = {'persephone-garden':'palace',styx:'palace',cocytus:'asphodel','unburied-shore':'acheron','titan-prison':'tartarus',phlegethon:'tartarus',punishments:'tartarus','sisyphus-slope':'punishments','tantalus-pool':'punishments','isles-blessed':'elysium'};
  assert.deepEqual(WORLD_PLACES.slice(9,19).map(place => place.id), Object.keys(localParents));
  assert.deepEqual(WORLD_PLACES.slice(19,27).map(place => place.id), phaseFourRegions.filter(id => id !== 'night-house'));
  for (const [id,parent] of Object.entries(localParents)) {
    const place = mapPlaceForRegion(id);
    assert.equal(place.id,id, `${id} must focus its own scene`);
    assert.equal(place.local,id!=='isles-blessed');
    assert.equal(place.parent,parent);
    assert.equal(place.status,'ready');
    assert.equal(REGION_GROUPS[id],undefined, `${id} must no longer use its former camera proxy`);
    assert.notDeepEqual(REGIONS[id],REGIONS[parent]);
  }
});

test('the nine phase-four places retain independent settings and Charon no longer needs a proxy', () => {
  assert.deepEqual(REGION_GROUPS, {});
  const oldProxies = {acherousia:'acheron',oceanus:'threshold',taenarum:'threshold',avernus:'threshold',lethe:'elysium',mnemosyne:'elysium','mourning-fields':'asphodel'};
  for (const id of phaseFourRegions) {
    assert.equal(mapPlaceForRegion(id).id, id, `${id} must no longer redirect to another tradition's setting`);
    assert.equal(regionPhase(id), 4, `${id} must keep its explicit phase`);
    assert.equal(isDetailedRegion(id), true);
    assert.equal(REGION_GROUPS[id], undefined);
    if (oldProxies[id]) assert.notDeepEqual(REGIONS[id], REGIONS[oldProxies[id]], `${id} must have an independent camera, not a relabelled proxy`);
  }
});

test('the first journey uses only the four detailed main environments in their intended order', () => {
  assert.deepEqual(FIRST_JOURNEY, firstChapter);
  unique(FIRST_JOURNEY, 'first journey');
  for (const id of FIRST_JOURNEY) {
    assert.ok(regionById.has(id));
    assert.equal(isDetailedRegion(id), true);
    assert.equal(regionPhase(id), 1);
    assert.equal(mapPlaceForRegion(id).id, id, 'the first journey must not silently substitute a planned subregion');
  }
});

test('all 35 existing destination identities and URLs survive the separate-repository migration', () => {
  unique(atlas.destinations.map(destination => destination.id), 'destinations');
  assert.deepEqual(Object.fromEntries(atlas.destinations.map(destination => [destination.id, destination.url])), existingDestinations);
  for (const destination of atlas.destinations) https(destination.url, `destination.${destination.id}.url`);
});

test('each real destination opens from a fresh visit without coins, discoveries or a completed journey', () => {
  for (const destination of atlas.destinations) {
    // Start again for every link: an earlier successful open must not unlock the next.
    const state = createProgress(null, atlas);
    assert.deepEqual(state.opened, []);
    assert.deepEqual(state.discovered, []);
    assert.equal(state.activeJourney, null);
    const result = openDestination(state, destination.id, atlas);
    assert.equal(result.ok, true, `${destination.id} is gated behind world or journey progress`);
    assert.equal(result.firstOpen, true, `${destination.id} must be a normal first-choice event`);
    assert.deepEqual(state.opened, [destination.id]);
    assert.equal(state.activeJourney, null, 'choosing a link must not require or enroll the visitor in a quest');
  }
});
