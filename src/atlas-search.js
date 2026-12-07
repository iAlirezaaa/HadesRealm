import knowledge from './mythology/knowledge.json' with { type: 'json' };

// Practical navigation groups for this authored atlas, not an ancient
// taxonomy, moral classification, or statement of physical containment.
export const ATLAS_CATEGORIES = Object.freeze([
  ['all', 'همهٔ مکان‌ها', 'All places'],
  ['thresholds', 'آستانه‌ها و راه‌ها', 'Thresholds & paths'],
  ['waters', 'آب‌ها و کرانه‌ها', 'Waters & shores'],
  ['royal', 'کاخ و جایگاه‌ها', 'Palace & sanctuaries'],
  ['meadows', 'دشت‌ها و جزایر', 'Meadows & islands'],
  ['depths', 'ژرفا و روایت‌ها', 'Depths & stories'],
].map(([id, fa, en]) => Object.freeze({ id, title: Object.freeze({ fa, en }) })));

const categoryPlaces = {
  thresholds: ['threshold', 'cerberus-gate', 'judgement', 'night-house', 'dream-gates', 'taenarum', 'avernus', 'orpheus-ascent', 'horn-ivory-gates', 'psyche-descent', 'waystation'],
  waters: ['acheron', 'styx', 'cocytus', 'unburied-shore', 'phlegethon', 'acherousia', 'lethe', 'mnemosyne', 'oceanus', 'charon-dock'],
  royal: ['palace', 'persephone-garden', 'hades-treasury', 'palace-halls', 'erinyes-sanctuary', 'ascalaphus-orchard'],
  meadows: ['asphodel', 'elysium', 'isles-blessed', 'mourning-fields', 'menoetes-pasture', 'warriors-meadow'],
  depths: ['tartarus', 'titan-prison', 'punishments', 'sisyphus-slope', 'tantalus-pool', 'forgetfulness-seats', 'danaid-court', 'tityos-rock', 'tiresias-precinct'],
};
const categoryById = new Map(Object.entries(categoryPlaces).flatMap(([category, ids]) => ids.map(id => [id, category])));
const regionById = new Map(knowledge.regions.map(region => [region.id, region]));

export const categoryForAtlasPlace = place => categoryById.get(typeof place === 'string' ? place : place?.id) ?? null;

// Lookup tolerates common input differences while leaving displayed names
// untouched: Arabic letters/marks, Latin accents, apostrophes and half-spaces.
export const normalizeAtlasQuery = value => String(value ?? '').normalize('NFKD')
  .replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/\p{M}/gu, '')
  .replace(/\u0640/g, '').replace(/[’‘ʼ`´']/g, '')
  .replace(/[\u200c\u200d]/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .toLowerCase().replace(/\s+/g, ' ').trim();

const compact = value => value.replace(/\s/g, '');

export function searchAtlasPlaces(places, query, { category = 'all' } = {}) {
  const normal = normalizeAtlasQuery(query), tokens = normal.split(' ').filter(Boolean);
  const compactQuery = compact(normal), matches = [];
  for (const [index, place] of places.entries()) {
    if (category !== 'all' && categoryForAtlasPlace(place) !== category) continue;
    if (!tokens.length) { matches.push({ place, rank: 0, index }); continue; }
    const region = regionById.get(place.id);
    const fields = [...new Set([
      place.title?.fa, place.title?.en, place.id, ...(place.aliases ?? []),
      region?.title.fa, region?.title.en, ...(region?.aliases ?? []),
    ].filter(Boolean).map(normalizeAtlasQuery))];
    const joined = fields.join(' '), compactFields = fields.map(compact);
    if (!tokens.every(token => joined.includes(token) || compactFields.some(field => field.includes(token)))) continue;
    // Exact names and aliases lead; equal-quality matches retain the canonical
    // place order, including the original nine keyboard destinations.
    const rank = fields.includes(normal) ? 0 : compactFields.includes(compactQuery) ? 1 :
      fields.some(field => field.startsWith(normal)) ? 2 :
      fields.some(field => tokens.every(token => field.split(' ').includes(token))) ? 3 : 4;
    matches.push({ place, rank, index });
  }
  return matches.sort((a, b) => a.rank - b.rank || a.index - b.index).map(match => match.place);
}
