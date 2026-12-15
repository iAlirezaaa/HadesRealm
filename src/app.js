import './style.css';
import './world-navigation.css';
import './myth-experience.css';
import './place-experience.css';
import './passage-experience.css';
import catalog from './atlas.json';
import { icon } from './icons.js';
import { createProgress, discoverRealm, openDestination, toggleSaved, chooseJourney, getJourneyProgress, getRealmProgress, getProgressSummary, encodeCollection, decodeCollection, mergeCollection } from './journey-state.js';
import { createProgressStore } from './progress-store.js';
import { createLoreRenderer, sourceById, characterById } from './world-lore.js';
import { WORLD_PLACES, mapPlaceForRegion } from './world-plan.js';
import { createWorldNavigation } from './world-navigation.js';
import { createMythExperience } from './myth-experience.js';
import { createPlaceExperience } from './place-experience.js';
import { createPassageExperience } from './passage-experience.js';
import { getPassage } from './world-passages.js';
import { MYTH_EPISODES, mythEpisode } from './myth-episodes.js';
import { MYTH_BRIDGES } from './myth-bridges.js';
import { CHAPTER_BOOKMARK_KEY, CHAPTER_ROUTES, createChapterBookmarks } from './chapter-bookmarks.js';
import { createSceneNavigation } from './scene-navigation.js';
import { visibleLandmarkLabels, applyProjectedLandmark } from './landmark-label-layout.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const PREF_KEY = 'hadesrealm.atlas.preferences.v3';
const WORLD_KEY = 'hadesrealm.world.v1';
const worldIDs = new Set(WORLD_PLACES.map(place=>place.id));
let chapterStorage = null;
try { chapterStorage = window.localStorage; } catch { /* Browsing still works without storage. */ }
const chapterBookmarks = createChapterBookmarks({storage:chapterStorage});
function readWorldVisits() { try { const value=JSON.parse(localStorage.getItem(WORLD_KEY)); return new Set((Array.isArray(value?.visited)?value.visited:[]).filter(id=>worldIDs.has(id))); } catch { return new Set(); } }
let visitedPlaces = readWorldVisits();
let loreSelection = {kind:'regions',id:'threshold'};
let selectedMyth = 'plouton';
let selectedPassage = 'taenarum-descent';
let focusedPlace = null;
let navigationMode = 'pan';
let introMinimized = window.matchMedia('(max-width: 900px)').matches;
const PUBLIC_URL = 'https://ialirezaaa.github.io/HadesRealm/';
const realmById = new Map(catalog.realms.map((entry) => [entry.id, entry]));
const destinationById = new Map(catalog.destinations.map((entry) => [entry.id, entry]));
const journeyById = new Map(catalog.journeys.map((entry) => [entry.id, entry]));
let preferences = {};
try { preferences = JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { /* A blocked store still leaves the atlas usable. */ }
if (typeof preferences !== 'object' || Array.isArray(preferences)) preferences = {};
let lang = preferences.lang === 'en' ? 'en' : 'fa';
let sound = false;
let ambientMotion = typeof preferences.motion === 'boolean' ? preferences.motion : !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let state = createProgress(null, catalog);
let scene;
const sceneNavigation = createSceneNavigation();
let panelMode = null;
let selectedRealm = null;
let lastFocus = null;
let directoryFilter = 'all';
let directoryQuery = '';
let sharedIds = [];
let shareUrl = '';
let resetPending = false;
let toastTimer;
let audioContext;
let destroyed = false;
const labels = new Map();
const mythLabels = new Map();
const coreLandmarkIds = WORLD_PLACES.slice(0, 9).map(place => place.id);
let labelPositions = [], labelLayoutFrame = 0;
const labelOccluders = $$('.hud-header,.camera-tools,.intro-card,.world-navigation,.view-breadcrumb,.world-caption,.game-dock,.detail-panel,.scene-hint,.myth-player,.place-explorer,.passage-player');
function positionLabels(positions = labelPositions) {
  labelPositions = positions;
  const canvasRect = positions.some(position => position.visible) ? $('#world-canvas').getBoundingClientRect() : null;
  const occluders = canvasRect ? labelOccluders.filter(element => {
    const style = getComputedStyle(element);
    return !element.hidden && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0;
  }).map(element => element.getBoundingClientRect()).filter(rect => rect.width && rect.height) : [];
  const placed = [];
  for (const {id,x,y,visible} of positions) {
    const element = id === 'river-acheron' ? $('#river-caption') : labels.get(id) || mythLabels.get(id);
    if (!element) continue;
    if (applyProjectedLandmark(element, {x,y,visible}, canvasRect)) placed.push({id,element});
  }
  if (!placed.length) return;
  const visibleIds = visibleLandmarkLabels(placed.map(({id,element}) => ({id,rect:element.getBoundingClientRect()})), {
    width:document.documentElement.clientWidth, height:document.documentElement.clientHeight, occluders,
    priorityIds:[focusedPlace,...coreLandmarkIds],
  });
  for (const {id,element} of placed) {
    const hidden = !visibleIds.has(id);
    if (element.hidden !== hidden) element.hidden = hidden;
  }
}
function scheduleLabelLayout() {
  if (labelLayoutFrame || destroyed) return;
  labelLayoutFrame = requestAnimationFrame(() => { labelLayoutFrame = 0; positionLabels(); });
}
const labelLayoutObserver = new ResizeObserver(scheduleLabelLayout);
labelOccluders.forEach(element => labelLayoutObserver.observe(element));
const words = {
  fa: { riverName:'رود آکرون', yourFootprint:'ردپای تو', worldName:'فرمانرواییِ نادیدنی', worldSeason:'مردگان، خاطره‌ها و ثروتِ زمین.', sceneHint:'بکش تا جابه‌جا شوی · اسکرول برای نزدیک‌شدن', previousChapter:'فصل پیشین', villageArchive:'آرشیو دهکده', world:'جهان', myths:'افسانه‌ها', codex:'دانشنامه', journeys:'مسیرها', collection:'کوله‌بار', allLinks:'مقصدها', openWorld:'افسانه‌های زنده', renderFallback:'نقشه در دسترس نیست؛ همهٔ مقصدها از فهرست باز می‌شوند.' },
  en: { riverName:'Acheron', yourFootprint:'YOUR FOOTPRINT', worldName:'The unseen kingdom', worldSeason:'The dead, their memory, and the earth’s riches.', sceneHint:'Drag to travel · Scroll to draw closer', previousChapter:'PREVIOUS CHAPTER', villageArchive:'Village archive', world:'World', myths:'Myths', codex:'Codex', journeys:'Paths', collection:'Saved', allLinks:'Links', openWorld:'Living myths', renderFallback:'The map is unavailable. Every destination is still in the directory.' },
};
const tr = (fa, en) => lang === 'fa' ? fa : en;
const local = (entry) => entry?.[lang] || entry?.en || '';
const number = (value) => new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en').format(value);
const journeyIcon = (id) => ({ inspiration:'spark', build:'forge', learn:'book' }[id] || 'route');
const kindName = (kind) => ({ repo:tr('کد و راهنما','Source & guide'), read:tr('خواندنی','Reading'), channel:tr('کانال','Channel'), contact:tr('ارتباط','Contact'), explore:tr('کشف','Explore'), site:tr('وب‌سایت','Website'), social:tr('شبکهٔ اجتماعی','Social'), archive:tr('مخزن آرشیوشده','Archived source') }[kind] || kind);
const lore = createLoreRenderer({tr,local,esc,number,icon,heading,getVisited:()=>visitedPlaces,getLanguage:()=>lang,renderDestinationBridge});
const worldNavigation = createWorldNavigation({ element:$('#world-navigation'), tr,local,esc,number,icon, onTravel:travelToPlace, onRead:id=>showLoreEntry('regions',id), onPassage:startPassage, getVisited:()=>visitedPlaces, getBookmark:chapter=>chapterBookmarks.get(chapter), onAtlasOpenChange:open=>scene?.setPaused(open||document.hidden), onOverview:()=>{ closePanel();resetWorldCamera(); } });
const placeExperience = createPlaceExperience({element:$('#place-explorer'),tr,local,esc,number,icon,
  onView:(id,index)=>scene?scene.focusRegionView(id,index):travelToPlace(id,index),onChange:scheduleLabelLayout});
const mythExperience = createMythExperience({element:$('#myth-player'),tr,local,esc,number,icon,heading,sourceById,characterById,
  renderDestination:id=>destinationById.has(id)?destinationCard(destinationById.get(id)):'',
  onFocus:(id,chapter)=>scene?.focusMyth?.(id,chapter) ?? false,
  getNarrativeState:()=>scene?.getMythNarrativeState?.(),onSeekBeat:(id,index)=>scene?.seekMythBeat?.(id,index),onReplay:id=>scene?.replayMyth?.(id),onMotion:enabled=>setAmbientMotion(enabled),
  onExit:region=>{if(region)scene?.focus(region);else scene?.resetCamera();$('#world-canvas').focus({preventScroll:true});},
  onResearch:id=>{selectedMyth=id;showPanel('myth-study');},onCatalogue:()=>showPanel('myths'),
  onChange:()=>{scheduleLabelLayout();updateDock();scene?.refitMyth?.();},
});
const passageExperience=createPassageExperience({element:$('#passage-player'),tr,local,esc,number,icon,heading,sourceById,
  getState:()=>scene?.getPassageState?.(),onFocus:(id,options)=>scene?.focusPassage?.(id,options)??false,
  onMode:mode=>scene?.setPassageMode?.(mode),onSeek:progress=>scene?.seekPassage?.(progress),onReverse:()=>scene?.reversePassage?.(),
  onPlay:value=>{if(value&&!ambientMotion)setAmbientMotion(true);scene?.playPassage?.(value);},
  onExit:()=>{scene?.exitPassage?.();$('#world-canvas').focus({preventScroll:true});},
  onCatalogue:()=>{scene?.playPassage?.(false);showPanel('passages');},
  onAtlas:()=>worldNavigation.openAtlas($('#passage-player [data-passage-control="atlas"]')),
  onRead:route=>{scene?.playPassage?.(false);selectedPassage=route.id;showPanel('passage-study');},
  onChange:()=>{scheduleLabelLayout();updateDock();scene?.refitPassage?.();},
});
const store = createProgressStore({ catalog, onChange(next) { if (JSON.stringify(state.saved) !== JSON.stringify(next.saved)) shareUrl = ''; state = next; renderState(); }, onStorageError() { queueMicrotask(() => toast(tr('ذخیره‌سازی مرورگر در دسترس نیست؛ این بار پیشرفت فقط تا بستن صفحه می‌ماند.','Browser storage is unavailable. This visit’s progress lasts until the page closes.'))); } });
state = store.getState();

function toast(message) {
  const element = $('#toast');
  element.textContent = message; element.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { element.hidden = true; }, 5500);
}
function persistPreferences() {
  try { localStorage.setItem(PREF_KEY, JSON.stringify({ lang, ...(typeof preferences.motion === 'boolean' ? { motion: preferences.motion } : {}) })); } catch { /* Language continues for this visit. */ }
}
function chime() {
  if (!sound || !audioContext) return;
  const now = audioContext.currentTime;
  [440, 660].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now + index * 0.075);
    gain.gain.linearRampToValueAtTime(0.035, now + index * 0.075 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.075 + 0.28);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(now + index * 0.075); oscillator.stop(now + index * 0.075 + 0.3);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  });
}
async function change(mutator) {
  try { return await store.mutate(mutator); }
  catch { toast(tr('این انتخاب ثبت نشد. دوباره امتحان کن.','That choice could not be saved. Please try again.')); return { ok:false }; }
}
function heading(symbol, title, description, kicker = '') {
  return `<div class="panel-heading"><span class="panel-symbol">${icon(symbol)}</span>${kicker ? `<div class="panel-kicker">${esc(kicker)}</div>` : ''}<h1 id="panel-title">${esc(title)}</h1><p>${esc(description)}</p></div>`;
}
function dots(progress) {
  return `<span class="route-dots" aria-label="${esc(tr(`${number(progress.completed)} از ${number(progress.total)} مقصد انتخاب شده`,`${progress.completed} of ${progress.total} destinations chosen`))}">${progress.steps.map((step) => `<span class="${step.completed ? 'done' : ''}"></span>`).join('')}</span>`;
}
function renderIntro() {
  $('#intro-card').classList.remove('has-active-path');
  $('#intro-card').classList.add('world-intro');
  $('#intro-card').classList.toggle('is-minimized',introMinimized);
  $('#intro-card').innerHTML = introMinimized
    ? '<button class="intro-reopen" type="button" data-action="intro-expand">'+icon('citadel')+'<span>'+esc(tr('آغاز کاوش','Begin exploring'))+'</span></button>'
    : '<button class="intro-minimize icon-button" type="button" data-action="intro-minimize" aria-label="'+esc(tr('جمع‌کردن راهنمای سفر','Minimize the journey guide'))+'">'+icon('minus')+'</button>'+lore.renderIntro();
}
function rememberPlace(id) {
  if (!worldIDs.has(id) || visitedPlaces.has(id)) return;
  const current=readWorldVisits();
  current.forEach(value=>visitedPlaces.add(value));
  visitedPlaces.add(id);
  try { localStorage.setItem(WORLD_KEY,JSON.stringify({version:1,visited:[...visitedPlaces]})); } catch { /* Existing storage notice covers a memory-only visit. */ }
}
function showLoreEntry(kind,id) {
  if (!lore.hasEntry(kind,id)) return;
  loreSelection={kind,id};
  if (kind==='regions') rememberPlace(id);
  showPanel('myth');
  renderState();
}
function showCameraView(id,index,remember=false) {
  focusedPlace=worldIDs.has(id)?id:null;
  $('#view-breadcrumb').hidden=!focusedPlace;
  $('#focused-place-name').textContent=local(WORLD_PLACES.find(place=>place.id===focusedPlace)?.title);
  $('#view-overview').textContent=tr('نقشهٔ جهان','World overview');
  $('#view-lore').innerHTML=icon('book')+'<span>'+esc(tr('روایت این مکان','Read its story'))+'</span>';
  $('#view-lore').setAttribute('aria-label',tr('روایت این مکان','Read its story'));
  $('#view-lore').title=tr('روایت این مکان','Read its story');
  document.body.classList.toggle('focused-place',Boolean(focusedPlace));
  worldNavigation.setFocus(focusedPlace);
  placeExperience.update(focusedPlace,index);
  if (remember && scene && focusedPlace && chapterBookmarks.remember(focusedPlace,placeExperience.getState()?.index ?? null)) worldNavigation.updateBookmarks();
}
function renderDestinationBridge(id) {
  if(id==='judgement' || id==='acheron') return '<section class="destination-bridge"><span>'+esc(tr('مسیرت را در جهان هادس انتخاب کن','Choose a path through Hades’s work'))+'</span><div class="related-places">'+catalog.journeys.map(journey=>'<button type="button" data-action="choose-journey" data-journey="'+journey.id+'">'+icon(journeyIcon(journey.id))+esc(local(journey.title))+'</button>').join('')+'</div></section>';
  const group={threshold:'gates','cerberus-gate':'forge',asphodel:'archive',palace:'gates',tartarus:'forge',elysium:'elysium','night-house':'theatre','persephone-garden':'elysium',styx:'gates',cocytus:'theatre','unburied-shore':'archive','titan-prison':'forge',phlegethon:'forge',punishments:'theatre','sisyphus-slope':'forge','tantalus-pool':'archive','isles-blessed':'elysium'}[id];
  const realm=realmById.get(group);
  return realm?'<section class="destination-bridge"><span>'+esc(tr('از اینجا به مقصدهای من','From here to my projects & links'))+'</span><button type="button" class="text-button" data-action="realm" data-realm="'+realm.id+'">'+icon(realm.icon)+esc(local(realm.title))+'</button></section>':'';
}
function destinationCard(destination) {
  const saved = state.saved.includes(destination.id);
  const opened = state.opened.includes(destination.id);
  return `<article class="destination-card" data-destination="${destination.id}"><div class="destination-meta"><span class="kind-tag">${esc(kindName(destination.kind))}</span>${opened ? `<span class="opened-tag">${icon('check')}${esc(tr('انتخاب شده','Chosen'))}</span>` : ''}</div><h3 dir="auto">${esc(local(destination.title))}</h3><p>${esc(local(destination.summary))}</p><div class="destination-actions">${openLink(destination)}<button class="save-button${saved ? ' is-saved' : ''}" type="button" data-action="save" data-id="${destination.id}" aria-pressed="${saved}" aria-label="${esc(`${saved ? tr('حذف از کوله‌بار: ','Remove from collection: ') : tr('ذخیره در کوله‌بار: ','Save to collection: ')}${local(destination.title)}`)}">${icon(saved ? 'check' : 'bookmark')}<span>${esc(saved ? tr('ذخیره شده','Saved') : tr('ذخیره','Save'))}</span></button></div></article>`;
}
function openLink(destination, label) {
  return `<a class="destination-open" href="${esc(destination.url)}" target="_blank" rel="noopener noreferrer" data-open="${destination.id}" aria-label="${esc(`${tr('بازکردن ','Open ')}${local(destination.title)}${tr(' در زبانهٔ تازه',' in a new tab')}`)}">${icon('links')}${esc(label || tr('بازکردن مقصد','Open destination'))}</a>`;
}
function renderRealm() {
  const realm = realmById.get(selectedRealm);
  if (!realm) return '';
  const progress = getRealmProgress(state, realm.id, catalog);
  const entries = catalog.destinations.filter((entry) => entry.realmIds.includes(realm.id));
  return `${heading(realm.icon, local(realm.title), local(realm.description), local(realm.tagline))}<div class="route-overview"><span>${esc(tr('ردپای تو در این قلمرو','YOUR FOOTPRINT HERE'))}</span><strong>${number(progress.opened)} / ${number(progress.total)}</strong></div><p class="panel-note">${esc(progress.lit ? tr('این بخش با انتخاب‌های تو روشن شده است.','Your choices have lit this district.') : tr('یکی از مقصدها را باز کن تا مسیر این قلمرو روشن شود.','Open a destination to light this district’s path.'))}</p><div class="destination-list">${entries.map(destinationCard).join('')}</div>`;
}
function renderJourneys() {
  const active = journeyById.get(state.activeJourney);
  let result = heading('route', tr('یک مسیر، سه کشف','One path. Three discoveries.'), tr('از علاقه‌ات شروع کن؛ هر مسیر سه مقصد مرتبط را پیشنهاد می‌دهد. هر جا خواستی از مسیر بیرون بزن.','Start with a curiosity. Each journey connects three destinations. Wander off whenever you like.'));
  if (active) {
    const progress = getJourneyProgress(state, active, catalog);
    result += `<div class="route-overview"><strong>${esc(local(active.title))}</strong>${dots(progress)}</div><p class="panel-note">${esc(local(active.description))}</p><div class="journey-steps">${progress.steps.map((step, index) => {
      const destination = destinationById.get(step.destinationId);
      const saved = state.saved.includes(destination.id);
      return `<article class="journey-step${step.completed ? ' is-done' : ''}${destination.id === progress.nextDestinationId ? ' is-next' : ''}"><span class="step-number">${step.completed ? icon('check') : number(index + 1)}</span><div class="step-body"><span class="section-label">${esc(step.completed ? tr('انتخاب شده','CHOSEN') : destination.id === progress.nextDestinationId ? tr('مقصد بعدی','NEXT STOP') : tr('توقف در مسیر','ON YOUR PATH'))}</span><h3>${esc(local(step.prompt))}</h3><p>${esc(local(step.why))}</p><div class="step-destination"><strong dir="auto">${esc(local(destination.title))}</strong><span>${esc(kindName(destination.kind))}</span></div><div class="destination-actions">${openLink(destination)}<button type="button" class="save-button${saved ? ' is-saved' : ''}" data-action="save" data-id="${destination.id}" aria-pressed="${saved}" aria-label="${esc(`${saved ? tr('حذف از کوله‌بار: ','Remove from collection: ') : tr('ذخیره در کوله‌بار: ','Save to collection: ')}${local(destination.title)}`)}">${icon(saved ? 'check' : 'bookmark')}<span>${esc(saved ? tr('ذخیره شده','Saved') : tr('ذخیره','Save'))}</span></button></div></div></article>`;
    }).join('')}</div>${progress.complete ? `<div class="collection-message">${icon('spark')}<strong>${esc(tr('سه مقصد این مسیر را انتخاب کردی.','You chose all three stops.'))}</strong><p>${esc(tr('مقصدهای مفید را در کوله‌بار نگه دار یا مسیر دیگری را شروع کن.','Save useful destinations to your collection or take another path.'))}</p><button type="button" class="secondary-button" data-action="collection">${icon('bag')}${esc(words[lang].collection)}</button></div>` : ''}<p class="panel-note">${esc(tr('این ردپا انتخابِ لینک را ثبت می‌کند؛ خواندن یا تمام‌کردن محتوا سنجیده نمی‌شود.','Progress records choosing a link, not reading or completing its content.'))}</p>`;
  }
  result += `<div class="section-label">${esc(active ? tr('مسیرت را عوض کن','CHOOSE ANOTHER PATH') : tr('مسیر شروع را انتخاب کن','CHOOSE YOUR STARTING POINT'))}</div><div class="journey-list">${catalog.journeys.map((journey, index) => {
    const progress = getJourneyProgress(state, journey, catalog);
    return `<button type="button" class="journey-card${journey.id === active?.id ? ' is-active' : ''}${progress.complete ? ' is-complete' : ''}" data-action="choose-journey" data-journey="${journey.id}" aria-pressed="${journey.id === active?.id}"><span class="journey-number">${icon(journeyIcon(journey.id))}<small>0${index + 1}</small></span><span><h3>${esc(local(journey.title))}</h3><p>${esc(local(journey.description))}</p><span class="journey-progress">${dots(progress)}<span>${number(progress.completed)} / ${number(progress.total)}</span></span></span></button>`;
  }).join('')}</div>`;
  if (active) result += `<button class="text-button" type="button" data-action="wander">${esc(tr('فعلاً آزادانه می‌گردم','Explore freely for now'))}</button>`;
  return result;
}
function renderDirectory() {
  return `${heading('compass', words[lang].allLinks, tr('همهٔ جهان‌هایی که می‌سازم، یک‌جا. با نام، موضوع یا نوع مقصد جست‌وجو کن.','All the worlds I make, in one place. Search by name, topic or destination type.'))}<label class="search-field">${icon('search')}<span class="sr-only">${esc(tr('جست‌وجوی مقصدها','Search destinations'))}</span><input id="directory-search" type="search" placeholder="${esc(tr('نام پروژه، موضوع یا کانال…','Project, topic or channel…'))}" value="${esc(directoryQuery)}" autocomplete="off" spellcheck="false"></label><div class="filter-list" aria-label="${esc(tr('فیلتر قلمروها','Filter by realm'))}">${[{id:'all',title:{fa:'همه',en:'All'}}, ...catalog.realms].map((realm) => `<button type="button" class="filter-button${directoryFilter === realm.id ? ' is-active' : ''}" data-action="filter" data-realm="${realm.id}" aria-pressed="${directoryFilter === realm.id}">${esc(local(realm.title))}</button>`).join('')}</div><div class="directory-count" id="directory-count" role="status" aria-live="polite"></div><div id="directory-results" class="destination-list"></div>`;
}
function normalizeSearch(value) {
  return value.normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F\u0670\u200C\u200D]/g, '').toLocaleLowerCase().trim();
}
function renderDirectoryResults() {
  const query = normalizeSearch(directoryQuery);
  const entries = catalog.destinations.filter((destination) => {
    if (directoryFilter !== 'all' && !destination.realmIds.includes(directoryFilter)) return false;
    const haystack = normalizeSearch([destination.title.fa,destination.title.en,destination.summary.fa,destination.summary.en,destination.url,kindName(destination.kind),...destination.realmIds.map((id) => local(realmById.get(id).title))].join(' '));
    return query.split(/\s+/).every((word) => haystack.includes(word));
  });
  $('#directory-count').textContent = `${number(entries.length)} ${tr('مقصد','destinations')}`;
  $('#directory-results').innerHTML = entries.length ? entries.map(destinationCard).join('') : `<div class="empty-state">${icon('search')}<h2>${esc(tr('مقصدی پیدا نشد','No destination found'))}</h2><p>${esc(tr('عبارت کوتاه‌تری بنویس یا فیلتر دیگری انتخاب کن.','Try a shorter search or choose a different filter.'))}</p><button class="secondary-button" type="button" data-action="clear-search">${esc(tr('پاک‌کردن جست‌وجو','Clear search'))}</button></div>`;
}
function renderCollection(isShared = false) {
  const ids = isShared ? sharedIds : state.saved;
  let result = heading(isShared ? 'share' : 'bag', isShared ? tr('کوله‌بار یک هم‌مسیر','A fellow traveller’s collection') : tr('چیزهایی برای بردن','Things to take with you'), isShared ? tr('این مجموعه با تو به اشتراک گذاشته شده. مقصدها را ببین و اگر خواستی به کوله‌بار خودت اضافه کن.','This collection was shared with you. Explore it and add it to your own collection if it interests you.') : tr('هرچه به کارت می‌آید اینجا نگه دار؛ از یک ابزار تا ایدهٔ پروژهٔ بعدی.','Keep what speaks to you, from a useful tool to the seed of your next project.'));
  if (isShared && ids.length) {
    const newCount = ids.filter((id) => !state.saved.includes(id)).length;
    result += `<div class="shared-banner"><strong>${number(ids.length)} ${esc(tr('مقصد مشترک','shared destinations'))}</strong><button class="primary-button" type="button" data-action="import-collection" ${newCount ? '' : 'disabled'}>${icon(newCount ? 'bag' : 'check')}${esc(newCount ? tr('افزودن به کوله‌بار من','Add to my collection') : tr('همه در کوله‌بار تو هستند','All are in your collection'))}</button></div>`;
  } else if (sharedIds.length) {
    result += `<button class="secondary-button" type="button" data-action="shared">${icon('share')}${esc(tr('دیدن مجموعهٔ دریافتی','View the shared collection'))}</button>`;
  }
  if (!ids.length) return `${result}<div class="empty-state">${icon('bookmark')}<h2>${esc(tr('جا برای کشف‌های تو','Room for your discoveries'))}</h2><p>${esc(tr('کنار هر مقصد «ذخیره» را بزن. بعد می‌توانی مجموعه‌ات را با یک لینک بفرستی یا دانلود کنی.','Choose Save beside any destination. Then share your collection with a link or download it.'))}</p><button class="primary-button" type="button" data-action="links">${icon('compass')}${esc(tr('پیداکردن اولین مقصد','Find your first destination'))}</button></div>`;
  if (!isShared) result += `<div class="collection-toolbar"><strong>${number(ids.length)} ${esc(tr('مقصد در کوله‌بار','destinations saved'))}</strong><div class="panel-actions"><button type="button" class="secondary-button" data-action="share-collection">${icon('share')}${esc(tr('اشتراک‌گذاری','Share'))}</button><button type="button" class="secondary-button" data-action="download-collection">${icon('download')}${esc(tr('دانلود فهرست','Download list'))}</button></div></div>${shareUrl ? `<div class="share-box"><label for="collection-url">${esc(tr('لینک مجموعهٔ تو','Your collection link'))}</label><input id="collection-url" type="url" dir="ltr" readonly value="${esc(shareUrl)}"><p class="panel-note">${esc(tr('این لینک فقط مقصدهای همین مجموعه را دارد؛ تغییرهای بعدی را دوباره به اشتراک بگذار.','This link contains the current selection. Share again after making changes.'))}</p></div>` : ''}`;
  result += `<div class="destination-list">${ids.map((id) => destinationById.get(id)).filter(Boolean).map(destinationCard).join('')}</div>`;
  if (!isShared) result += `<p class="panel-note">${esc(tr('کوله‌بار روی همین مرورگر می‌ماند. برای نگه‌داشتن آن در جای دیگر، لینک یا فایلش را بردار.','Your collection stays in this browser. Keep its link or file to take it elsewhere.'))}</p>`;
  return result;
}
function renderJournal() { return lore.renderFootprint()+renderLinkJournal(); }
function renderLinkJournal() {
  const progress = getProgressSummary(state, catalog);
  return `${heading('quests', tr('ردپای تو','Your footprint'), tr('نقشه با انتخاب‌های واقعی تو روشن می‌شود. اینجا مسیرهایی را می‌بینی که تا امروز از این اطلس آغاز کرده‌ای.','Your choices light the atlas. This is a record of the paths you have started here.'))}<div class="stats-grid"><div><strong>${number(progress.litRealms)}<small> / ${number(progress.totalRealms)}</small></strong><span>${esc(tr('قلمرو روشن','Districts lit'))}</span></div><div><strong>${number(progress.openedDestinations)}</strong><span>${esc(tr('مقصد انتخاب‌شده','Destinations chosen'))}</span></div><div><strong>${number(progress.savedDestinations)}</strong><span>${esc(tr('مقصد ذخیره‌شده','Destinations saved'))}</span></div><div><strong>${number(progress.completedJourneys)}<small> / ${number(progress.totalJourneys)}</small></strong><span>${esc(tr('مسیر پیموده‌شده','Paths explored'))}</span></div></div><div class="section-label">${esc(tr('نقشهٔ کشف‌ها','YOUR DISCOVERY MAP'))}</div><div class="realm-progress-list">${catalog.realms.map((realm) => { const realmProgress = getRealmProgress(state, realm.id, catalog); return `<button type="button" class="realm-progress-item${realmProgress.lit ? ' is-lit' : ''}" data-action="realm" data-realm="${realm.id}">${icon(realm.icon)}<span><strong>${esc(local(realm.title))}</strong><small>${esc(realmProgress.lit ? tr('مسیر روشن است','Path illuminated') : realmProgress.discovered ? tr('کشف شده؛ مقصدی انتخاب کن','Discovered; choose a destination') : tr('در انتظار کشف','Waiting to be discovered'))}</small></span><span class="progress-dots">${number(realmProgress.opened)} / ${number(realmProgress.total)}</span></button>`; }).join('')}</div><p class="panel-note">${esc(tr('«انتخاب‌شده» یعنی لینک را از این اطلس باز کرده‌ای؛ ما بازشدن صفحهٔ بیرونی، مطالعه یا یادگیری را اندازه نمی‌گیریم.','“Chosen” means you selected its link here. The atlas does not measure whether the external page loaded, was read or learned from.'))}</p>${progress.openedDestinations ? `<div class="section-label">${esc(tr('آخرین انتخاب‌ها','RECENT FIRST CHOICES'))}</div><div class="destination-list">${[...state.opened].reverse().slice(0, 5).map((id) => destinationCard(destinationById.get(id))).join('')}</div>` : `<button class="primary-button" type="button" data-action="journeys">${icon('route')}${esc(tr('اولین مسیرت را انتخاب کن','Choose your first path'))}</button>`}`;
}
function renderArchive() {
  return `${heading('watchtower', tr('فصل قبلی، محفوظ','The previous chapter, preserved'), tr('دهکدهٔ اولیهٔ هادس هنوز اینجاست؛ با ساخت‌وساز، منابع و حال‌وهوای خودش. هر وقت خواستی به آن سر بزن.','The original Hades village is still here, with its building, resources and its own atmosphere. Visit whenever you like.'))}<article class="archive-card"><div class="archive-mark"><img src="./hades-mark.png" alt=""></div><span class="section-label" lang="en">HADES REALM / VILLAGE V2</span><h2>${esc(tr('دهکدهٔ جهان زیرین','The underworld village'))}</h2><p>${esc(tr('نسخهٔ پیشین جداگانه نگه‌داری می‌شود. پیشرفت آن از این اطلس مستقل است.','The previous version lives in a separate archive. Its progress is independent of this atlas.'))}</p><div class="panel-actions"><a class="primary-button" href="./archive/village-v2/" target="_blank" rel="noopener noreferrer">${icon('citadel')}${esc(tr('بازی نسخهٔ قبلی','Play the original village'))}</a><a class="secondary-button" href="./archive/HadesRealm-Village-v2-backup.zip" download>${icon('download')}${esc(tr('دانلود بک‌آپ کامل','Download complete backup'))}</a></div></article><p class="panel-note">${esc(tr('بک‌آپ شامل کد و فایل‌های اجرایی اصلی نسخهٔ دوم است. آرشیوشده در ۷ آذر ۱۴۰۵.','The backup includes the original source and playable build of version 2. Archived 28 November 2026.'))}</p>`;
}
function renderHelp() {
  return `${heading('help', tr('نقشه‌ای که با تو زنده می‌شود','An atlas that comes alive with you'), tr('از یک کنجکاوی شروع کن؛ مقصدهای مفیدت را پیدا کن و همراه ببر.','Start with a curiosity. Find useful destinations and take them with you.'))}<ol class="help-list"><li><strong>${esc(tr('از سطح به ژرفا برو','Travel between levels'))}</strong><p>${esc(tr('«طبقات و گذرگاه‌ها» پنج مسیر را باز می‌کند. دهانه، برش طبقات و داخل گذرگاه سه نمای مستقل‌اند. با نوار پیشرفت، ایستگاه بعد یا پخش حرکت جلو برو؛ تغییر جهت، جای فعلی را حفظ می‌کند. نقشهٔ بزرگ نیز فیلتر طبقه و پیش‌نمایش اختلاف ارتفاع دارد.', 'Levels & passages opens five routes. Entrance, section and inside are separate views. Follow the slider, next stop or playback; reversing preserves your physical position. The full atlas also has level filters and elevation previews.'))}</p><button class="text-button" type="button" data-action="passages">${icon('gates')}${esc(tr('طبقات و گذرگاه‌ها','Levels & passages'))}</button></li><li><strong>${esc(tr('فصل‌های جهان را بگرد','Explore the world’s chapters'))}</strong><p>${esc(tr('از اطلس، یکی از فصل‌های «سایه‌ها»، «ژرفا و نیک‌بختی» یا «حافظه، رؤیا و مرزها» را شروع کن. هر مکان سه نمای نام‌دار دارد. با نامِ مکان قبل و بعد پیش برو، یا «مسیر فصل» را باز کن و هر ایستگاه را مستقیم انتخاب کن. اطلس، آخرین مکان و نمایت را برای ادامهٔ سفر نگه می‌دارد. «روایت و منابع» دانشنامه را باز می‌کند.','Begin The Shades, Depths & the Blessed, or Memory, Dreams & Boundaries from the atlas. Each place has three named views. Follow the previous and next place, or open Chapter route and choose any stop directly. The atlas remembers your last place and view so you can continue. Story & sources opens the codex.'))}</p></li><li><strong>${esc(tr('افسانه را ببین','Step into a myth'))}</strong><p>${esc(tr('از «افسانه‌ها» روایت دلخواهت را انتخاب کن. هر روایت سه قاب دوربین و لحظه‌های داستانی مستقل دارد. قاب دوربین را مستقل از لحظه عوض کن؛ با لحظهٔ قبل و بعد، کنش و پیامد را ببین. «روایت و منابع» شواهد و مقصدهای مرتبط را باز می‌کند. خروج و توقف حرکت همیشه در دسترس‌اند.','Choose a story from Myths. Each has three camera views and independent story moments. Change the camera without restarting time; use previous and next moments to follow action and consequence. Story & sources opens evidence and related destinations. You can leave or pause movement at any time.'))}</p></li><li><strong>${esc(tr('کشف کن','Explore'))}</strong><p>${esc(tr('روی یک مکان بزن تا به آن سفر کنی. با «روایت این مکان» شخصیت‌ها و منابعش را بخوان. سفر نخست از آستانه، آکرون، سربروس و دادگاه می‌گذرد.','Select a place to travel there. Choose Read its story for the inhabitants and sources. The first journey crosses the threshold, Acheron, Cerberus’s gate and the court.'))}</p></li><li><strong>${esc(tr('مسیر را روشن کن','Light a path'))}</strong><p>${esc(tr('در دوراهی، مسیر الهام، ساختن یا یادگیری را انتخاب کن. هر مسیر سه مقصد واقعی دارد. ردپای مکان‌ها، انتخاب لینک‌ها و ذخیره‌های کوله‌بار جدا ثبت می‌شوند؛ هیچ لینکی به پایان بازی وابسته نیست.','At the crossroads, choose inspiration, making or learning. Each path offers three real destinations. Place visits, link selections and saved items have separate records; every link is available from the start.'))}</p></li><li><strong>${esc(tr('با خودت ببر','Take it with you'))}</strong><p>${esc(tr('مقصدهای دلخواهت را ذخیره کن. کوله‌بار را با لینک به اشتراک بگذار یا به شکل فایل Markdown دانلود کن.','Save destinations you like. Share your collection with a link or download a Markdown list.'))}</p></li></ol><div class="section-label">${esc(tr('حرکت در نقشه','MOVING AROUND'))}</div><p>${esc(tr('تصویر را بکش تا در جهان جابه‌جا شوی؛ اسکرول یا دو انگشت برای نزدیک‌شدن. در حالت «زاویهٔ ثابت»، چرخش قفل است و جابه‌جایی و زوم آزاد می‌مانند؛ «چرخش آزاد» قفل را باز می‌کند. «نقشهٔ بزرگ» را برای زوم، جست‌وجو، فیلتر و دیدن مسیر فصل‌ها باز کن. انتخاب نشانه، پیش‌نمایش را نشان می‌دهد؛ با «سفر به این مکان» وارد محیط شو و «روایت این مکان» را برای خواندن منابع بزن. دکمهٔ توقف، حرکت محیط را متوقف می‌کند.','Drag to travel; scroll or pinch to draw closer. Locked angle keeps rotation fixed while pan and zoom remain available. Switch to Orbit to rotate. Open the full atlas to zoom, search, filter and see chapter routes. Select a marker to preview it, choose Travel to this place to enter, then choose Read its story for the sources. Pause stops ambient motion.'))}</p><p class="panel-note">${esc(tr('G: نقشهٔ بزرگ · ۱ تا ۹: سفر به قلمرو · کلیدهای جهت یا WASD: جابه‌جایی · + و −: زوم · M: افسانه‌ها · K: دانشنامه · J: مسیرها · C: کوله‌بار · L یا /: جست‌وجو · R: نمای جهان · Esc: بستن','G: full atlas · 1–9: travel · Arrow keys / WASD: move · + / −: zoom · M: myths · K: codex · J: journeys · C: collection · L or /: search · R: overview · Esc: close'))}</p><div class="section-label">${esc(tr('ردپای تو کجا می‌ماند؟','WHERE YOUR FOOTPRINT LIVES'))}</div><p>${esc(tr('پیشرفت و کوله‌بار فقط در مرورگر تو ذخیره می‌شوند. با پاک‌کردن داده‌های مرورگر از بین می‌روند. هیچ حساب یا ردیابی‌ای لازم نیست.','Progress and collections are saved only in your browser. Clearing browser data removes them. No account or tracking is involved.'))}</p><button class="secondary-button" type="button" data-action="archive">${icon('watchtower')}${esc(tr('آرشیو و بک‌آپ نسخهٔ قبلی','Original village & backup'))}</button><div class="reset-box">${resetPending ? `<div class="confirm-reset"><strong>${esc(tr('ردپا و کوله‌بار این اطلس پاک شود؟','Clear this atlas’s footprint and collection?'))}</strong><p>${esc(tr('فقط ذخیره‌های همین مرورگر پاک می‌شوند. بک‌آپ دهکده تغییری نمی‌کند.','This clears the atlas’s data in this browser. The archived village is unaffected.'))}</p><div class="panel-actions"><button class="secondary-button" type="button" data-action="cancel-reset">${esc(tr('انصراف','Cancel'))}</button><button class="primary-button" type="button" data-action="confirm-reset">${esc(tr('بله، پاک کن','Yes, clear it'))}</button></div></div>` : `<button class="text-button" type="button" data-action="ask-reset">${icon('reset')}${esc(tr('شروع دوبارهٔ ردپا','Reset my footprint'))}</button>`}</div>`;
}
function focusKey(element) {
  if (!element || !$('#detail-panel').contains(element)) return null;
  if (element.id) return { id:element.id, start:element.selectionStart, end:element.selectionEnd };
  const target = element.closest('[data-action],[data-open]');
  return target ? { action:target.dataset.action, open:target.dataset.open, idValue:target.dataset.id, realm:target.dataset.realm, journey:target.dataset.journey,category:target.dataset.category,kind:target.dataset.kind,region:target.dataset.region,myth:target.dataset.myth,chapter:target.dataset.chapter } : null;
}
function restoreFocus(key) {
  if (!key) return;
  const target = key.id ? document.getElementById(key.id) : $$('#panel-body [data-action],#panel-body [data-open]').find((element) => element.dataset.action === key.action && element.dataset.open === key.open && element.dataset.id === key.idValue && element.dataset.realm === key.realm && element.dataset.journey === key.journey && element.dataset.category === key.category && element.dataset.kind === key.kind && element.dataset.region === key.region && element.dataset.myth === key.myth && element.dataset.chapter === key.chapter);
  if (target) {
    target.focus({ preventScroll:true });
    if (key.start != null && ['search','text'].includes(target.type)) target.setSelectionRange(key.start, key.end);
  } else $('#detail-panel').focus({ preventScroll:true });
}
function renderPanel(fresh = false) {
  if (!panelMode) return;
  const element = $('#detail-panel');
  const previousFocus = fresh ? null : focusKey(document.activeElement);
  const scroll = fresh ? 0 : element.scrollTop;
  const renderers = { passages:()=>passageExperience.renderCatalogue(),'passage-study':()=>passageExperience.renderStudy(selectedPassage),myths:()=>mythExperience.renderCatalogue(),'myth-study':()=>mythExperience.renderStudy(selectedMyth),myth:()=>lore.renderEntry(loreSelection),codex:()=>lore.renderCodex(),realm:renderRealm, journeys:renderJourneys, links:renderDirectory, collection:() => renderCollection(), shared:() => renderCollection(true), journal:renderJournal, archive:renderArchive, help:renderHelp };
  $('#panel-body').innerHTML = renderers[panelMode]?.() || '';
  $('#panel-overline').textContent = `HADES / ${panelMode === 'realm' ? selectedRealm.toUpperCase() : panelMode === 'myth-study' ? 'MYTHS' : panelMode.toUpperCase()}`;
  if (panelMode === 'links') renderDirectoryResults();
  element.scrollTop = scroll;
  restoreFocus(previousFocus);
}
function showPanel(mode, realmId) {
  if(passageExperience.getState())scene?.playPassage?.(false);
  const firstOpening = !panelMode;
  if (firstOpening) lastFocus = document.activeElement;
  if (mode !== 'help') resetPending = false;
  panelMode = mode;
  document.body.dataset.panel = mode;
  selectedRealm = mode === 'realm' ? realmId : null;
  $('#detail-panel').hidden = false;
  $('#intro-card').inert = true;
  document.body.classList.add('panel-open');
  scene?.select(mode==='myth'&&loreSelection.kind==='regions' ? mapPlaceForRegion(loreSelection.id)?.id || null : null);
  renderPanel(true); updateDock(); updateLabels();
  $('#detail-panel').focus({ preventScroll:true });
  if (mode === 'realm') void change((draft) => discoverRealm(draft, realmId, catalog));
}
function closePanel() {
  if (!panelMode) return;
  panelMode = null; selectedRealm = null; resetPending = false;
  delete document.body.dataset.panel;
  $('#detail-panel').hidden = true;
  $('#intro-card').inert = false;
  document.body.classList.remove('panel-open');
  scene?.select(null); updateDock(); updateLabels();
  if (lastFocus?.isConnected && lastFocus !== document.body && lastFocus !== document.documentElement && !lastFocus.closest('[inert],[hidden]')) lastFocus.focus({ preventScroll:true });
  else $('#nav-world').focus({ preventScroll:true });
}
function updateDock() {
  const section=['passages','passage-study'].includes(panelMode)?'world':panelMode==='myth'?'codex':panelMode==='myth-study'?'myths':panelMode==='shared'?'collection':panelMode || (mythExperience.getState()?'myths':'world');
  $$('.dock-button').forEach((button) => {
    const active = button.dataset.section === section;
    button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
  });
}
function labelInfo(id) {
  const place=WORLD_PLACES.find(item=>item.id===id);
  return {title:local(place.title),symbol:place.icon,planned:place.status!=='ready'};
}
function makeLabels() {
  for (const place of WORLD_PLACES) {
    const button=document.createElement('button');
    button.type='button';button.className='landmark-label';button.dataset.landmark=place.id;
    button.addEventListener('click',()=>selectLandmark(place.id));
    $('#landmark-labels').append(button);labels.set(place.id,button);
  }
  for (const episode of MYTH_EPISODES) {
    const button=document.createElement('button');
    button.type='button';button.className='landmark-label myth-landmark';button.hidden=true;
    button.addEventListener('click',()=>startMyth(episode.id));
    $('#landmark-labels').append(button);mythLabels.set('myth:'+episode.id,button);
  }
  updateLabels();
}
function updateLabels() {
  for (const [id,button] of labels) {
    const info=labelInfo(id), selected=panelMode==='myth'&&mapPlaceForRegion(loreSelection.id)?.id===id;
    button.innerHTML='<span class="label-icon">'+icon(info.symbol)+'</span><span class="label-text">'+esc(info.title)+(info.planned?'<small>'+esc(tr('به‌زودی','Coming soon'))+'</small>':'')+'</span><span class="label-dot" aria-hidden="true"></span>';
    button.title=info.title+(info.planned?tr('؛ اطلاعات آماده، محیط تفصیلی به‌زودی','; lore available, detailed environment coming soon'):'');
    button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(selected));
    button.classList.toggle('is-lit',visitedPlaces.has(id));button.classList.toggle('is-selected',selected);button.classList.toggle('is-planned',info.planned);
  }
  for (const episode of MYTH_EPISODES) {
    const button=mythLabels.get('myth:'+episode.id); if(!button)continue;
    button.innerHTML='<span class="label-icon">'+icon(MYTH_BRIDGES[episode.id].icon)+'</span><span class="label-text">'+esc(local(episode.title))+'</span>';
    button.title=tr('تماشای افسانه: ','Explore the myth: ')+local(episode.title);
    button.setAttribute('aria-label',button.title);
  }
  scheduleLabelLayout();
}
function startMyth(id,chapter=0) {
  if(!mythEpisode(id))return;
  closePanel();selectedMyth=id;introMinimized=true;renderIntro();
  if(!mythExperience.start(id,chapter))toast(tr('صحنه هنوز در حال بازشدن است؛ چند لحظهٔ دیگر دوباره انتخاب کن.','The world is still opening. Choose the story again in a moment.'));
  else $('#myth-player [aria-current="step"]')?.focus({preventScroll:true});
}
function startPassage(id,mode='section') {
  if(!getPassage(id))return false;
  closePanel();selectedPassage=id;introMinimized=true;renderIntro();
  if(!scene)return sceneNavigation.passage(id,{mode});
  const started=passageExperience.start(id,mode);
  if(started)$('#passage-player [data-passage-mode][aria-pressed="true"]')?.focus({preventScroll:true});
  return started;
}
function travelToPlace(id,index) {
  if (!worldIDs.has(id)) return false;
  closePanel();
  sceneNavigation.travel(id,index);
  // Show the user's current choice while loading, but save it only after the
  // renderer applies that exact view and emits its normal onViewChange event.
  if(!scene) showCameraView(id,index);
  introMinimized=true;
  renderIntro();
  if(placeExperience.getState()) $('#place-explorer [aria-current="step"]')?.focus({preventScroll:true});
  else $('#world-canvas').focus({preventScroll:true});
  return true;
}
function resetWorldCamera() {sceneNavigation.overview();if(!scene)showCameraView(null);}
function selectLandmark(id) {
  if(id?.startsWith('myth:')){startMyth(id.slice(5));return;}
  if (focusedPlace===id) showLoreEntry('regions',id);
  else travelToPlace(id);
}
function syncScene() { scene?.setVisited?.([...visitedPlaces]); }
function renderState() {
  const summary = getProgressSummary(state,catalog);
  $('#progress-count').textContent=tr(number(visitedPlaces.size)+' / '+number(WORLD_PLACES.length)+' مکان بازشده',visitedPlaces.size+' / '+WORLD_PLACES.length+' places opened');
  $('#progress-button').setAttribute('aria-label',tr('ردپای تو در جهان و مقصدها','Your footprint across the world and links'));
  $('.progress-orbit').style.setProperty('--progress',(visitedPlaces.size/WORLD_PLACES.length*360)+'deg');
  $('#collection-badge').textContent = number(summary.savedDestinations);
  $('#collection-badge').hidden = !summary.savedDestinations;
  renderIntro(); updateLabels(); syncScene(); renderPanel(); updateDock();
}
function renderMotionControl() {
  const button = $('#motion-toggle');
  button.innerHTML = icon(ambientMotion ? 'pause' : 'play');
  const label = ambientMotion ? tr('توقف حرکت‌های محیط','Pause ambient motion') : tr('پخش حرکت‌های محیط','Play ambient motion');
  button.setAttribute('aria-label', label); button.title = label;
  button.dataset.playing = String(ambientMotion);
}
function setAmbientMotion(enabled) {
  ambientMotion=typeof enabled==='boolean'?enabled:!ambientMotion;
  preferences.motion=ambientMotion;persistPreferences();scene?.setMotion(ambientMotion);renderMotionControl();
}
function renderNavigationMode() {
  const orbit=navigationMode==='orbit';
  const button=$('#navigation-mode');
  button.innerHTML=icon(orbit?'compass':'route')+'<span>'+esc(orbit?tr('چرخش آزاد','Orbit'):tr('زاویهٔ ثابت','Locked angle'))+'</span>';
  button.setAttribute('aria-pressed',String(orbit));
  button.setAttribute('aria-label',orbit?tr('دوربین آزاد؛ قفل‌کردن زاویه و حفظ جابه‌جایی','Orbit mode; lock the angle while keeping pan and zoom'):tr('زاویهٔ دوربین قفل است؛ آزادکردن چرخش','Camera angle locked; unlock orbit'));
  button.title=button.getAttribute('aria-label');
  $('#scene-hint').textContent=orbit?tr('بکش تا بچرخد · اسکرول برای نزدیک‌شدن','Drag to orbit · Scroll to draw closer'):words[lang].sceneHint;
}
function renderLanguage() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.title=tr('Hades Realm · جهان زیرین','Hades Realm · The Underworld');
  $('.hud-header').setAttribute('aria-label',tr('اطلس هادس','Hades atlas'));
  $('.camera-tools').setAttribute('aria-label',tr('کنترل دوربین','Camera controls'));
  $('.dock-nav').setAttribute('aria-label',tr('منوی اطلس','Atlas navigation'));
  $$('[data-i]').forEach((element) => { if (words[lang][element.dataset.i]) element.textContent = words[lang][element.dataset.i]; });
  $('#language').textContent = lang === 'fa' ? 'EN' : 'فا';
  $('#language').setAttribute('aria-label', tr('Switch to English','تغییر زبان به فارسی'));
  $('#sound-toggle').innerHTML = icon(sound ? 'sound' : 'mute');
  $('#sound-toggle').setAttribute('aria-label', sound ? tr('خاموش‌کردن صدا','Turn sound off') : tr('فعال‌سازی صدا','Turn sound on'));
  $('#sound-toggle').setAttribute('aria-pressed',String(sound));
  renderMotionControl();
  renderNavigationMode();
  worldNavigation.render();
  mythExperience.render();
  passageExperience.render();
  $('#help').innerHTML = icon('help'); $('#help').setAttribute('aria-label',tr('راهنمای اطلس','Atlas guide'));
  $('#close-panel').innerHTML = icon('close'); $('#close-panel').setAttribute('aria-label',tr('بستن','Close'));
  for (const [id,symbol,fa,en] of [['zoom-in','plus','بزرگ‌نمایی','Zoom in'],['zoom-out','minus','کوچک‌نمایی','Zoom out'],['reset-camera','compass','بازگشت دوربین','Reset camera']]) { $(`#${id}`).innerHTML = icon(symbol); $(`#${id}`).setAttribute('aria-label',tr(fa,en)); }
  for (const [id,symbol] of [['world','compass'],['myths','theatre'],['codex','book'],['journeys','route'],['collection','bag'],['links','search']]) $(`#nav-${id} .dock-icon`).innerHTML = icon(symbol);
  showCameraView(focusedPlace);
  $('#archive-icon').innerHTML = icon('watchtower');
  $('#loading-links').textContent = words[lang].allLinks;
  $('#loading p').textContent = tr('نقشهٔ جهان در حال بازشدن است…','Opening the atlas…');
  $('.skip-link').textContent = tr('رفتن به فهرست مقصدها','Skip to the destination directory');
  $('#world-canvas').setAttribute('aria-label',tr('اطلس سه‌بعدی هادس؛ دکمه‌های روی نقشه یا فهرست مقصدها را انتخاب کنید.','Hades 3D atlas. Select a landmark label or use the destination directory.'));
  $('#intro-card').setAttribute('aria-label',tr('آغاز سفر','Start a journey'));
  renderState();
  // Language can move a HUD rectangle without resizing it (RTL/LTR).
  scene?.refitRegion?.();
  scene?.refitMyth?.();
}
async function recordOpen(id) {
  const currentJourney = journeyById.get(state.activeJourney);
  const wasComplete = currentJourney ? getJourneyProgress(state,currentJourney,catalog).complete : false;
  const result = await change((draft) => openDestination(draft,id,catalog));
  if (!result.ok || !result.firstOpen) return;
  chime();
  if (currentJourney && !wasComplete && getJourneyProgress(state,currentJourney,catalog).complete) toast(tr('سه مقصد این مسیر را انتخاب کردی. کشف‌های مفیدت را نگه دار.','You chose all three stops. Keep your useful discoveries.'));
  else toast(tr('این مقصد در ردپای تو ثبت شد.','This destination was recorded in your footprint.'));
}
async function shareCollection() {
  const hash = encodeCollection(state.saved,catalog);
  if (!hash) return;
  shareUrl = PUBLIC_URL + hash;
  renderPanel();
  try { await navigator.clipboard.writeText(shareUrl); toast(tr('لینک این مجموعه کپی شد.','Collection link copied.')); }
  catch { $('#collection-url')?.focus(); $('#collection-url')?.select(); toast(tr('لینک آماده است؛ آن را از کادر کپی کن.','Your link is ready. Copy it from the field.')); }
}
function downloadCollection() {
  if (!state.saved.length) return;
  const lines = ['# Hades Realm · '+tr('کوله‌بار من','My collection'),'',PUBLIC_URL,'',...state.saved.map((id) => { const destination = destinationById.get(id); return `- [${local(destination.title).replace(/[\[\]]/g,'')}](${destination.url})\n  ${local(destination.summary)}`; }),'','---',tr('مجموعه‌ای از مقصدهای عمومی هادس؛ انتخاب‌شده توسط بازدیدکننده.','A visitor’s selection of public Hades destinations.'),''];
  const blob = new Blob([lines.join('\n')], {type:'text/markdown;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = 'HadesRealm-my-collection.md';
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(tr('فهرست مجموعه برای دانلود آماده شد.','Your collection list is ready to download.'));
}
async function action(name, target) {
  if (['passages','myths','codex','journeys','collection','shared','links','journal','archive','help'].includes(name)) { showPanel(name); return; }
  if(name==='passage-start'){startPassage(target.dataset.passage,target.dataset.passageMode||'section');return;}
  if(name==='passage-study'){selectedPassage=target.dataset.passage;showPanel('passage-study');return;}
  if(name==='myth-start'){startMyth(target.dataset.myth,Number(target.dataset.chapter)||0);return;}
  if(name==='lore-entry'){showLoreEntry(target.dataset.kind,target.dataset.id);return;}
  if(name==='world-overview'){closePanel();resetWorldCamera();$('#world-canvas').focus({preventScroll:true});return;}
  if(name==='world-start'){travelToPlace(target.dataset.region);return;}
  if(name==='chapter-resume'){const chapter=target.dataset.chapter;if(Object.hasOwn(CHAPTER_ROUTES,chapter)){const bookmark=chapterBookmarks.get(chapter);travelToPlace(bookmark?.regionId || CHAPTER_ROUTES[chapter][0],bookmark?.index);}return;}
  if(name==='focus-region'){travelToPlace(target.dataset.region);return;}
  if(name==='intro-minimize'||name==='intro-expand'){introMinimized=name==='intro-minimize';renderIntro();$('#intro-card button')?.focus({preventScroll:true});return;}
  if(name==='codex-category'){lore.setCategory(target.dataset.category);renderPanel();return;}
  if (name === 'realm') { showPanel('realm',target.dataset.realm); return; }
  if (name === 'choose-journey') {
    const result = await change((draft) => chooseJourney(draft,target.dataset.journey,catalog));
    if (result.ok) { showPanel('journeys'); chime(); }
  } else if (name === 'wander') {
    await change((draft) => chooseJourney(draft,null,catalog)); closePanel();
  } else if (name === 'save') {
    shareUrl = '';
    const result = await change((draft) => toggleSaved(draft,target.dataset.id,catalog));
    if (result.ok) { if (result.saved) chime(); toast(result.saved ? tr('به کوله‌بارت اضافه شد.','Added to your collection.') : tr('از کوله‌بار برداشته شد.','Removed from your collection.')); }
  } else if (name === 'filter') {
    directoryFilter = target.dataset.realm; renderPanel();
  } else if (name === 'clear-search') {
    directoryQuery = ''; directoryFilter = 'all'; renderPanel(); $('#directory-search')?.focus();
  } else if (name === 'share-collection') await shareCollection();
  else if (name === 'download-collection') downloadCollection();
  else if (name === 'import-collection') {
    shareUrl = '';
    const result = await change((draft) => mergeCollection(draft,sharedIds,catalog));
    if (result.ok) { toast(tr(`${number(result.addedIds.length)} مقصد به کوله‌بارت اضافه شد.`,`${result.addedIds.length} destinations added to your collection.`)); showPanel('collection'); chime(); }
  } else if (name === 'ask-reset' || name === 'cancel-reset') { resetPending = name === 'ask-reset'; renderPanel(); if(resetPending) $('[data-action="cancel-reset"]')?.focus(); }
  else if (name === 'confirm-reset' && resetPending) {
    try { await store.reset(); visitedPlaces=new Set();try{localStorage.removeItem(WORLD_KEY);}catch{} chapterBookmarks.clear();worldNavigation.updateBookmarks();renderState(); shareUrl = ''; resetPending = false; renderPanel(); toast(tr('ردپای اطلس پاک شد؛ یک شروع تازه.','Atlas progress cleared. A fresh start.')); }
    catch { toast(tr('ذخیره‌ها پاک نشدند؛ دوباره امتحان کن.','Could not clear progress. Please try again.')); }
  }
}
function readSharedHash() {
  sharedIds = [];
  if (!location.hash.startsWith('#collection=')) {
    if (panelMode === 'shared') closePanel();
    else if (panelMode === 'collection') renderPanel();
    return;
  }
  const decoded = decodeCollection(location.hash,catalog);
  if (!decoded.ok || !decoded.ids.length) {
    if (panelMode === 'shared') showPanel('collection');
    else if (panelMode === 'collection') renderPanel();
    toast(tr('این لینک مجموعه معتبر نیست. مقصدها را از فهرست پیدا کن.','This collection link is invalid. Explore the destination directory instead.'));
    return;
  }
  sharedIds = decoded.ids; showPanel('shared');
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-open]');
  if (link) { void recordOpen(link.dataset.open); return; }
  const button = event.target.closest('[data-action]');
  if (button && !button.disabled) void action(button.dataset.action,button);
});
document.addEventListener('auxclick', (event) => { const link = event.target.closest('a[data-open]'); if (event.button === 1 && link) void recordOpen(link.dataset.open); });
document.addEventListener('input',(event)=>{if(event.target.id==='codex-search'){lore.setQuery(event.target.value);$('#codex-results').innerHTML=lore.renderResults();}});
document.addEventListener('input', (event) => { if (event.target.id === 'directory-search') { directoryQuery = event.target.value; renderDirectoryResults(); } });
$('#nav-world').addEventListener('click',()=>{closePanel();resetWorldCamera();});
$('#view-overview').addEventListener('click',()=>{closePanel();resetWorldCamera();});
$('#view-lore').addEventListener('click',()=>{if(focusedPlace)showLoreEntry('regions',focusedPlace);});
for (const mode of ['myths','codex','journeys','collection','links']) $(`#nav-${mode}`).addEventListener('click',() => showPanel(mode));
$('#progress-button').addEventListener('click',() => showPanel('journal'));
$('#archive-shortcut').addEventListener('click',() => showPanel('archive'));
$('#help').addEventListener('click',() => showPanel('help'));
$('#close-panel').addEventListener('click',closePanel);
$('#language').addEventListener('click',() => { lang = lang === 'fa' ? 'en' : 'fa'; persistPreferences(); renderLanguage(); });
$('#sound-toggle').addEventListener('click',async () => {
  if (sound) { sound = false; renderLanguage(); return; }
  try { const AudioClass = window.AudioContext || window.webkitAudioContext; audioContext ||= new AudioClass(); await audioContext.resume(); sound = true; renderLanguage(); chime(); }
  catch { sound = false; toast(tr('صدا در این مرورگر در دسترس نیست.','Sound is unavailable in this browser.')); }
});
$('#motion-toggle').addEventListener('click',() => setAmbientMotion(!ambientMotion));
$('#zoom-in').addEventListener('click',() => scene?.zoom(1));
$('#zoom-out').addEventListener('click',() => scene?.zoom(-1));
$('#reset-camera').addEventListener('click',resetWorldCamera);
$('#navigation-mode').addEventListener('click',()=>{navigationMode=navigationMode==='pan'?'orbit':'pan';scene?.setNavigationMode?.(navigationMode);renderNavigationMode();});
$('#loading-links').addEventListener('click',() => { $('#loading').hidden = true; showPanel('links'); });
$('.skip-link').addEventListener('click',(event) => { event.preventDefault(); showPanel('links'); $('#directory-search')?.focus(); });
document.addEventListener('keydown',(event) => {
  if(event.defaultPrevented || worldNavigation.isAtlasOpen() || event.target.closest('#world-navigation')) return;
  if (event.key === 'Escape' && panelMode) { event.preventDefault(); closePanel(); return; }
  if (event.key === 'Escape' && mythExperience.getState()) { event.preventDefault(); mythExperience.exit(); return; }
  if (event.key === 'Escape' && passageExperience.getState()) { event.preventDefault(); passageExperience.exit(); return; }
  if (event.key === 'Escape' && focusedPlace) { event.preventDefault(); resetWorldCamera(); return; }
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if(key==='g'){event.preventDefault();worldNavigation.openAtlas(document.activeElement);return;}
  if (/^[1-9]$/.test(key)) {event.preventDefault();selectLandmark(WORLD_PLACES[Number(key)-1].id);}
  else if (['m','j','c','l','h','k','/'].includes(key)) { event.preventDefault(); showPanel({m:'myths',j:'journeys',c:'collection',l:'links',h:'help',k:'codex','/':'links'}[key]); if (key === 'l' || key === '/') $('#directory-search')?.focus(); }
  else if (key === 'r') { event.preventDefault(); resetWorldCamera(); }
  else if (!panelMode && ['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(key)) {
    event.preventDefault();
    const direction={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]}[key];
    scene?.pan?.(...direction);
  } else if (!panelMode && ['+','=','-'].includes(key)) { event.preventDefault();scene?.zoom(key==='-'?-1:1); }
});
function syncWorldVisits(event){if(event.key===WORLD_KEY || event.key===null){visitedPlaces=readWorldVisits();renderState();}if(event.key===CHAPTER_BOOKMARK_KEY || event.key===null){chapterBookmarks.refresh();worldNavigation.updateBookmarks();}}
window.addEventListener('storage',syncWorldVisits);
window.addEventListener('hashchange',readSharedHash);
document.addEventListener('visibilitychange',() => scene?.setPaused(document.hidden||worldNavigation.isAtlasOpen()));
window.addEventListener('pagehide',(event) => {
  if (event.persisted) { scene?.setPaused(true); return; }
  destroyed = true; sceneNavigation.dispose();window.removeEventListener('storage',syncWorldVisits);labelLayoutObserver.disconnect();cancelAnimationFrame(labelLayoutFrame);store.destroy(); scene?.destroy();mythExperience.destroy();passageExperience.destroy();placeExperience.destroy();worldNavigation.destroy(); clearTimeout(toastTimer); void audioContext?.close();
});
window.addEventListener('pageshow',(event) => { if (event.persisted) scene?.setPaused(document.hidden||worldNavigation.isAtlasOpen()); });

