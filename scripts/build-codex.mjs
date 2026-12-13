#!/usr/bin/env node
/**
 * Build a portable, dependency-free Persian research reader.
 * Run: node scripts/build-codex.mjs [--root path] [--out path]
 * Full input papers are preserved; the structured catalogue is an alternative
 * reading/search view, not a lossy replacement for the researchers' prose.
 */
import { readFile, writeFile, mkdir, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TICK = String.fromCharCode(96);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const fa = value => typeof value === 'string' ? value : value?.fa || value?.en || '';
const count = value => new Intl.NumberFormat('fa-IR').format(value);
const plain = value => Array.isArray(value) ? value.map(plain).join('؛ ') : fa(value);
const safeURL = value => {
  try { const url = new URL(String(value)); return /^(https?:)$/.test(url.protocol) ? url.href : ''; }
  catch { return ''; }
};
const normalize = value => String(value || '').normalize('NFKC').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').toLowerCase();
const sectionTitle = text => text.match(/^#\s+(.+)$/m)?.[1] || 'دفتر پژوهش';
const withoutTitle = text => text.replace(/^#\s+.+\r?\n/, '').trim();
const markdownHeading = text => text.replace(/^(#{1,5})\s/gm, '#$1 ');

function inline(text) {
  const tokens = [];
  const keep = html => '\uE000' + (tokens.push(html) - 1) + '\uE001';
  let input = String(text || '').replace(new RegExp(TICK + '([^' + TICK + '\\n]+)' + TICK, 'g'), (_, value) => keep('<code dir="auto">' + esc(value) + '</code>'));
  input = input.replace(/\[([^\]]+)\]\(([^()\s]+)\)/g, (match, label, destination) => {
    const localFile = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:json|md|html)$/.test(destination);
    const href = destination.startsWith('#') || localFile ? destination : safeURL(destination);
    return href ? keep('<a href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + inline(label) + '</a>') : label;
  });
  input = esc(input).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\n]+)\*(?=$|[\s.,؛،)])/g, '$1<em>$2</em>');
  return input.replace(/\uE000(\d+)\uE001/g, (_, id) => tokens[Number(id)] || '');
}

function renderMarkdown(text, prefix = 'paper', headingOffset = 1) {
  const lines = String(text).replace(/\r/g, '').split('\n');
  const html = [];
  let i = 0, headingNumber = 0;
  const isDivider = value => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(value || '');
  const cells = value => value.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.trimStart().startsWith(TICK.repeat(3))) {
      const fence = line.trimStart().slice(0, 3);
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith(fence)) code.push(lines[i++]);
      if (i < lines.length) i++;
      html.push('<pre dir="auto"><code>' + esc(code.join('\n')) + '</code></pre>');
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = Math.min(6, heading[1].length + headingOffset);
      html.push('<h' + level + ' id="' + prefix + '-heading-' + (++headingNumber) + '">' + inline(heading[2]) + '</h' + level + '>');
      i++; continue;
    }
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) { html.push('<hr>'); i++; continue; }
    if (line.includes('|') && isDivider(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) rows.push(cells(lines[i++]));
      html.push('<div class="table-scroll" role="region" tabindex="0" aria-label="جدول پژوهش؛ برای دیدن ستون‌ها می‌توانید افقی پیمایش کنید"><table><thead><tr>' + head.map(cell => '<th scope="col">' + inline(cell) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(row => '<tr>' + head.map((_, column) => '<td>' + inline(row[column] || '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line), items = [], pattern = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/;
      while (i < lines.length && pattern.test(lines[i])) items.push(lines[i++].replace(pattern, ''));
      html.push('<' + (ordered ? 'ol' : 'ul') + '>' + items.map(item => '<li>' + inline(item) + '</li>').join('') + '</' + (ordered ? 'ol' : 'ul') + '>');
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
      html.push('<blockquote>' + renderMarkdown(quote.join('\n'), prefix + '-quote-' + i, headingOffset) + '</blockquote>');
      continue;
    }
    const paragraph = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,6})\s|^\s*[-*+]\s+|^\s*\d+[.)]\s+|^\s*>/.test(lines[i]) && !lines[i].trimStart().startsWith(TICK.repeat(3)) && !(lines[i].includes('|') && isDivider(lines[i + 1]))) paragraph.push(lines[i++]);
    html.push('<p>' + inline(paragraph.join(' ')) + '</p>');
  }
  return html.join('\n');
}

const KIND_NAMES = {
  'project-synthesis':'ترکیب رواییِ پروژه', 'regional-entrance':'ورودی محلی در جهان زندگان',
  'cosmic-boundary':'مرز کیهانی', 'composite-landmark':'مجموعهٔ نشانه‌های یک مسیر',
  'mythic-region':'ناحیهٔ اسطوره‌ای', 'project-landmark':'نشانهٔ ساخته‌شده برای اجرای پروژه',
  'mythic-gateway':'دروازهٔ اسطوره‌ای', 'mythic-grove':'بیشهٔ اسطوره‌ای',
  'river-and-deity':'رود و ایزدبانو', 'mythic-river':'رود اسطوره‌ای',
  'philosophical-region':'جغرافیای روایت فلسفی', 'tradition-specific-region':'ویژهٔ یک سنت روایی',
  'initiatory-tradition':'سنت آیینی خاص', 'variant-region':'جایگاه متفاوت در روایت‌ها',
  'cosmic-region':'ناحیهٔ کیهانی', 'mythic-prison':'زندان اسطوره‌ای',
  'curated-subregions':'مجموعهٔ صحنه‌های روایت‌شده', 'punishment-scene':'صحنهٔ کیفر',
  'roman-regional-entrance':'ورودی در روایت رومی', 'roman-region':'ناحیه در روایت رومی',
};
const TRADITIONS = {
  'Homeric':'هومری', 'Hesiodic':'هزیودی', 'Platonic':'افلاطونی',
  'Roman literary reception':'بازخوانی ادبی رومی', 'Greek mythographic':'اسطوره‌نگاری یونانی',
  'Greek regional testimony':'شاهد محلی یونانی', 'Greek visual testimony':'شاهد تصویری یونانی',
  'Greek sources; project synthesis':'منابع یونانی؛ ترکیب روایی پروژه',
  'Greek mythographic and regional':'اسطوره‌نگاری و روایت محلی یونانی',
  'Homeric; Greek visual testimony':'هومری؛ شاهد تصویری یونانی',
  'Greek visual testimony; project staging':'شاهد تصویری یونانی؛ صحنه‌پردازی پروژه',
  'Homeric motif; expanded in Roman literature':'مضمون هومری؛ گسترش‌یافته در ادبیات رومی',
  'Hesiodic; Greek mythographic':'هزیودی؛ اسطوره‌نگاری یونانی',
  'Platonic; contrasted with Homeric':'افلاطونی؛ با مقایسهٔ روایت هومری',
  'Hesiodic; Homeric hymn':'هزیودی؛ سرود هومری',
  'Homeric; separate pomegranate motif in the hymn':'هومری؛ مضمون مستقلِ انار در سرود',
  'Hesiodic; multiple later geographies':'هزیودی؛ جغرافیاهای متفاوتِ متأخر',
  'Homeric; Platonic':'هومری؛ افلاطونی', 'Platonic; Roman reception':'افلاطونی؛ بازخوانی رومی',
  'Mystery / so-called Orphic tablets':'لوح‌های آیینی؛ موسوم به اورفیکی',
  'Homeric; Roman reception':'هومری؛ بازخوانی رومی', 'Hesiodic; Platonic':'هزیودی؛ افلاطونی',
  'Homeric; Hesiodic; Platonic':'هومری؛ هزیودی؛ افلاطونی',
  'Homeric; Greek visual testimony; Roman reception':'هومری؛ شاهد تصویری یونانی؛ بازخوانی رومی',
};
const traditionLabel = value => TRADITIONS[plain(value)] || plain(value);

