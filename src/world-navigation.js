import { WORLD_PLACES } from './world-plan.js';
import { REGIONS, WORLD_BOUNDS, PROCESSION_ROUTES, ISLAND_LANDFORMS } from './world-layout.js';
import { MYTH_EPISODES } from './myth-episodes.js';
import { CHAPTER_ROUTES } from './chapter-bookmarks.js';
import { EXPLORATION_CHAPTERS } from './region-explorations.js';
import { searchAtlasPlaces } from './atlas-search.js';
import { WORLD_LANDFORMS, WORLD_CONNECTIONS, ATLAS_WATER_REACHES, TERRAIN_APRONS, RELIEF_HILLS, ringOutline, hillOutline, acheronOutline, atlasProjection } from './world-geography.js';

// A navigation aid for this designed geography, not a second renderer or an
// ancient-map claim. Camera updates only move the small marker in the SVG.
export function createWorldNavigation({ element, tr, local, esc, number, icon, onTravel, onOverview, getBookmark = () => null }) {
  let expanded = !window.matchMedia('(max-width: 900px)').matches;
  let focused = null, population = 0, cameraState = null, query = '';
  const layers={water:true,roads:true,relief:true};
  const width=240,height=210,margin=12;
  const {x,y,scale}=atlasProjection(WORLD_BOUNDS,width,height,margin);
  const path = points => points.map((point, i) => `${i ? 'L' : 'M'}${x(point[0]).toFixed(1)},${y(point[2]).toFixed(1)}`).join(' ');
  const river = acheronOutline();
  const layerButton=(key,label)=>`<button type="button" class="atlas-layer" data-atlas-layer="${key}" aria-pressed="${layers[key]}">${esc(label)}</button>`;
  const visible=key=>layers[key]?'':' is-layer-hidden';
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
        <div class="minimap" aria-hidden="true"><svg viewBox="0 0 ${width} ${height}" fill="none">
          ${WORLD_LANDFORMS.map(landform=>`<path class="minimap-contour" fill-rule="evenodd" d="${[landform.outline,...(landform.holes||[])].map(outline=>path(outline.map(([px,pz])=>[px,0,pz]))+'Z').join(' ')}"/>`).join('')}
          ${ISLAND_LANDFORMS.map(island=>`<path class="minimap-contour" d="${path(island.outline.map(([px,pz])=>[px,0,pz]))}Z"/>`).join('')}
          <g data-layer="relief" class="atlas-map-layer${visible('relief')}">
          ${TERRAIN_APRONS.map(a=>[.3,.65,1].map(t=>`<path class="minimap-relief" d="${path(ringOutline(a.outline,a.reach*t).map(([px,pz])=>[px,0,pz]))}Z"/>`).join('')).join('')}
          ${RELIEF_HILLS.map(h=>[.35,.67,1].map(t=>`<path class="minimap-relief" d="${path(hillOutline(h,t).map(([px,pz])=>[px,0,pz]))}Z"/>`).join('')).join('')}
          </g>
          <g data-layer="water" class="atlas-map-layer${visible('water')}">
          <path class="minimap-ocean" d="${path([[-461,0,-174],[-344,0,-174],[-344,0,-35],[-461,0,-35]])}Z"/>
          <path class="minimap-river" d="${path(river)}Z"/>
          ${ATLAS_WATER_REACHES.map(reach=>`<path class="minimap-stream ${reach.kind}" style="stroke-width:${Math.max(.7,reach.width*scale).toFixed(2)}" d="${path(reach.points)}"/>`).join('')}
          </g>
          <g data-layer="roads" class="atlas-map-layer${visible('roads')}">
          ${PROCESSION_ROUTES.map(route=>`<path class="minimap-route" d="${path(route.points)}"/>`).join('')}
          ${WORLD_CONNECTIONS.map(route=>`<path class="minimap-route${route.bridge?' is-bridge':''}" d="${path(route.points)}"/>`).join('')}
          </g>
          ${WORLD_PLACES.map(place => {
            const region = REGIONS[place.id];
            return `<circle data-map-region="${place.id}" class="minimap-place${place.local ? ' is-local' : ''}${place.status === 'ready' ? ' is-ready' : ''}${place.id === focused ? ' is-current' : ''}" cx="${x(region.x).toFixed(1)}" cy="${y(region.z).toFixed(1)}" r="${place.id === 'palace' || place.id === 'tartarus' ? 5 : place.local ? 2.6 : 3.5}"><title>${esc(local(place.title))}</title></circle>`;
          }).join('')}
          <g id="minimap-camera"><circle r="9"/><path d="M-5 13 0 19 5 13"/></g>
        </svg><span class="minimap-north" lang="en">N</span></div>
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
      </div>`;
    if (cameraState) updateCamera(cameraState);
    searchResults();
  }

  function click(event) {
    const result=event.target.closest('[data-atlas-result]');
    if(result&&REGIONS[result.dataset.atlasResult]){travel(result.dataset.atlasResult);return;}
    const layer=event.target.closest('[data-atlas-layer]');
    if(layer){const key=layer.dataset.atlasLayer;if(!(key in layers))return;layers[key]=!layers[key];layer.setAttribute('aria-pressed',String(layers[key]));element.querySelector('[data-layer="'+key+'"]').classList.toggle('is-layer-hidden',!layers[key]);return;}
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
    const select = element.querySelector('#realm-travel');
    if (select) select.value = focused || (cameraState?.view === 'overview' ? 'overview' : '');
    element.querySelectorAll('[data-map-region]').forEach(node => node.classList.toggle('is-current', node.dataset.mapRegion === focused));
    const elevation=element.querySelector('[data-atlas-elevation]');if(elevation)elevation.textContent=elevationText();
  }
  function setPopulation(value) {
    if (!Number.isFinite(value) || value < 0 || population === value) return;
    population = value;
    render();
  }
  element.addEventListener('click', click);
  element.addEventListener('change', change);
  element.addEventListener('input', input);
  element.addEventListener('keydown', key);
  render();
  return { render, updateBookmarks, setFocus, setPopulation, updateCamera, destroy() { element.removeEventListener('click', click); element.removeEventListener('change', change);element.removeEventListener('input',input);element.removeEventListener('keydown',key); element.replaceChildren(); } };
}