makeLabels(); renderLanguage(); readSharedHash();
const loadTimeout = setTimeout(() => { $('#loading').hidden = true; },12000);
function renderFailed(error) { if (error) console.error('Hades Realm could not render its scene:',error); $('#loading').hidden = true; $('#render-notice').hidden = false; $('#landmark-labels').hidden = true; $('#river-caption').hidden = true; clearTimeout(loadTimeout); }
import('./underworld-scene.js').then(({ createUnderworldScene }) => {
  if (destroyed) return;
  scene = createUnderworldScene({onViewChange:(id,index)=>showCameraView(id,index,true),onCameraChange:state=>{worldNavigation.updateCamera(state);if(state.view!=='myth'&&mythExperience.getState())mythExperience.stop();if(state.view!=='passage'&&passageExperience.getState())passageExperience.stop();},onMythNarrativeChange:state=>mythExperience.updateNarrative?.(state),onPassageChange:state=>passageExperience.update(state), canvas:$('#world-canvas'), motion:preferences.motion, onMotionChange:(enabled) => { ambientMotion = enabled; renderMotionControl(); }, onSelect:selectLandmark, onHover:(id) => { for (const [key,element] of [...labels,...mythLabels]) element.classList.toggle('is-hovered',key === id); }, onReady:(info) => { $('#loading').hidden = true;clearTimeout(loadTimeout);worldNavigation.setPopulation(info?.population?.total || 0); }, onError:renderFailed, onLabels:(positions) => {
    positionLabels(positions);
  } });
  syncScene();
  if(panelMode==='myth'&&loreSelection.kind==='regions') scene.select(mapPlaceForRegion(loreSelection.id)?.id || null);
  scene.setPaused(document.hidden||worldNavigation.isAtlasOpen());
  sceneNavigation.connect(scene);
}).catch(renderFailed);