const CSS = [
  '@font-face{font-family:Mikhak;src:url("../mikhak.woff2") format("woff2");font-style:normal;font-weight:100 900;font-display:swap}',
  ':root{color-scheme:dark;--bg:#131211;--panel:#1d1b18;--bone:#e6d9c7;--ink:#f2ede5;--muted:#b8aea1;--red:#ef4b32;--line:#e6d9c72c;font-family:Mikhak,system-ui,sans-serif}',
  '*{box-sizing:border-box}html{scroll-padding-top:2rem}body{margin:0;color:var(--ink);background:var(--bg);font-size:17px;line-height:2}a{color:var(--bone);text-underline-offset:.3em;overflow-wrap:anywhere}a:hover{color:#fff}button,input,select{font:inherit}button,a,summary,input,select{touch-action:manipulation}:focus-visible{outline:3px solid var(--red);outline-offset:5px}[hidden]{display:none!important}::selection{background:var(--bone);color:var(--bg)}',
  '.skip{position:fixed;inset-inline-start:1rem;top:-6rem;background:var(--bone);color:var(--bg);padding:.7rem 1rem;z-index:10}.skip:focus{top:1rem}.shell{max-width:1440px;margin:auto;padding:0 clamp(20px,4vw,64px)}',
  '.topbar{display:flex;justify-content:space-between;align-items:center;gap:20px;min-height:100px;border-bottom:1px solid var(--line)}.brand{display:flex;align-items:center;gap:13px;text-decoration:none}.brand img{width:30px;height:42px;object-fit:contain}.brand strong{font-size:18px;letter-spacing:2px;line-height:1.4}.brand small{display:block;color:var(--muted);letter-spacing:0;font-size:12px}.back{font-size:14px;min-height:44px;display:inline-flex;align-items:center}',
  '.hero{padding:64px 0 50px;max-width:1000px}.eyebrow{color:var(--muted);font-size:14px;display:flex;gap:12px;align-items:center}.eyebrow:before{content:"";width:34px;height:2px;background:var(--red)}h1{font-size:clamp(36px,6vw,68px);line-height:1.4;font-weight:550;margin:22px 0}h2{font-size:clamp(25px,3vw,36px);font-weight:550;line-height:1.65;margin:0 0 22px}h3{font-size:23px;line-height:1.65;font-weight:600;margin:0 0 12px}h4,h5,h6{font-size:19px;line-height:1.8;margin:30px 0 12px}p{margin:0 0 18px;max-width:80ch}.lead{font-size:20px;color:var(--bone);max-width:62ch}.muted,.metadata{color:var(--muted)}.metadata{font-size:13px}',
  '.stats{display:flex;gap:26px;flex-wrap:wrap;margin:30px 0}.stat strong{font-size:29px;font-weight:500;display:block;line-height:1.3}.stat span{font-size:13px;color:var(--muted)}.downloads{display:flex;gap:12px;flex-wrap:wrap}.download{display:inline-flex;align-items:center;min-height:46px;border:1px solid var(--line);padding:8px 16px;font-size:14px;text-decoration:none}.download.primary{background:var(--red);color:var(--bg);border-color:var(--red);font-weight:600}.download:hover{border-color:var(--bone)}',
  '.layout{display:grid;grid-template-columns:220px minmax(0,1fr);gap:clamp(32px,5vw,80px);align-items:start}.toc{position:sticky;top:24px;padding-top:4px;font-size:14px}.toc strong{display:block;margin-bottom:12px;color:var(--muted);font-weight:400}.toc a{display:block;padding:9px 0;border-bottom:1px solid var(--line);text-decoration:none}.toc a:hover{color:var(--red)}main{min-width:0}.section{padding:0 0 54px;margin-bottom:42px;border-bottom:1px solid var(--line);scroll-margin-top:24px}.section-intro{color:var(--muted);font-size:16px}.note{border-inline-start:2px solid var(--red);padding:14px 18px;background:#ef4b3208;font-size:15px;margin:24px 0}.note p:last-child{margin:0}',
  '.paper{border-top:1px solid var(--line);padding:20px 0}.paper:last-child{border-bottom:1px solid var(--line)}summary{cursor:pointer;min-height:44px;line-height:1.8;font-size:19px;font-weight:550}summary::marker{color:var(--red)}.paper-body{padding-top:24px}.paper-body h3{font-size:23px}.paper-body h4{font-size:21px}.paper-body h5{font-size:19px}.paper-body p{font-size:16px;line-height:2.1}',
  '.search-tools{display:grid;grid-template-columns:minmax(0,1fr) 180px;gap:14px;margin:24px 0 16px}.field label{display:block;font-size:14px;color:var(--muted);margin-bottom:7px}input,select{width:100%;min-height:50px;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:0;padding:8px 13px}input::placeholder{color:#a79d91}.search-message{font-size:14px;color:var(--muted);margin:12px 0 24px}.entry-index{margin:24px 0 34px}.entry-index summary{font-size:15px;color:var(--bone)}.index-links{display:flex;flex-wrap:wrap;gap:8px 18px;padding:18px 0}.index-links a{font-size:14px;min-height:34px;display:inline-flex;align-items:center}',
  '.entry{padding:28px 0 36px;border-top:1px solid var(--line);scroll-margin-top:24px}.entry-header{display:flex;align-items:baseline;justify-content:space-between;gap:16px}.entry-number{font-size:14px;color:var(--red);flex:none}.entry-en{font-size:13px;direction:ltr;text-align:start;color:var(--muted);margin-top:-4px}.entry-summary{font-size:18px;color:var(--bone)}.entry-meta{display:flex;flex-wrap:wrap;gap:7px 12px;margin:18px 0}.tag{font-size:12px;border:1px solid var(--line);padding:2px 8px;color:var(--muted);line-height:1.9}.tag.ready{border-color:#e6d9c780;color:var(--bone)}.field-block{margin:22px 0}.field-block h4{font-size:14px;color:var(--muted);font-weight:450;margin:0 0 7px}.field-block p{font-size:16px;line-height:2.1}.entry-id{font-size:12px;color:var(--muted)}',
  '.related{display:flex;flex-wrap:wrap;gap:9px 18px;list-style:none;padding:0;margin:8px 0}.related a{font-size:14px}.sources-list{padding-inline-start:22px;margin:8px 0}.sources-list li{margin:10px 0;font-size:14px}.sources-list .direct{font-size:12px;color:var(--muted);margin-inline-start:8px}.sources-list small{display:block;color:var(--muted)}code{font-family:ui-monospace,monospace;font-size:.83em;background:#e6d9c708;padding:2px 5px;overflow-wrap:anywhere}pre{overflow:auto;padding:18px;background:var(--panel);border:1px solid var(--line);font-size:13px;line-height:1.8}pre code{padding:0;background:none}.source-record h3{font-size:20px}.source-record p{font-size:15px}',
  '.table-scroll{overflow-x:auto;max-width:100%;margin:24px 0;border:1px solid var(--line)}table{width:100%;border-collapse:collapse;min-width:580px;font-size:14px;text-align:start}th,td{padding:14px 16px;vertical-align:top;text-align:start;border-bottom:1px solid var(--line)}th{background:var(--panel);font-weight:550}tr:last-child td{border-bottom:0}blockquote{margin:24px 0;padding:12px 20px;border-inline-start:2px solid var(--line);color:var(--bone)}ul,ol{padding-inline-start:25px}li{margin-bottom:7px}hr{border:0;border-top:1px solid var(--line);margin:30px 0}.phase{border-top:1px solid var(--line);padding:22px 0}.phase h3{font-size:20px}.empty{border:1px solid var(--line);padding:24px}.footer{padding:36px 0 60px;color:var(--muted);font-size:14px}',
  '@media(max-width:1000px){.layout{grid-template-columns:180px minmax(0,1fr);gap:32px}.shell{padding:0 26px}}',
  '@media(max-width:760px){body{font-size:16px}.shell{padding:0 20px}.topbar{min-height:85px}.brand strong{font-size:15px}.brand small{font-size:11px}.back{font-size:12px}.hero{padding:40px 0}.lead{font-size:18px}.layout{display:block}.toc{position:static;display:flex;flex-wrap:wrap;gap:0 20px;margin-bottom:38px;padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.toc strong{flex-basis:100%;margin:0}.toc a{border:0;padding:8px 0;font-size:13px}.search-tools{grid-template-columns:1fr}.entry-header{align-items:start}.entry-header h3{font-size:22px}.section{padding-bottom:32px;margin-bottom:32px}.stats{gap:20px}.stat strong{font-size:26px}.download{font-size:13px}.paper-body p,.field-block p{font-size:16px}h1{font-size:40px}}',
  '@media screen{html[data-catalog-language="en"] .entry[data-has-english] .persian-reading{display:none}html[data-catalog-language="en"] .entry-index .index-fa,html[data-catalog-language="fa"] .entry-index .index-en{display:none}.entry-index summary span+span{margin-inline-start:12px}html[data-catalog-language="en"] .entry-index summary{text-align:left}html[data-catalog-language="en"] .entry-index summary .index-en{margin-inline-start:0}.english-reading[open]{margin:18px 0}.english-reading .paper-body{text-align:start}}',
  '.reading-language{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;margin:24px 0}.reading-language select{width:auto;min-width:160px}.reading-language label{font-size:14px;color:var(--muted)}.reading-language p{flex-basis:100%;margin:0;font-size:13px;color:var(--muted)}',
  '@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}',
  '@media print{:root{color-scheme:light}body{color:#111;background:#fff;font-size:11pt;line-height:1.7}.shell{max-width:none;padding:0}.topbar,.toc,.downloads,.search-tools,.search-message,.entry-index,.back,.skip,.footer{display:none!important}.layout{display:block}.hero{padding:0 0 20px}.hero h1{font-size:30pt}.section{margin:0 0 24px;padding:0 0 20px;break-before:auto}.entry{break-inside:avoid-page}.entry p,.field-block p,.paper-body p{font-size:11pt}.tag,.muted,.metadata,.section-intro,.entry-en,.field-block h4{color:#444}.note{background:transparent}.entry-header h3{font-size:17pt}a{color:#111;text-decoration:underline}.paper-body{display:block!important}details>summary{font-size:18pt}table{min-width:0;font-size:9pt}th,td{border-color:#ccc;padding:8px}.table-scroll{overflow:visible}.source-record{break-inside:avoid}h2,h3,h4{break-after:avoid}code{background:none}}',
].join('\n');

