import knowledge from './mythology/knowledge.json';
import { WORLD_PLACES, FIRST_JOURNEY, PHASES, mapPlaceForRegion, isDetailedRegion, regionPhase } from './world-plan.js';
import { MYTH_EPISODES } from './myth-episodes.js';
import { storyAtlasEntry, atlasStoriesAt } from './story-atlas.js';
import { NARRATIONS } from './narrations.js';

export { knowledge };
export const sourceById = new Map(knowledge.sources.map(item=>[item.id,item]));
export const regionById = new Map(knowledge.regions.map(item=>[item.id,item]));
export const characterById = new Map(knowledge.characters.map(item=>[item.id,item]));
const normal = value=>String(value || '').normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase();

export function createLoreRenderer({tr,local,esc,number,icon,heading,getVisited,getLanguage,renderDestinationBridge=()=>''}) {
  let category='regions', query='';
  const categoryNames={regions:['مکان‌ها','Places'],characters:['شخصیت‌ها','Inhabitants'],stories:['روایت‌ها','Stories'],sources:['منابع','Sources'],phases:['فازهای ساخت','Build phases']};
  const kindNames={
    'project-synthesis':['ترکیب طراحی پروژه','Project synthesis'], 'composite-landmark':['مکان ترکیبی','Composite landmark'],
    'cosmic-boundary':['مرز کیهانی','Cosmic boundary'], 'cosmic-region':['قلمرو کیهانی','Cosmic region'],
    'curated-subregions':['مجموعهٔ روایت‌ها','Curated accounts'], 'initiatory-tradition':['سنت آیینی','Initiatory tradition'],
    'mythic-gateway':['دروازهٔ اساطیری','Mythic gateway'], 'mythic-grove':['بیشهٔ اساطیری','Mythic grove'],
    'mythic-prison':['زندان اساطیری','Mythic prison'], 'mythic-region':['قلمرو اساطیری','Mythic region'],
    'mythic-river':['رود اساطیری','Mythic river'], 'philosophical-region':['روایت فلسفی','Philosophical account'],
    'project-landmark':['مکان‌پردازی پروژه','Project landmark'], 'punishment-scene':['روایت کیفر','Punishment account'],
    'regional-entrance':['ورودی جغرافیایی','Geographic entrance'], 'river-and-deity':['رود و ایزدبانو','River and goddess'],
    'roman-region':['روایت رومی','Roman account'], 'roman-regional-entrance':['ورودی در روایت رومی','Roman entrance tradition'],
    'tradition-specific-region':['مکان در سنت مشخص','Tradition-specific place'], 'variant-region':['جایگاه متفاوت در روایت‌ها','Variant location'],
  };
  const kindName=value=>kindNames[value]?tr(...kindNames[value]):'';
  const title=item=>local(item.title);
  const localized=(item,key)=>getLanguage()==='en'&&item[key+'En']
    ?{value:item[key+'En'],language:'en'}:{value:item[key+'Fa']||'',language:'fa'};
  const prose=input=>{
    const value=input?.value??input,language=input?.language||'fa';
    return value?'<p lang="'+language+'" dir="'+(language==='en'?'ltr':'rtl')+'">'+esc(Array.isArray(value)?value.join(language==='en'?'; ':'؛ '):value)+'</p>':'';
  };
  const block=(label,value)=>(value?.value??value) ? '<section class="lore-section"><h2>'+esc(label)+'</h2>'+prose(value)+'</section>' : '';
  const status=id=>isDetailedRegion(id) ? tr('محیط تفصیلی آماده','Detailed scene ready') : tr('محیط تفصیلی · به‌زودی','Detailed scene · coming soon');
  function sourceLinks(references=[]) {
    return '<ul class="source-links">'+references.map(ref=>{
      const source=sourceById.get(ref.id);
      if (!source) return '';
      return '<li><a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.title || source.work || ref.id)+'</a><span dir="auto">'+esc(ref.passage || source.passage || '')+'</span></li>';
    }).join('')+'</ul>';
  }
  function chips(items=[]) { return '<div class="lore-chips">'+items.map(item=>'<span>'+esc(item)+'</span>').join('')+'</div>'; }
  function fieldText(value) { return typeof value==='string'?value:Array.isArray(value)?value.join('؛ '):value?.fa || ''; }
  function renderIntro() {
    const visited=getVisited();
    const next=FIRST_JOURNEY.find(id=>!visited.has(id)) || FIRST_JOURNEY[0];
    const done=FIRST_JOURNEY.filter(id=>visited.has(id)).length;
    return '<div class="eyebrow"><span class="eyebrow-line"></span>'+esc(tr('هادس · پلوتون','HADES · PLOUTON'))+'</div>'+
      '<h1>'+esc(tr('جهانی برای همهٔ روایت‌ها','A world for every story'))+'</h1>'+
      '<p class="intro-lead">'+esc(tr('از بندر خارون و تالارهای کاخ تا راه اورفئوس و دروازه‌های شاخ و عاج؛ ۴۲ مکان را در سرزمینی به‌هم‌پیوسته کشف کن.','From Charon’s harbour and the palace halls to Orpheus’s ascent and the gates of horn and ivory: explore 42 places across a connected world.'))+'</p>'+
      '<div class="sovereign-rule" aria-hidden="true"></div>'+
      '<div class="world-chapter"><span>'+esc(tr('فصل آستانه‌ها','THE THRESHOLDS'))+'</span><strong>'+number(done)+' / '+number(FIRST_JOURNEY.length)+'</strong></div>'+
      '<button class="primary-button world-start" data-action="world-start" data-region="charon-dock" type="button">'+icon('compass')+esc(tr('کاوش سرزمین‌های تازه','Explore the new places'))+'</button>'+
      '<div class="world-intro-actions"><button class="text-button" data-action="world-start" data-region="tartarus" type="button">'+icon('abyss')+esc(tr('فصل ژرفا و نیک‌بختی','Depths & the blessed'))+'</button><button class="text-button" data-action="world-start" data-region="'+next+'" type="button">'+icon('gates')+esc(done?tr('ادامهٔ سفر آستانه‌ها','Continue the thresholds'):tr('سفر آستانه‌ها','The thresholds'))+'</button></div>'+
      '<p class="world-map-note">'+esc(tr('الهام از متون و آثار باستانی؛ منابع در دانشنامه.','Inspired by ancient texts and objects. Sources in the codex.'))+'</p>'+
      '<div class="world-legend"><span><i></i>'+esc(tr('قابل کاوش','Ready to explore'))+'</span><span>'+number(WORLD_PLACES.length)+' '+esc(tr('مکان در پنج فصل','places across five phases'))+'</span></div>';
  }
  function renderCodex() {
    return heading('book',tr('دانشنامهٔ جهان زیرین','The underworld codex'),tr('جغرافیا، ساکنان و روایت‌ها؛ با ارجاع به متون باستانی و اشیای موزه‌ای.','Places, inhabitants and stories, grounded in ancient texts and museum objects.'))+
      '<div class="codex-download"><a href="./codex/" target="_blank" rel="noopener">'+icon('book')+esc(tr('خواندن راهنمای کامل','Read the complete guide'))+'</a><a href="./codex/HadesRealm-Research.fa.md" download>'+icon('download')+esc(tr('دانلود پژوهش فارسی','Download Persian research'))+'</a></div>'+
      '<div class="search-field">'+icon('search')+'<input id="codex-search" type="search" value="'+esc(query)+'" placeholder="'+esc(tr('جست‌وجوی مکان، شخصیت یا روایت…','Search places, people or stories…'))+'" aria-label="'+esc(tr('جست‌وجوی دانشنامه','Search the codex'))+'"></div>'+
      '<div class="filter-list codex-filters">'+Object.entries(categoryNames).map(([id,names])=>'<button class="filter-button '+(id===category?'is-active':'')+'" type="button" data-action="codex-category" data-category="'+id+'" aria-pressed="'+(id===category)+'">'+esc(tr(...names))+'</button>').join('')+'</div>'+
      '<div id="codex-results" aria-live="polite">'+renderResults()+'</div>';
  }
  function renderResults() {
    if(category==='phases') return '<p class="panel-note">'+esc(tr('محیط‌های هر پنج فاز آماده‌اند. هر روایت با سنت و منبعِ خودش خوانده می‌شود.','All five phases have detailed environments. Each account retains its own tradition and sources.'))+'</p>'+PHASES.filter(phase=>!query||normal(JSON.stringify(phase)).includes(normal(query))).map(phase=>'<article class="codex-card phase-card"><span class="phase-status '+(phase.status==='ready'?'ready':phase.status==='partial'?'partial':'')+'">'+esc(phase.status==='ready'?tr('منتشر شده','Published'):phase.status==='partial'?tr('بخشی ساخته شده','Partly built'):tr('به‌زودی','Coming soon'))+'</span><h2>'+esc(title(phase))+'</h2>'+prose(phase.descriptionFa)+'</article>').join('');
    if(category==='sources') {
      const items=knowledge.sources.filter(item=>!query||normal([item.title,item.author,item.work,item.tradition].join(' ')).includes(normal(query)));
      return '<p class="directory-count">'+number(items.length)+' '+esc(tr('منبع و متن مرجع','reference sources'))+'</p>'+items.map(item=>'<article class="codex-card"><span class="codex-tradition">'+esc(fieldText(getLanguage()==='en'&&item.traditionEn?item.traditionEn:item.tradition))+'</span><h2><a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+esc(item.title || item.work)+'</a></h2><p>'+esc([item.author,item.passage].filter(Boolean).join(' · '))+'</p></article>').join('');
    }
    const items=knowledge[category].filter(item=>!query||normal([item.title?.fa,item.title?.en,item.summary?.fa,item.summary?.en,item.roleFa,item.roleEn,item.summaryFa,item.summaryEn,item.descriptionFa,item.descriptionEn,item.tradition,...(item.aliases||[])].join(' ')).includes(normal(query)));
    return '<p class="directory-count">'+number(items.length)+' '+esc(tr('مدخل','entries'))+'</p>'+(items.length?items.map(item=>{
      const description=item.summary ? local(item.summary) : localized(item,item.roleFa?'role':item.summaryFa?'summary':'description').value;
      return '<button type="button" class="codex-card codex-entry" data-action="lore-entry" data-kind="'+category+'" data-id="'+item.id+'"><span class="codex-tradition">'+esc(fieldText(getLanguage()==='en'&&item.traditionEn?item.traditionEn:item.tradition) || tr('روایت اساطیری','Mythic tradition'))+'</span><h2>'+esc(title(item))+'</h2><p dir="auto">'+esc(description)+'</p>'+(category==='regions'?'<span class="phase-status '+(isDetailedRegion(item.id)?'ready':'')+'">'+esc(status(item.id))+'</span>':'')+'</button>';
    }).join(''):'<p class="empty-state">'+esc(tr('مدخلی پیدا نشد. نام دیگری را امتحان کن.','No entry found. Try another name.'))+'</p>');
  }
  function renderEntry(selection) {
    const kind=selection.kind, item=knowledge[kind]?.find(entry=>entry.id===selection.id);
    if(!item) return heading('book',tr('مدخل پیدا نشد','Entry not found'),'');
    const isRegion=kind==='regions', place=isRegion?mapPlaceForRegion(item.id):null;
    const episodeForSubregion={'sisyphus-slope':'sisyphus','tantalus-pool':'tantalus','persephone-garden':'persephone'};
    const episodes=MYTH_EPISODES.filter(episode=>kind==='stories'?episode.storyId===item.id:kind==='characters'?episode.characterIds.includes(item.id):episode.regionId===item.id || episodeForSubregion[item.id]===episode.id);
    const atlasStory=kind==='stories'?storyAtlasEntry(item.id):null;
    const description=item.summary ? local(item.summary) : localized(item,item.roleFa?'role':'summary').value;
    let html='<button type="button" class="text-button lore-back" data-action="codex">'+icon('book')+esc(tr('همهٔ مدخل‌ها','All entries'))+'</button>'+heading(place?.icon || (kind==='characters'?'soul':'book'),title(item),description);
    if(isRegion) {
      if (NARRATIONS[item.id]) html += '<p><a href="./codex/#region-'+esc(item.id)+'">'+esc(tr('شنیدن روایت فارسی و متن همراه در دانشنامه','Listen to the Persian narration and read its transcript in the Codex'))+'</a></p>';
      html+='<div class="lore-status"><span class="phase-status '+(isDetailedRegion(item.id)?'ready':'')+'">'+esc(status(item.id))+'</span><span>'+esc(tr('فاز ','Phase '))+number(regionPhase(item.id))+'</span></div>';
      if(place) html+='<button type="button" class="primary-button lore-focus" data-action="focus-region" data-region="'+place.id+'">'+icon('compass')+esc(item.id!==place.id ? tr('دیدن ناحیهٔ مرتبط','View the related area') : isDetailedRegion(item.id)?tr('کاوش نمای نزدیک','Explore the close view'):tr('جایگاه روی نقشه','Locate on the world map'))+'</button>';
      if(place && item.id!==place.id) html+='<p class="panel-note">'+esc(item.id==='charon-dock'?tr('اسکله و قایق در محیط کرانهٔ آکرون قرار دارند.','The docks and boat are part of the Acheron crossing scene.'):episodes.length?tr('دکمهٔ نقشه، ناحیهٔ مرتبط را نشان می‌دهد. روایت سه‌بعدیِ این مدخل از بخش افسانه‌ها باز می‌شود؛ صحنه‌پردازی آن، اقتباس پروژه است.','The map button shows the related region. Its staged 3D story opens below; its setting is a project interpretation.'):tr('این مدخل هنوز محیط جداگانه‌ای ندارد؛ دکمه، ناحیهٔ مرتبط در طرح پروژه را نشان می‌دهد. این ارتباط، تصمیم طراحی است.','This entry has no separate scene yet. The button locates a related area in this project’s interpretation.'))+'</p>';
      if(!isDetailedRegion(item.id) && item.id===place?.id) html+='<p class="coming-note">'+esc(episodes.length?tr('روایت‌های متحرک این ناحیه اکنون قابل تماشا هستند؛ ساخت همهٔ زیرمکان‌ها و محیط تفصیلی قلمرو همچنان ادامه دارد.','Animated stories are available here now. The region’s complete environment and remaining places are still in development.'):tr('اطلاعات این بخش کامل در دسترس است. منظرهٔ فعلی طرح کلی جایگاه آن است؛ محیط تفصیلی در فاز بعدی ساخته می‌شود.','The research is available now. The current landscape is a spatial outline; its detailed environment is planned for a later phase.'))+'</p>';
    }
    if(episodes.length)html+='<section class="destination-bridge"><span>'+esc(tr('این افسانه را در جهان ببین','See this myth within the world'))+'</span><div class="related-places">'+episodes.map(episode=>'<button type="button" data-action="myth-start" data-myth="'+episode.id+'">'+icon('play')+esc(local(episode.title))+'</button>').join('')+'</div></section>';
    if(atlasStory) {
      html+='<section class="lore-section"><h2>'+esc(tr('مکان‌های مرتبط روی نقشه','Related map locations'))+'</h2><p>'+esc(episodes.length?tr('این ایستگاه‌ها زمینهٔ روایت‌اند؛ ترتیب آن‌ها طراحی پروژه است.','These stops provide context; their order is project design.'):tr('این مکان‌ها قابل کاوش‌اند؛ صحنهٔ انیمیشنی اختصاصی هنوز در برنامهٔ ساخت است. ترتیب و پیوند آن‌ها طراحی پروژه است.','These places can be explored; a dedicated animated tableau is still planned. Their sequence and connections are project design.'))+'</p><div class="related-places">'+atlasStory.regions.map(id=>regionById.get(id)).filter(Boolean).map(region=>'<button type="button" data-action="focus-region" data-region="'+esc(region.id)+'">'+icon('compass')+esc(title(region))+'</button>').join('')+'</div></section>';
    }
    if(isRegion) {
      const relatedStories=atlasStoriesAt(item.id).map(id=>knowledge.stories.find(story=>story.id===id)).filter(Boolean);
      if(relatedStories.length) html+='<section class="lore-section"><h2>'+esc(tr('روایت‌های مرتبط','Related stories'))+'</h2><div class="related-places">'+relatedStories.map(story=>'<button type="button" data-action="lore-entry" data-kind="stories" data-id="'+esc(story.id)+'">'+esc(title(story))+'</button>').join('')+'</div></section>';
      html+=renderDestinationBridge(place?.id || item.id);
    }
    html+=chips([fieldText(getLanguage()==='en'&&item.traditionEn?item.traditionEn:item.tradition),fieldText(item.entryType || kindName(item.kind))].filter(Boolean));
    if(getLanguage()==='en'&&!(item.descriptionEn||item.summaryEn)) html+='<p class="panel-note">This entry’s full research is currently in Persian. Original sources are linked below.</p>';
    html+=block(tr('روایت و جایگاه','Account & context'),localized(item,item.descriptionFa?'description':'summary'));
    html+=block(tr('تفاوت روایت‌ها','Tradition notes'),item.statusNote || item.variantNoteFa);
    html+=block(kind==='characters'?tr('جای حضور در روایت‌ها','Locations in the accounts'):tr('ساکنان و همراهان','Inhabitants & companions'),getLanguage()==='en'&&(item.inhabitantsEn||item.locationsEn)?{value:item.inhabitantsEn||item.locationsEn,language:'en'}:item.inhabitants || item.locations);
    html+=block(tr('نشانه‌ها و هویت محیطی','Appearance & environmental identity'),localized(item,item.visualIdentityFa?'visualIdentity':'appearance'));
    html+=block(tr('تصمیم طراحی این پروژه','Project design interpretation'),localized(item,'designNote'));
    if(isRegion && item.connections?.length) {
      const related=item.connections.map(id=>regionById.get(id)).filter(Boolean);
      html+='<section class="lore-section"><h2>'+esc(tr('پیوندهای پیشنهادی در نقشهٔ پروژه','Proposed connections in this map'))+'</h2><div class="related-places">'+related.map(entry=>'<button type="button" data-action="lore-entry" data-kind="regions" data-id="'+entry.id+'">'+esc(title(entry))+'</button>').join('')+'</div></section>';
    }
    if(kind==='characters' && item.regionIds?.length) html+='<section class="lore-section"><h2>'+esc(tr('مدخل‌های مکانی مرتبط','Related place entries'))+'</h2>'+prose(localized(item,'regionLinkNote'))+'<div class="related-places">'+item.regionIds.map(id=>regionById.get(id)).filter(Boolean).map(entry=>'<button type="button" data-action="lore-entry" data-kind="regions" data-id="'+entry.id+'">'+esc(title(entry))+'</button>').join('')+'</div></section>';
    const cast=kind==='stories'?item.characters: isRegion?knowledge.characters.filter(person=>(person.regionIds||[]).includes(item.id)).map(person=>person.id):[];
    if(cast?.length) html+='<section class="lore-section"><h2>'+esc(tr('شخصیت‌های مرتبط','Related inhabitants'))+'</h2><div class="related-places">'+cast.map(id=>characterById.get(id)).filter(Boolean).map(person=>'<button type="button" data-action="lore-entry" data-kind="characters" data-id="'+person.id+'">'+esc(title(person))+'</button>').join('')+'</div></section>';
    html+='<section class="lore-section"><h2>'+esc(tr('منابع این مدخل','Sources for this entry'))+'</h2>'+sourceLinks(item.sources)+'</section>';
    if(isRegion && FIRST_JOURNEY.includes(item.id)) {
      const next=FIRST_JOURNEY[FIRST_JOURNEY.indexOf(item.id)+1];
      html+='<section class="tour-next"><span>'+esc(tr('سفر نخست','THE FIRST JOURNEY'))+'</span><p>'+esc(next?tr('مسیر را از اینجا ادامه بده.','Continue the route from here.'):tr('به دوراهی رسیدی. حالا مسیرت را میان پروژه‌ها، نوشته‌ها و ابزارهای هادس انتخاب کن.','You have reached the crossroads. Choose a path through Hades’s projects, writing and tools.'))+'</p><button type="button" class="primary-button" data-action="'+(next?'world-start':'journeys')+'"'+(next?' data-region="'+next+'"':'')+'>'+icon(next?'compass':'route')+esc(next?tr('ایستگاه بعدی: ','Next stop: ')+title(WORLD_PLACES.find(place=>place.id===next)):tr('انتخاب مسیر شخصی','Choose a personal journey'))+'</button></section>';
    }
    return html;
  }
  function renderFootprint() {
    const visited=getVisited();
    return '<section class="world-footprint"><h2>'+esc(tr('مکان‌هایی که باز کرده‌ای','Places you have opened'))+'</h2><p>'+esc(tr('این نشان‌ها بازکردن کارت مکان را ثبت می‌کنند؛ خواندن یا یادگیری را اندازه نمی‌گیرند.','These marks record opening a place card. They do not measure reading or learning.'))+'</p><div class="visited-places">'+WORLD_PLACES.map(place=>'<button type="button" data-action="lore-entry" data-kind="regions" data-id="'+place.id+'" class="'+(visited.has(place.id)?'visited':'')+'">'+icon(visited.has(place.id)?'check':place.icon)+esc(title(place))+'</button>').join('')+'</div></section>';
  }
  return { renderIntro,renderCodex,renderResults,renderEntry,renderFootprint,
    setCategory(value){if(categoryNames[value]) category=value;},
    setQuery(value){query=String(value).slice(0,200);},
    hasEntry(kind,id){return ['regions','characters','stories'].includes(kind)&&knowledge[kind].some(item=>item.id===id);},
  };
}
