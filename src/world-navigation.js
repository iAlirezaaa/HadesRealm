import { WORLD_PLACES } from './world-plan.js';
import { REGIONS, WORLD_BOUNDS } from './world-layout.js';
import { MYTH_EPISODES } from './myth-episodes.js';
import { CHAPTER_ROUTES } from './chapter-bookmarks.js';
import { EXPLORATION_CHAPTERS } from './region-explorations.js';
import { searchAtlasPlaces } from './atlas-search.js';
import { atlasProjection } from './world-geography.js';
import { atlasTerrainMarkup } from './atlas-terrain.js';
import { createAtlasExplorer } from './atlas-explorer.js';

// A navigation aid for this designed geography, not a second renderer or an
// ancient-map claim. Camera updates only move the small marker in the SVG.
export function createWorldNavigation({ element, tr, local, esc, number, icon, onTravel, onRead, onPassage, onOverview, onAtlasOpenChange, getBookmark = () => null, getVisited = () => new Set() }) {
  let expanded = !window.matchMedia('(max-width: 900px)').matches;
  let focused = null, population = 0, cameraState = null, query = '';
  const layers={water:true,roads:true,relief:true};
  const width=240,height=210,margin=12;
  const {x,y,scale}=atlasProjection(WORLD_BOUNDS,width,height,margin);
  const explorer = createAtlasExplorer({ tr, local, esc, number, icon, onTravel, onRead, onPassage, onOverview, getBookmark, getVisited, onOpenChange:onAtlasOpenChange, onClearFilters:clearCompactSearch });
  const layerButton=(key,label)=>`<button type="button" class="atlas-layer" data-atlas-layer="${key}" aria-pressed="${layers[key]}">${esc(label)}</button>`;
  function elevationText(){const r=REGIONS[focused];return r?tr('تراز مرجع: ','Reference elevation: ')+number(r.y)+' '+tr('واحد','units'):tr('شمال بالا · مقیاس افقی یکسان','North up · equal horizontal scale');}

  function chapterButton(chapter) {
    const bookmark=getBookmark(chapter),definition=EXPLORATION_CHAPTERS[chapter],title=local(definition.title);
    const place=bookmark&&WORLD_PLACES.find(item=>item.id===bookmark.regionId);
    const subtitle=place?tr('ادامه از ','Continue at ')+local(place.title):tr('آغاز فصل · ','Begin the chapter · ')+number(CHAPTER_ROUTES[chapter].length)+' '+tr('مکان','places');
    return `${icon(definition.icon)}<span><strong>${esc(title)}</strong><small>${esc(subtitle)}</small></span>`;
  }
  function updateBookmarks() {
    element.querySelectorAll('.navigator-chapter').forEach(button=>{button.innerHTML=chapterButton(button.dataset.chapter);});
  }
  function searchResults() {
    const list=element.querySelector('#atlas-search-results');
    if(!list)return;
    list.hidden=!query.trim();
    if(list.hidden){list.replaceChildren();return;}
    const matches=searchAtlasPlaces(WORLD_PLACES,query);
    list.innerHTML=`<p role="status">${matches.length?number(matches.length)+' '+esc(tr('مکان پیدا شد','places found')):esc(tr('مکانی پیدا نشد. نام دیگری بنویس.','No places found. Try another name.'))}</p>`+
      matches.map(place=>`<button type="button" data-atlas-result="${place.id}">${icon(place.icon)}<span>${esc(local(place.title))}</span></button>`).join('');
  }
  function clearCompactSearch() {
    query='';
    const search=element.querySelector('#atlas-search');
    if(search)search.value='';
    searchResults();
  }
  function travel(id) {
    onTravel(id);query='';
    if(window.matchMedia('(max-width: 900px)').matches){expanded=false;render();element.querySelector('.navigator-toggle').focus({preventScroll:true});}
    else {const search=element.querySelector('#atlas-search');if(search)search.value='';searchResults();}
  }

  function render() {
    element.classList.toggle('is-expanded', expanded);
    element.setAttribute('aria-label', tr('راهبری قلمروها', 'Realm navigation'));
    element.innerHTML = `<button class="navigator-toggle" type="button" aria-label="${esc(tr('اطلس قلمروها', 'REALM ATLAS'))}" aria-expanded="${expanded}" aria-controls="navigator-body">${icon('compass')}<span class="navigator-title-long" aria-hidden="true">${esc(tr('اطلس قلمروها', 'REALM ATLAS'))}</span><span class="navigator-title-short" aria-hidden="true">${esc(tr('اطلس', 'ATLAS'))}</span><span class="navigator-toggle-mark" aria-hidden="true">${expanded ? '−' : '+'}</span></button>
      <div id="navigator-body" ${expanded ? '' : 'hidden'}>
        <button type="button" class="minimap" data-open-atlas aria-label="${esc(tr('بازکردن نقشهٔ بزرگ', 'Open the full map'))}"><svg viewBox="0 0 ${width} ${height}" fill="none" aria-hidden="true">
          ${atlasTerrainMarkup({project:point=>[x(point[0]),y(point[1])],scale,layers})}
          ${WORLD_PLACES.map(place => {
            const region = REGIONS[place.id];
            return `<circle data-map-region="${place.id}" class="minimap-place${place.local ? ' is-local' : ''}${place.status === 'ready' ? ' is-ready' : ''}${place.id === focused ? ' is-current' : ''}" cx="${x(region.x).toFixed(1)}" cy="${y(region.z).toFixed(1)}" r="${place.id === 'palace' || place.id === 'tartarus' ? 5 : place.local ? 2.6 : 3.5}"><title>${esc(local(place.title))}</title></circle>`;
          }).join('')}
          <g id="minimap-camera"><circle r="9"/><path d="M-5 13 0 19 5 13"/></g>
        </svg><span class="minimap-north" lang="en" aria-hidden="true">N</span></button>
        <div class="atlas-layers" role="group" aria-label="${esc(tr('لایه‌های نقشه','Map layers'))}">${layerButton('water',tr('آب','Water'))}${layerButton('roads',tr('راه','Roads'))}${layerButton('relief',tr('ارتفاع','Relief'))}</div>
        <p class="atlas-elevation" data-atlas-elevation>${esc(elevationText())}</p>
        <label class="navigator-label" for="atlas-search">${esc(tr('جست‌وجو میان ','Search '))}${number(WORLD_PLACES.length)} ${esc(tr('مکان','places'))}</label>
        <input type="search" id="atlas-search" class="atlas-search" value="${esc(query)}" placeholder="${esc(tr('نام مکان…','Place name…'))}" autocomplete="off" aria-controls="atlas-search-results">
        <div id="atlas-search-results" class="atlas-search-results" hidden></div>
        <label class="navigator-label" for="realm-travel">${esc(tr('سفر به قلمرو', 'Travel to a realm'))}</label>
        <div class="navigator-select"><select id="realm-travel"><option value="" disabled ${!focused && cameraState?.view !== 'overview' ? 'selected' : ''}>${esc(tr('انتخاب قلمرو…', 'Choose a realm…'))}</option><option value="overview" ${!focused && cameraState?.view === 'overview' ? 'selected' : ''}>${esc(tr('نمای سراسر جهان', 'The whole world'))}</option>${WORLD_PLACES.map(place => `<option value="${place.id}" ${focused === place.id ? 'selected' : ''}>${esc(local(place.title))}${place.status === 'ready' ? '' : ' · ' + esc(tr('به‌زودی', 'Coming soon'))}</option>`).join('')}</select>${icon('chevron')}</div>
        <div class="navigator-population">${icon('soul')}<span>${population ? `${number(population)} ${esc(tr('روح در جهان', 'souls across the world'))}` : esc(tr('سرزمینِ سایه‌ها', 'The land of shades'))}</span></div>
        <button type="button" class="navigator-chapter" data-action="chapter-resume" data-chapter="remaining">${chapterButton('remaining')}</button>
        <button type="button" class="navigator-chapter" data-action="chapter-resume" data-chapter="memory">${chapterButton('memory')}</button>
        <button type="button" class="navigator-chapter" data-action="chapter-resume" data-chapter="depths">${chapterButton('depths')}</button>
        <button type="button" class="navigator-chapter" data-action="chapter-resume" data-chapter="shades">${chapterButton('shades')}</button>
        <button type="button" class="navigator-myths" data-action="myths">${icon('theatre')}${number(MYTH_EPISODES.length)} ${esc(tr('افسانهٔ زنده','living myths'))}</button>
      </div><button id="passages-open" type="button" class="navigator-passages" data-action="passages">${icon('gates')}<span>${esc(tr('طبقات و گذرگاه‌ها','Levels & passages'))}</span></button><button id="atlas-open" type="button" class="atlas-open" data-open-atlas aria-haspopup="dialog">${icon('compass')}<span>${esc(tr('بازکردن نقشهٔ بزرگ', 'Open the full map'))}</span></button>`;
    if (cameraState) updateCamera(cameraState);
    searchResults();
    explorer.refresh();
  }

  function click(event) {
    if(event.target.closest('[data-open-atlas]')) {
      // Native search controls can clear their value without a matching input
      // event; use the current visible field rather than a stale cached query.
      const search=element.querySelector('#atlas-search');
      if(search && search.value!==query){query=search.value;searchResults();}
      explorer.open(element.querySelector('#atlas-open'),query); return;
    }
    const result=event.target.closest('[data-atlas-result]');
    if(result&&REGIONS[result.dataset.atlasResult]){travel(result.dataset.atlasResult);return;}
    const layer=event.target.closest('[data-atlas-layer]');
    if(layer){const key=layer.dataset.atlasLayer;if(!(key in layers))return;layers[key]=!layers[key];layer.setAttribute('aria-pressed',String(layers[key]));element.querySelectorAll('[data-layer="'+key+'"]').forEach(node=>node.classList.toggle('is-layer-hidden',!layers[key]));return;}
    const marker=event.target.closest('[data-map-region]');
    if(marker&&REGIONS[marker.dataset.mapRegion]){travel(marker.dataset.mapRegion);return;}
    if(event.target.closest('.navigator-chapter') && window.matchMedia('(max-width: 900px)').matches) {
      expanded=false; element.classList.remove('is-expanded');
      element.querySelector('#navigator-body').hidden=true;
      element.querySelector('.navigator-toggle').setAttribute('aria-expanded','false');
      element.querySelector('.navigator-toggle-mark').textContent='+';
      return;
    }
    if (!event.target.closest('.navigator-toggle')) return;
    expanded = !expanded;
    render();
    element.querySelector('.navigator-toggle').focus({ preventScroll: true });
  }
  function change(event) {
    if (event.target.id !== 'realm-travel') return;
    const id = event.target.value;
    if (id && REGIONS[id]) onTravel(id); else if(id==='overview') onOverview();
    if (window.matchMedia('(max-width: 900px)').matches) {
      expanded = false; render();
      element.querySelector('.navigator-toggle').focus({ preventScroll: true });
    }
  }
  function input(event){if(event.target.id==='atlas-search'){query=event.target.value;searchResults();}}
  function key(event){
    // A focused atlas control owns its keys; they must never pan/reset the scene.
    event.stopPropagation();
    if(event.target.matches('[data-atlas-result]')) {
      const buttons=[...element.querySelectorAll('[data-atlas-result]')],index=buttons.indexOf(event.target);
      if(event.key==='Escape'){event.preventDefault();query='';searchResults();const search=element.querySelector('#atlas-search');search.value='';search.focus();return;}
      if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();const next=index+(event.key==='ArrowUp'?-1:1);if(next<0)element.querySelector('#atlas-search').focus();else buttons[Math.min(buttons.length-1,next)]?.focus();return;}
    }
    if(event.target.id!=='atlas-search')return;
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();query='';event.target.value='';searchResults();return;}
    if(event.key==='ArrowDown'){event.preventDefault();event.stopPropagation();element.querySelector('[data-atlas-result]')?.focus();}
    if(event.key==='Enter'&&query.trim()){
      event.preventDefault();event.stopPropagation();const matches=searchAtlasPlaces(WORLD_PLACES,query);
      if(matches.length===1)travel(matches[0].id);else element.querySelector('[data-atlas-result]')?.focus();
    }
  }
  function updateCamera(state) {
    cameraState = state;
    explorer.updateCamera(state);
    if (!focused) {
      const select = element.querySelector('#realm-travel');
      if (select) select.value = state?.view === 'overview' ? 'overview' : '';
    }
    const target = state?.target;
    if (!target) return;
    const px = x(Array.isArray(target) ? target[0] : target.x);
    const py = y(Array.isArray(target) ? target[2] : target.z);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;
    const marker = element.querySelector('#minimap-camera');
    marker?.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${((state.heading || 0) * 180 / Math.PI).toFixed(1)})`);
  }
  function setFocus(id) {
    focused = REGIONS[id] ? id : null;
    explorer.setFocus(focused);
    const select = element.querySelector('#realm-travel');
    if (select) select.value = focused || (cameraState?.view === 'overview' ? 'overview' : '');
    element.querySelectorAll('[data-map-region]').forEach(node => node.classList.toggle('is-current', node.dataset.mapRegion === focused));
    const elevation=element.querySelector('[data-atlas-elevation]');if(elevation)elevation.textContent=elevationText();
  }
  function setPopulation(value) {
    if (!Number.isFinite(value) || value < 0 || population === value) return;
    population = value;
    const text=element.querySelector('.navigator-population span');
    if(text)text.textContent=`${number(population)} ${tr('روح در جهان','souls across the world')}`;
  }
  element.addEventListener('click', click);
  element.addEventListener('change', change);
  element.addEventListener('input', input);
  element.addEventListener('keydown', key);
  render();
  return { render, updateBookmarks, setFocus, setPopulation, updateCamera, openAtlas:origin=>explorer.open(origin||element.querySelector('#atlas-open')), isAtlasOpen:explorer.isOpen, destroy() { explorer.destroy();element.removeEventListener('click', click); element.removeEventListener('change', change);element.removeEventListener('input',input);element.removeEventListener('keydown',key); element.replaceChildren(); } };
}
