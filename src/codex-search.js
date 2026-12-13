// Search the visible bilingual research fields, not hidden IDs or URLs.
// A query can combine words across the title, role, tradition and article.
function normalizeCodexText(value) {
  return String(value ?? '').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/\p{Script=Latin}\p{M}*/gu,letter=>letter.normalize('NFD').replace(/\p{M}/gu,'')).replace(/[۰-۹٠-٩]/g,digit=>String(digit.charCodeAt(0)-(digit.charCodeAt(0)<0x6f0?0x660:0x6f0))).replace(/\u200c/g,' ').toLowerCase().replace(/\s+/g,' ').trim();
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