const CLIENT_SCRIPT = [
  '(function(){',
  '  var input=document.getElementById("codex-query"),select=document.getElementById("codex-category"),message=document.getElementById("search-message");',
  '  var entries=Array.from(document.querySelectorAll("[data-entry]")),sections=Array.from(document.querySelectorAll("[data-catalog-section]"));',
  "  var normalize=function(value){return String(value ?? '').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\\u064b-\\u065f\\u0670\\u0640]/g,'').replace(/\\p{Script=Latin}\\p{M}*/gu,letter=>letter.normalize('NFD').replace(/\\p{M}/gu,'')).replace(/[۰-۹٠-٩]/g,digit=>String(digit.charCodeAt(0)-(digit.charCodeAt(0)<0x6f0?0x660:0x6f0))).replace(/\\u200c/g,' ').toLowerCase().replace(/\\s+/g,' ').trim();};",
  '  var indexed=entries.map(function(node){return {node:node,text:normalize(node.textContent+" "+(node.dataset.aliases||""))};});',
  '  function apply(){var terms=normalize(input.value).trim().split(/\\s+/).filter(Boolean),category=select.value,total=0;',
  '    indexed.forEach(function(entry){var show=(category==="all"||entry.node.dataset.category===category)&&terms.every(function(term){return entry.text.indexOf(term)!==-1;});entry.node.hidden=!show;if(show)total++;});',
  '    sections.forEach(function(section){var visible=Array.from(section.querySelectorAll("[data-entry]")).some(function(node){return !node.hidden;});section.hidden=!visible;var index=section.querySelector(".entry-index");if(index)index.hidden=Boolean(terms.length||category!=="all");});',
  '    message.textContent=new Intl.NumberFormat("fa-IR").format(total)+" مدخل در این نما";document.getElementById("no-results").hidden=total!==0;',
  '  }',
  '  input.addEventListener("input",apply);select.addEventListener("change",apply);document.getElementById("codex-search").addEventListener("submit",function(event){event.preventDefault();});',
  '  var readingSelect=document.getElementById("codex-reading-language");',
  '  var readingKey="hades-realm.codex-language.v1";',
  '  function applyReadingLanguage(value,persist){',
  '    var language=value==="en"?"en":"fa";',
  '    document.documentElement.dataset.catalogLanguage=language;',
  '    readingSelect.value=language;',
  '    document.querySelectorAll(".english-reading").forEach(function(item){item.open=language==="en";});',
  '    if(persist){try{localStorage.setItem(readingKey,language);}catch{}}',
  '  }',
  '  function setupReadingLanguage(){',
  '    var saved="fa";try{saved=localStorage.getItem(readingKey);}catch{}',
  '    applyReadingLanguage(saved,false);',
  '    readingSelect.addEventListener("change",function(){applyReadingLanguage(readingSelect.value,true);});',
  '    document.getElementById("codex-language-controls").hidden=false;',
  '  }',
  '  setupReadingLanguage();',
  '  function revealHash(){var id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}var target=document.getElementById(id);if(!target)return;',
  '    var catalog=target.closest("[data-catalog-section]"),entry=target.closest("[data-entry]");if(catalog&&(target.hidden||catalog.hidden||(entry&&entry.hidden))){input.value="";select.value="all";apply();}',
  '    var paper=target.closest("details");if(paper)paper.open=true;requestAnimationFrame(function(){target.scrollIntoView({block:"start",behavior:"auto"});});',
  '  }',
  '  window.addEventListener("hashchange",revealHash);',
  '  // A repeated fragment does not fire hashchange. Reveal filtered targets on ordinary same-fragment clicks too.',
  '  function revisitHash(event){',
  '    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;',
  '    var anchor=event.target?.closest?.("a[href]");if(!anchor||anchor.hasAttribute("download")||(anchor.target&&anchor.target!=="_self"))return;',
  '    var href=anchor.getAttribute("href");if(!href||href==="#"||href!==location.hash)return;',
  '    var id;try{id=decodeURIComponent(href.slice(1));}catch{return;}if(!document.getElementById(id))return;',
  '    event.preventDefault();revealHash();',
  '  }',
  '  document.addEventListener("click",revisitHash);apply();if(location.hash)revealHash();',
  '  var printState=[];window.addEventListener("beforeprint",function(){printState=Array.from(document.querySelectorAll("details")).map(function(item){var state={item:item,open:item.open};item.open=true;return state;});entries.forEach(function(item){item.hidden=false;});sections.forEach(function(item){item.hidden=false;});});',
  '  window.addEventListener("afterprint",function(){printState.forEach(function(state){state.item.open=state.open;});apply();});',
  '})();',
].join('\n');

