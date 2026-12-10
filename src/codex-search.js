// Search the visible bilingual research fields, not hidden IDs or URLs.
// A query can combine words across the title, role, tradition and article.
function normalizeCodexText(value) {
  return String(value ?? '').normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase().replace(/\s+/g,' ').trim();
}

function codexText(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(codexText).join(' ');
  if (value && typeof value === 'object') return [value.fa,value.en].map(codexText).join(' ');
  return '';
}

export function matchesCodexEntry(item, query) {
  const terms = normalizeCodexText(query).split(' ').filter(Boolean);
  if (!terms.length) return true;
  const fields = [
    'title','summary','roleFa','roleEn','summaryFa','summaryEn','descriptionFa','descriptionEn',
    'tradition','traditionEn','aliases','appearanceFa','appearanceEn','locations','locationsEn',
    'inhabitants','inhabitantsEn','designNoteFa','designNoteEn','statusNoteFa','statusNoteEn',
    'variantNoteFa','variantNoteEn','visualIdentityFa','visualIdentityEn','regionLinkNoteFa',
    'regionLinkNoteEn','author','work','passage'
  ];
  const haystack = normalizeCodexText(fields.map(key=>codexText(item?.[key])).join(' '));
  return terms.every(term=>haystack.includes(term));
}
