import test from 'node:test';
import assert from 'node:assert/strict';
import knowledge from '../src/mythology/knowledge.json' with { type: 'json' };
import { WORLD_PLACES } from '../src/world-plan.js';
import { ATLAS_CATEGORIES, categoryForAtlasPlace, normalizeAtlasQuery, searchAtlasPlaces } from '../src/atlas-search.js';

const ids = places => places.map(place => place.id);

test('atlas groups cover every destination exactly once without changing the original order', () => {
  assert.deepEqual(ATLAS_CATEGORIES.map(category => category.id), ['all', 'thresholds', 'waters', 'royal', 'meadows', 'depths']);
  const grouped = ATLAS_CATEGORIES.filter(category => category.id !== 'all').flatMap(category => {
    assert.ok(category.title.fa && category.title.en);
    const matches = searchAtlasPlaces(WORLD_PLACES, '', { category: category.id });
    assert.ok(matches.length);
    for (const place of matches) assert.equal(categoryForAtlasPlace(place.id), category.id);
    return matches;
  });
  assert.equal(grouped.length, 42);
  assert.equal(new Set(ids(grouped)).size, 42);
  assert.deepEqual(ids(grouped).sort(), ids(WORLD_PLACES).sort());
  assert.deepEqual(searchAtlasPlaces(WORLD_PLACES, ''), WORLD_PLACES);
  assert.deepEqual(searchAtlasPlaces(WORLD_PLACES, '  '), WORLD_PLACES);
  assert.equal(categoryForAtlasPlace('missing'), null);
  assert.deepEqual(searchAtlasPlaces(WORLD_PLACES, '', { category: 'missing' }), []);
});

test('atlas lookup accepts common Persian, Arabic, half-space and apostrophe input', () => {
  for (const [query, expected] of [
    ['Persephone\'s', 'persephone-garden'], ['Persephone’s', 'persephone-garden'], ['Persephones grove', 'persephone-garden'],
    ['ارینیها', 'erinyes-sanctuary'], ['ارینی ها', 'erinyes-sanctuary'], ['اريني‌ها', 'erinyes-sanctuary'],
    ['صندلیهای فراموشی', 'forgetfulness-seats'], ['دروازه رویا', 'dream-gates'], ['دروازهٔ رؤیا', 'dream-gates'],
    ['تيرسياس', 'tiresias-precinct'], ['كـاخِ هادس', 'palace'], ['charon-dock', 'charon-dock'],
  ]) assert.equal(searchAtlasPlaces(WORLD_PLACES, query)[0]?.id, expected, query);
  assert.equal(normalizeAtlasQuery('  كـاخِ هادس  '), 'کاخ هادس');
  assert.equal(normalizeAtlasQuery('Menoitēs'), normalizeAtlasQuery('Menoites'));
  assert.equal(normalizeAtlasQuery('رؤیا'), normalizeAtlasQuery('رویا'));
  assert.deepEqual(searchAtlasPlaces(WORLD_PLACES, 'no such place'), []);
});

test('atlas lookup reuses the sourcebook names and aliases for the same stable place ids', () => {
  for (const region of knowledge.regions) {
    for (const query of [region.title.fa, region.title.en, ...region.aliases]) {
      assert.ok(searchAtlasPlaces(WORLD_PLACES, query).some(place => place.id === region.id), `${region.id}: ${query}`);
    }
  }
  for (const [query, expected] of [['Tityus', 'tityos-rock'], ['Teiresias', 'tiresias-precinct'], ['Kerberos', 'cerberus-gate'], ['Furies', 'erinyes-sanctuary'], ['Tainaron', 'taenarum'], ['White Rock', 'dream-gates'], ['سایکی', 'psyche-descent']]) {
    assert.equal(searchAtlasPlaces(WORLD_PLACES, query)[0]?.id, expected, query);
  }
});

test('exact atlas names lead partial matches and equal matches retain input order', () => {
  const places = [
    { id: 'long', title: { en: 'Memory and the Spring' } },
    { id: 'exact', title: { en: 'Memory' } },
    { id: 'prefix', title: { en: 'Memory Pool' } },
    { id: 'alias', title: { en: 'Other' }, aliases: ['Memory'] },
    { id: 'later', title: { en: 'The memory passage' } },
  ];
  const before = structuredClone(places);
  assert.deepEqual(ids(searchAtlasPlaces(places, 'memory')), ['exact', 'alias', 'long', 'prefix', 'later']);
  assert.deepEqual(places, before);
  assert.deepEqual(ids(searchAtlasPlaces(WORLD_PLACES, 'کاخ', { category: 'royal' })), ['palace', 'palace-halls']);
  assert.deepEqual(searchAtlasPlaces(WORLD_PLACES, 'کاخ', { category: 'waters' }), []);
});
