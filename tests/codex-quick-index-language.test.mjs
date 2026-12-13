import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const knowledge = JSON.parse(await readFile(new URL('../src/mythology/knowledge.json', import.meta.url), 'utf8'));
const builder = await readFile(new URL('../scripts/build-codex.mjs', import.meta.url), 'utf8');

function renderIndex(source, data, category) {
  const begin = source.indexOf('  function catalogSection(');
  const end = source.indexOf('  const phaseHTML', begin);
  assert.ok(begin >= 0 && end > begin);
  const helpers = source.slice(source.indexOf('const esc ='), source.indexOf('const normalize ='));
  const render = new Function('knowledge','Intl',helpers + '\nconst entryHTML=()=>"";\n' + source.slice(begin,end) + '\nreturn catalogSection;')(data,Intl);
  const html = render(category,'فهرست','');
  return html.slice(html.indexOf('<details'),html.indexOf('</details>'));
}

test('quick index provides localized links to the matching reading in all three catalogue sections', () => {
  const types = { regions:'region', characters:'character', stories:'story' };
  for (const [category,type] of Object.entries(types)) {
    const index = renderIndex(builder,knowledge,category);
    assert.ok(index.includes('class="index-en" lang="en" dir="ltr">Quick index:'));
    const fa = index.split('<div class="index-links index-fa"')[1].split('</div>')[0];
    const en = index.split('<div class="index-links index-en"')[1].split('</div>')[0];
    const hrefs = html => [...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
    assert.deepEqual(hrefs(fa), knowledge[category].map(item=>'#'+type+'-'+item.id));
    assert.deepEqual(hrefs(en), knowledge[category].map(item=>'#english-'+type+'-'+item.id));
    assert.ok(en.includes('lang="en" dir="ltr"'));
    assert.ok(fa.includes('lang="fa" dir="rtl"'));
  }
});

test('no English body means a valid Persian fallback; localized screen rules follow saved reading language', () => {
  const item = {id:'fallback',title:{fa:'آزمایش',en:'Test'},descriptionFa:'متن'};
  const index = renderIndex(builder,{regions:[item]},'regions');
  assert.equal([...index.matchAll(/href="#region-fallback"/g)].length,2);
  assert.ok(!index.includes('#english-region-fallback'));
  assert.ok(builder.includes('html[data-catalog-language="en"] .entry-index .index-fa,html[data-catalog-language="fa"] .entry-index .index-en{display:none}'));
  assert.ok(builder.includes('document.documentElement.dataset.catalogLanguage=language;'));
});