function validateKnowledge(knowledge) {
  for (const key of ['regions','characters','stories','sources']) {
    if (!Array.isArray(knowledge[key]) || !knowledge[key].length) throw new Error('knowledge.json must contain a non-empty "' + key + '" array.');
    const seen = new Set();
    for (const entry of knowledge[key]) {
      if (!/^[a-z0-9][a-z0-9-]*$/i.test(entry.id || '')) throw new Error('Invalid or missing ID in ' + key + ': ' + JSON.stringify(entry.id));
      if (seen.has(entry.id)) throw new Error('Duplicate ' + key + ' ID: ' + entry.id);
      seen.add(entry.id);
      if (key === 'sources' && !safeURL(entry.url)) throw new Error('Source must have an HTTP(S) URL: ' + entry.id);
      if (key !== 'sources' && !fa(entry.title)) throw new Error('Missing title: ' + entry.id);
    }
  }
  const sourceIds = new Set(knowledge.sources.map(entry => entry.id));
  const regionIds = new Set(knowledge.regions.map(entry => entry.id));
  const characterIds = new Set(knowledge.characters.map(entry => entry.id));
  for (const category of ['regions','characters','stories']) for (const entry of knowledge[category]) {
    if (!Array.isArray(entry.sources) || !entry.sources.length) throw new Error('Entry has no sources: ' + entry.id);
    for (const source of entry.sources) if (!sourceIds.has(source.id)) throw new Error('Unknown source "' + source.id + '" in ' + entry.id);
    if (category === 'regions') for (const id of entry.connections || []) if (!regionIds.has(id)) throw new Error('Unknown connected region "' + id + '" in ' + entry.id);
    if (category === 'stories') for (const id of entry.characters || []) if (!characterIds.has(id)) throw new Error('Unknown character "' + id + '" in ' + entry.id);
    if (category === 'characters') for (const id of entry.regionIds || []) if (!regionIds.has(id)) throw new Error('Unknown character-region link "' + id + '" in ' + entry.id);
  }
}

