// Persian and English place lookup stays independent of camera/loading state.
export const normalizeAtlasQuery = value => String(value ?? '').normalize('NFKC')
  .replace(/ي|ى/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065f\u0670]/g,'')
  .replace(/[\u200c\u200d-]/g,' ').toLowerCase().replace(/\s+/g,' ').trim();

export function searchAtlasPlaces(places, query) {
  const tokens=normalizeAtlasQuery(query).split(' ').filter(Boolean);
  return places.filter(place=>{
    const haystack=normalizeAtlasQuery([place.title.fa,place.title.en,place.id,...(place.aliases||[])].join(' '));
    return tokens.every(token=>haystack.includes(token));
  });
}