export async function buildCodex({ rootDir = SCRIPT_ROOT, outputDir } = {}) {
  rootDir = path.resolve(rootDir);
  outputDir = path.resolve(outputDir || path.join(rootDir, 'public/codex'));
  const knowledgePath = path.join(rootDir, 'src/mythology/knowledge.json');
  let rawKnowledge;
  try { rawKnowledge = await readFile(knowledgePath, 'utf8'); }
  catch { throw new Error('Missing src/mythology/knowledge.json. Merge the research data before building the codex.'); }
  let knowledge;
  try { knowledge = JSON.parse(rawKnowledge); }
  catch (error) { throw new Error('Invalid knowledge.json: ' + error.message); }
  validateKnowledge(knowledge);
  const researchDir = path.join(rootDir, 'docs/research');
  let names, companionNames;
  try {
    const files = await readdir(researchDir);
    names = files.filter(name => name.endsWith('.fa.md')).sort();
    companionNames = files.filter(name => /^[A-Za-z0-9][A-Za-z0-9._-]*\.json$/.test(name)).sort();
  }
  catch { throw new Error('Missing docs/research/. Add the complete Persian research papers before building the codex.'); }
  if (!names.length) throw new Error('No Persian research papers found in docs/research/*.fa.md.');
  const papers = await Promise.all(names.map(async name => ({ name, text: await readFile(path.join(researchDir, name), 'utf8') })));
  const companions = await Promise.all(companionNames.map(async name => ({ name, text: await readFile(path.join(researchDir, name), 'utf8') })));
  const methodPath = path.join(rootDir, 'docs/RESEARCH-METHOD.fa.md');
  let method;
  try { method = await readFile(methodPath, 'utf8'); }
  catch { throw new Error('Missing docs/RESEARCH-METHOD.fa.md.'); }
  const plan = await import(pathToFileURL(path.join(rootDir, 'src/world-plan.js')).href);
  if (!Array.isArray(plan.PHASES) || typeof plan.isDetailedRegion !== 'function' || typeof plan.regionPhase !== 'function' || typeof plan.mapPlaceForRegion !== 'function') throw new Error('world-plan.js must export PHASES, isDetailedRegion, regionPhase and mapPlaceForRegion.');
  const sourceById = new Map(knowledge.sources.map(item => [item.id,item]));
  const regionById = new Map(knowledge.regions.map(item => [item.id,item]));
  const characterById = new Map(knowledge.characters.map(item => [item.id,item]));
  const phaseById = new Map(plan.PHASES.map(item => [item.id,item]));
  const readyMajor = (plan.WORLD_PLACES || []).filter(place => place.status === 'ready').length;
  const notesDate = knowledge.researchedAt || knowledge.updatedAt || '2026-11-28';
  const sourceLinks = (references, language = 'fa') => '<ul class="sources-list">' + (references || []).map(ref => {
    const source = sourceById.get(ref.id);
    return '<li><a href="#source-' + esc(source.id) + '">' + esc(source.author || '') + (source.author ? (language === 'en' ? ', ' : '، ') : '') + esc(source.work || source.title) + '</a> <span dir="auto">— ' + esc(ref.passage || source.passage || '') + '</span><a class="direct" href="' + esc(safeURL(source.url)) + '" target="_blank" rel="noopener noreferrer">' + (language === 'en' ? 'Read source ↗' : 'متن منبع ↗') + '</a><small><a href="#source-' + esc(source.id) + '"><code dir="ltr">' + esc(source.id) + '</code></a></small></li>';
  }).join('') + '</ul>';
  const field = (label, value) => value && plain(value) ? '<div class="field-block"><h4>' + esc(label) + '</h4><p>' + esc(plain(value)) + '</p></div>' : '';
  const related = (ids, byId, prefix, language = 'fa') => '<ul class="related">' + [...new Set(ids || [])].filter(id => byId.has(id)).map(id => {
    const entry = byId.get(id);
    const english = language === 'en' && Boolean(entry.summaryEn || entry.descriptionEn);
    return '<li><a href="#' + (english ? 'english-' : '') + prefix + '-' + esc(id) + '">' + esc(language === 'en' ? (entry.title?.en || fa(entry.title)) : fa(entry.title)) + '</a></li>';
  }).join('') + '</ul>';
  function readiness(item) {
    const ready = plan.isDetailedRegion(item.id), place = plan.mapPlaceForRegion(item.id), phase = plan.regionPhase(item.id);
    if (!phaseById.has(phase)) throw new Error('Unknown build phase for region: ' + item.id);
    let label;
    if (ready && place && place.id !== item.id) label = 'نمایش در محیطِ ' + fa(place.title);
    else label = ready ? 'محیط تفصیلی آماده' : 'محیط تفصیلی؛ به‌زودی';
    let explanation = '';
    if (place && place.id !== item.id) explanation = 'در نقشهٔ پروژه، این مدخل به نمای «' + fa(place.title) + '» متصل می‌شود. این اتصال برای ناوبری است و هم‌مکانیِ قطعی در منابع باستانی را اثبات نمی‌کند.' + (ready ? ' این بخش در همان محیط نمایش داده شده و محیط مستقلی ندارد.' : ' محیط مستقل این مدخل هنوز ساخته نشده است.');
    else if (!ready) explanation = 'اطلاعات پژوهشی این مدخل در دسترس است. نمایش فعلیِ نقشه، طرح کلی ناحیه است؛ محیط تفصیلی برای فاز بعدی برنامه‌ریزی شده است.';
    return { ready, phase, label, explanation };
  }
  function entryHeader(item, index) {
    return '<header class="entry-header"><div><h3>' + esc(fa(item.title)) + '</h3>' + (item.title?.en ? '<p class="entry-en" lang="en" dir="ltr">' + esc(item.title.en) + '</p>' : '') + '</div><span class="entry-number" aria-label="مدخل ' + count(index + 1) + '">' + count(index + 1).padStart(2, '۰') + '</span></header>';
  }
  function entryHTML(item, category, index) {
    const type = category === 'regions' ? 'region' : category === 'characters' ? 'character' : 'story';
    const hasEnglish = Boolean(item.summaryEn || item.descriptionEn);
    let html = '<article class="entry" data-entry data-category="' + category + '"' + (hasEnglish ? ' data-has-english' : '') + ' data-aliases="' + esc((item.aliases || []).join(' ')) + '" id="' + type + '-' + esc(item.id) + '">' + entryHeader(item,index) + '<div class="persian-reading" lang="fa" dir="rtl">';
    const summary = fa(item.summary) || item.roleFa || item.summaryFa;
    if (summary) html += '<p class="entry-summary">' + esc(summary) + '</p>';
    html += '<div class="entry-meta">' + (item.tradition ? '<span class="tag">' + esc(traditionLabel(item.tradition)) + '</span>' : '');
    if (item.kind) html += '<span class="tag">' + esc(KIND_NAMES[item.kind] || item.kind) + '</span>';
    if (category === 'regions') {
      const state = readiness(item);
      html += '<span class="tag' + (state.ready ? ' ready' : '') + '">' + esc(state.label) + '</span><a class="tag" href="#phase-' + state.phase + '">فاز ' + count(state.phase) + '</a>';
      html += '</div>' + (state.explanation ? '<p class="note">' + esc(state.explanation) + '</p>' : '');
    } else html += '</div>';
    html += field('روایت و جایگاه', item.descriptionFa);
    html += field('تفاوت روایت‌ها و حدود شاهد', item.statusNote || item.variantNoteFa);
    html += field('ساکنان و همراهان', item.inhabitants);
    html += field('شمایل و هویت محیطی', item.visualIdentityFa || item.appearanceFa);
    html += field('تصمیم طراحی HadesRealm', item.designNoteFa);
    html += '</div>';
    if (hasEnglish) {
      const englishRegionIds = category === 'regions' ? item.connections : category === 'characters' ? item.regionIds : [];
      html += '<details class="english-reading" id="english-' + type + '-' + esc(item.id) + '" lang="en" dir="ltr"><summary>Read this entry in English</summary><div class="paper-body">' +
        field('Summary', category === 'regions' ? item.summary?.en : null) +
        field('Tradition', category === 'regions' ? (item.traditionEn || item.tradition) : item.traditionEn) +
        field('Role', category === 'characters' ? item.roleEn : null) +
        field('Account and context', item.descriptionEn || item.summaryEn) +
        field('Tradition notes and limits of evidence', item.statusNoteEn || item.variantNoteEn) +
        field('Inhabitants and companions', item.inhabitantsEn || item.locationsEn) +
        field('Appearance and environmental identity', item.visualIdentityEn || item.appearanceEn) +
        field('HadesRealm staging', item.designNoteEn) +
        field('Related place links', category === 'characters' ? item.regionLinkNoteEn : null) +
        (englishRegionIds?.length ? '<div class="field-block"><h4>Related atlas entries</h4>' + related(englishRegionIds,regionById,'region','en') + '</div>' : '') +
        (category === 'stories' && item.characters?.length ? '<div class="field-block"><h4>Related characters</h4>' + related(item.characters,characterById,'character','en') + '</div>' : '') +
        '<div class="field-block"><h4>Sources and references</h4>' + sourceLinks(item.sources,'en') + '</div></div></details>';
    }
    html += '<div class="persian-reading" lang="fa" dir="rtl">';
    if (category === 'regions' && item.connections?.length) html += '<div class="field-block"><h4>پیوندهای پیشنهادی در نقشهٔ پروژه</h4>' + related(item.connections,regionById,'region') + '</div>';
    if (category === 'characters') {
      html += field('جای حضور در روایت', item.locations);
      const ids = item.regionIds || (item.locations || []).filter(id => regionById.has(id));
      if (ids.length) html += '<div class="field-block"><h4>مدخل‌های مکانی مرتبط</h4>' + related(ids,regionById,'region') + '</div>';
      html += field('توضیح پیوندهای مکانی', item.regionLinkNoteFa);
    }
    if (category === 'stories' && item.characters?.length) html += '<div class="field-block"><h4>شخصیت‌های مرتبط</h4>' + related(item.characters,characterById,'character') + '</div>';
    html += '<div class="field-block"><h4>منابع و محل مراجعه</h4>' + sourceLinks(item.sources) + '</div><p class="entry-id">شناسهٔ مدخل: <code dir="ltr">' + esc(item.id) + '</code></p></div></article>';
    return html;
  }
  function catalogSection(category, label, description) {
    const prefix = category === 'regions' ? 'region' : category === 'characters' ? 'character' : 'story';
    const englishLabel = { regions: 'Places', characters: 'Characters and groups', stories: 'Stories' }[category];
    const indexLinks = language => knowledge[category].map(item => {
      const english = language === 'en' && Boolean(item.summaryEn || item.descriptionEn) && Boolean(item.title?.en);
      const href = (english ? 'english-' : '') + prefix + '-' + esc(item.id);
      const title = english ? item.title.en : fa(item.title);
      return '<a href="#' + href + '" lang="' + (english ? 'en' : 'fa') + '" dir="' + (english ? 'ltr' : 'rtl') + '">' + esc(title) + '</a>';
    }).join('');
    return '<section class="section" id="' + category + '" data-catalog-section><h2>' + esc(label) + ' <span class="metadata">/ ' + count(knowledge[category].length) + ' مدخل</span></h2><p class="section-intro">' + esc(description) + '</p><details class="entry-index"><summary><span class="index-fa" lang="fa" dir="rtl">فهرست سریعِ ' + esc(label) + '</span><span class="index-en" lang="en" dir="ltr">Quick index: ' + esc(englishLabel) + '</span></summary><div class="index-links index-fa" lang="fa" dir="rtl">' + indexLinks('fa') + '</div><div class="index-links index-en" lang="en" dir="ltr">' + indexLinks('en') + '</div></details>' + knowledge[category].map((item,index) => entryHTML(item,category,index)).join('') + '</section>';
  }
  const phaseHTML = plan.PHASES.map(phase => '<article class="phase" id="phase-' + phase.id + '"><span class="tag' + (phase.status === 'ready' ? ' ready' : '') + '">' + esc(phase.status === 'ready' ? 'محیط این فاز آماده است' : phase.status === 'partial' ? 'بخشی ساخته شده؛ توسعه ادامه دارد' : 'محیط تفصیلی؛ به‌زودی') + '</span><h3>فاز ' + count(phase.id) + ' · ' + esc(fa(phase.title)) + '</h3><p>' + esc(phase.descriptionFa || '') + '</p></article>').join('');
  const sourceHTML = knowledge.sources.map(source => '<article class="entry source-record" data-entry data-category="sources" id="source-' + esc(source.id) + '"><div class="entry-meta"><span class="tag">' + esc(traditionLabel(source.tradition)) + '</span><code dir="ltr">' + esc(source.id) + '</code></div><h3><a href="' + esc(safeURL(source.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(source.title || source.work) + ' ↗</a></h3><p>' + esc([source.author,source.work].filter(Boolean).join(' · ')) + '<br><span dir="auto">' + esc(source.passage || '') + '</span></p><p class="metadata"><a dir="ltr" href="' + esc(safeURL(source.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(source.url) + '</a></p></article>').join('');
  const paperHTML = papers.map((paper,index) => '<details class="paper" id="paper-' + (index + 1) + '"><summary>' + esc(sectionTitle(paper.text)) + '</summary><div class="paper-body">' + renderMarkdown(withoutTitle(paper.text),'paper-' + (index + 1),2) + '</div></details>').join('');
  let hasMark = false;
  try { await access(path.join(rootDir,'public/hades-mark.png')); hasMark = true; } catch {}
  const uniqueURLs = new Set(knowledge.sources.map(source => source.url)).size;
  const counts = [[knowledge.regions.length,'مکان'],[knowledge.characters.length,'شخصیت و گروه'],[knowledge.stories.length,'روایت'],[knowledge.sources.length,'مدخل منبع']];
  const html = '<!doctype html>\n<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><meta name="description" content="پژوهش فارسی جهان هادس؛ جغرافیا، شخصیت‌ها، روایت‌ها و منابع باستانی، همراه با توضیح اقتباس HadesRealm."><title>اطلس و دفتر پژوهش هادس | HadesRealm</title><style>' + CSS + '</style></head><body>' +
    '<a class="skip" href="#main">رفتن به متن پژوهش</a><div class="shell"><header class="topbar"><a class="brand" href="../" aria-label="بازگشت به HadesRealm">' + (hasMark ? '<img src="../hades-mark.png" alt="" width="30" height="42">' : '') + '<span><strong lang="en" dir="ltr">HADES REALM</strong><small>دفتر پژوهش جهان زیرین</small></span></a><a class="back" href="../">بازگشت به جهان سه‌بعدی</a></header>' +
    '<section class="hero" aria-labelledby="page-title"><div class="eyebrow">از روایت باستانی تا جهانی قابل کاوش</div><h1 id="page-title">اطلسِ جهان هادس</h1><p class="lead">مکان‌ها، ساکنان و داستان‌های جهان زیرین؛ با منبع هر روایت و مرزی روشن میان شاهد باستانی و تخیلِ طراحی.</p><div class="stats">' + counts.map(([value,label]) => '<div class="stat"><strong>' + count(value) + '</strong><span>' + label + '</span></div>').join('') + '</div><div class="downloads"><a class="download primary" href="HadesRealm-Research.fa.md" download>دانلود پژوهش کامل فارسی</a><a class="download" href="knowledge.json" download>دریافت دادهٔ پژوهش · JSON</a><a class="download" href="#catalog-search">جست‌وجو در دانشنامه</a></div><p class="metadata" style="margin-top:18px">تاریخ دادهٔ پژوهش: <time dir="ltr" datetime="' + esc(String(notesDate).slice(0,10)) + '">' + esc(notesDate) + '</time> · ' + count(uniqueURLs) + ' نشانی متمایز برای ' + count(knowledge.sources.length) + ' مدخل منبع</p></section>' +
    '<div class="layout"><nav class="toc" aria-label="فهرست دفتر"><strong>در این دفتر</strong><a href="#method">روش و حدود پژوهش</a><a href="#papers">متن کامل دفترها</a><a href="#catalog-search">جست‌وجوی دانشنامه</a><a href="#regions">اطلس مکان‌ها</a><a href="#characters">شخصیت‌ها و گروه‌ها</a><a href="#stories">روایت‌ها</a><a href="#phases">فازهای ساخت محیط</a><a href="#sources">منابع و نشانی‌ها</a></nav><main id="main" tabindex="-1">' +
    '<section class="section" id="method"><h2>روش و حدود پژوهش</h2><div class="note"><p>اطلاعات همهٔ مدخل‌های این مجموعه اکنون قابل خواندن است. «به‌زودی» فقط به ساخت محیط تفصیلی اشاره دارد. ' + count(readyMajor) + ' ناحیهٔ اصلیِ صحنه آماده است؛ زیرمدخلِ نمایش‌داده‌شده در یک ناحیه، محیط مستقل به شمار نمی‌آید.</p></div>' + renderMarkdown(withoutTitle(method),'method',1) + '</section>' +
    '<section class="section" id="papers"><h2>متن کامل دفترهای پژوهش</h2><p class="section-intro">هر دفتر با همهٔ توضیح‌ها، جدول‌ها و ارجاع‌هایش حفظ شده است. بخش‌های دانشنامه‌ای آن‌ها در نمای جست‌وجوی پایین نیز از دادهٔ ساختاریافته قابل خواندن‌اند؛ این تکرار، دو شیوهٔ مطالعهٔ یک پژوهش است. دانلود فارسی هر دفتر را یک‌بار در خود دارد.</p>' + paperHTML + '</section>' +
    '<section class="section" id="catalog-search"><h2>پیدا کردن یک مقصد یا روایت</h2><p class="section-intro">جست‌وجو روی مدخل‌های مکان، شخصیت، روایت و منبع انجام می‌شود. متن کامل دفترها از فهرست بالا در دسترس است.</p><div class="reading-language" id="codex-language-controls" hidden><label for="codex-reading-language">زبان مطالعهٔ مدخل‌ها / <span lang="en" dir="ltr">Catalogue reading language</span></label><select id="codex-reading-language" aria-describedby="codex-language-note"><option value="fa" lang="fa">فارسی</option><option value="en" lang="en">English</option></select><p id="codex-language-note">فقط خوانش مدخل‌های دانشنامه تغییر می‌کند؛ دفترهای پژوهش فارسی حفظ می‌شوند. <span lang="en" dir="ltr">Only catalogue readings change; Persian research papers and bilingual titles remain available.</span></p></div><form id="codex-search" role="search"><div class="search-tools"><div class="field"><label for="codex-query">نام یا واژهٔ مورد نظر</label><input id="codex-query" type="search" autocomplete="off" placeholder="مثلاً سربروس، حافظه یا Acheron"></div><div class="field"><label for="codex-category">نوع مدخل</label><select id="codex-category"><option value="all">همهٔ مدخل‌ها</option value="regions">مکان‌ها</option><option value="characters">شخصیت‌ها</option><option value="stories">روایت‌ها</option><option value="sources">منابع</option></select></div></div></form><p id="search-message" class="search-message" aria-live="polite" aria-atomic="true">' + count(knowledge.regions.length + knowledge.characters.length + knowledge.stories.length + knowledge.sources.length) + ' مدخل</p><noscript><p class="note">بدون جاوااسکریپت نیز همهٔ متن و پیوندها قابل خواندن‌اند. برای جست‌وجو از جست‌وجوی مرورگر استفاده کنید.</p></noscript><p id="no-results" class="empty" hidden>مدخلی پیدا نشد. واژهٔ کوتاه‌تر یا دستهٔ دیگری را امتحان کنید.</p></section>' +
    catalogSection('regions','اطلس مکان‌ها','هر اتصال، پیشنهاد ناوبری پروژه است؛ اختلاف منابع و نوع شاهد در خود مدخل نوشته شده‌اند.') +
    catalogSection('characters','شخصیت‌ها و گروه‌ها','فرمانروایان، راهنمایان، نگهبانان، مردگان و بازدیدکنندگان؛ نقش روایی و پیشنهاد تصویری جدا ثبت شده‌اند.') +
    catalogSection('stories','روایت‌ها','داستان‌هایی برای شناخت جهان و کشف اختیاری؛ انجام یک داستان شرط دسترسی به لینک‌های سایت نیست.') +
    '<section class="section" id="phases"><h2>فازهای ساخت محیط</h2><p class="section-intro">پژوهش و ساخت سه‌بعدی دو وضعیت جدا دارند. این برنامه، وضعیت محیط را نشان می‌دهد و تاریخ انتشار قطعی وعده نمی‌دهد.</p>' + phaseHTML + '</section>' +
    '<section class="section" id="sources" data-catalog-section><h2>منابع و محل مراجعه</h2><p class="section-intro">شناسه‌ها، ارجاع‌های دانشنامه را به متن مرجع متصل می‌کنند. چند شناسه ممکن است به بخش‌های متفاوتِ یک نشانی مشترک ارجاع بدهند؛ شمارهٔ کتاب، بند یا سطر را همراه نشانی بخوانید.</p>' + sourceHTML + '</section></main></div><footer class="footer"><p>HadesRealm · پژوهش برای طراحی یک جهان قابل فهم. این اطلس، نقشهٔ باستانیِ واحد یا بازسازی قطعیِ یک مکان تاریخی نیست.</p><a href="../">بازگشت به قلمرو</a></footer></div><script>' + CLIENT_SCRIPT + '</script></body></html>\n';

  const sourceIndex = knowledge.sources.map(source => '- **' + TICK + source.id + TICK + '** — [' + (source.title || source.work) + '](' + source.url + ')؛ ' + [source.author,source.work,source.passage].filter(Boolean).join('؛ ') + '.').join('\n');
  const phaseMarkdown = plan.PHASES.map(phase => '### فاز ' + count(phase.id) + ' — ' + fa(phase.title) + '\n\n**وضعیت محیط:** ' + (phase.status === 'ready' ? 'محیط این فاز آماده است.' : phase.status === 'partial' ? 'بخشی ساخته شده؛ توسعه ادامه دارد.' : 'محیط تفصیلی؛ به‌زودی.') + '\n\n' + (phase.descriptionFa || '')).join('\n\n');
  const regionStateMarkdown = '| مکان | فاز ساخت | وضعیت محیط |\n| --- | --- | --- |\n' + knowledge.regions.map(region => {
    const state = readiness(region);
    return '| ' + fa(region.title) + ' | ' + count(state.phase) + ' | ' + state.label + ' |';
  }).join('\n');
  const combinedMarkdown = '# HadesRealm — دفتر کامل پژوهش فارسی\n\n' +
    'این نسخه، متن کامل دفترهای پژوهش را بدون حذفِ مدخل‌ها و ارجاع‌ها کنار هم می‌گذارد. هر دفتر یک‌بار آمده است. نمای جست‌وجوی سایت و فایل JSON دو راه دیگر برای مراجعه به همین مجموعه‌اند.\n\n' +
    '**دامنهٔ فعلی:** ' + count(knowledge.regions.length) + ' مکان؛ ' + count(knowledge.characters.length) + ' شخصیت یا گروه؛ ' + count(knowledge.stories.length) + ' روایت؛ ' + count(knowledge.sources.length) + ' مدخل منبع با ' + count(uniqueURLs) + ' نشانی متمایز.\n\n' +
    '**تاریخ دادهٔ پژوهش:** ' + notesDate + '\n\n' + markdownHeading(method.trim()) + '\n\n---\n\n## وضعیت ساخت محیط؛ جدا از پژوهش\n\nاطلاعات تمام مدخل‌های این مجموعه در دسترس است. «به‌زودی» به محیط تفصیلی مربوط است و وعدهٔ تاریخ انتشار نیست. محیط مشترک یک زیرمدخل، ناحیهٔ مستقلِ ساخته‌شده محسوب نمی‌شود. اتصال‌های نقشه برای ناوبری طراحی شده‌اند.\n\n' +
    phaseMarkdown + '\n\n' + regionStateMarkdown + '\n\n---\n\n' +
    papers.map(paper => markdownHeading(paper.text.trim())).join('\n\n---\n\n') +
    '\n\n---\n\n## نمایهٔ شناسه‌های منابع\n\nشناسهٔ هر ارجاع در دادهٔ دانشنامه از این فهرست به متن و نشانی اصلی متصل می‌شود. اشتراک نشانی به معنای یکسان‌بودنِ بخشِ مورد استناد نیست.\n\n' + sourceIndex + '\n';
  await mkdir(outputDir,{ recursive:true });
  await Promise.all([
    writeFile(path.join(outputDir,'index.html'),html),
    writeFile(path.join(outputDir,'HadesRealm-Research.fa.md'),combinedMarkdown),
    writeFile(path.join(outputDir,'knowledge.json'),JSON.stringify(knowledge,null,2) + '\n'),
    ...companions.map(file => writeFile(path.join(outputDir,file.name),file.text)),
  ]);
  return { outputDir, regions:knowledge.regions.length, characters:knowledge.characters.length, stories:knowledge.stories.length, sources:knowledge.sources.length, sourceURLs:uniqueURLs, papers:papers.length, htmlBytes:Buffer.byteLength(html) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = {};
  const args = process.argv.slice(2);
  for (let i=0;i<args.length;i++) {
    const argument=args[i];
    if (argument === '--root' || argument === '--out') {
      const value=args[++i];
      if (!value || value.startsWith('--')) { console.error('Expected a path after ' + argument); process.exit(1); }
      options[argument === '--root' ? 'rootDir' : 'outputDir']=value;
    } else if (argument === '--help') {
      console.log('Usage: node scripts/build-codex.mjs [--root project-directory] [--out output-directory]');
      process.exit(0);
    } else { console.error('Unknown option: ' + argument); process.exit(1); }
  }
  try { console.log('Codex built: ' + JSON.stringify(await buildCodex(options))); }
  catch (error) { console.error('Codex build failed: ' + error.message); process.exitCode=1; }
}
