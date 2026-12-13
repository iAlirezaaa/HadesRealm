import './atlas-explorer.css';
import knowledge from './mythology/knowledge.json';
import { WORLD_PLACES, FIRST_JOURNEY } from './world-plan.js';
import { REGIONS, WORLD_BOUNDS } from './world-layout.js';
import { CHAPTER_ROUTES } from './chapter-bookmarks.js';
import { EXPLORATION_CHAPTERS } from './region-explorations.js';
import { searchAtlasPlaces, ATLAS_CATEGORIES, categoryForAtlasPlace } from './atlas-search.js';
import { clampAtlasView, atlasViewBox, projectAtlasPoint, zoomAtlasAt, panAtlasBy, hitAtlasPlaces, fitAtlasPlaces } from './atlas-model.js';
import { atlasTerrainMarkup } from './atlas-terrain.js';
import { WORLD_LEVELS, WORLD_PASSAGES, WORLD_PORTALS, getPassage } from './world-passages.js';
import { atlasPlacesForLevel, atlasPassagesForLevel, atlasPassageGeometry, passageProfile } from './atlas-passages.js';

const places = WORLD_PLACES.map(place => ({ ...place, ...REGIONS[place.id], id: place.id }));
const placeById = new Map(places.map(place => [place.id, place]));
const researchById = new Map(knowledge.regions.map(region => [region.id, region]));
const routes = { first: FIRST_JOURNEY, ...CHAPTER_ROUTES };

// An independent chart viewport: browsing it never changes the 3D camera or records a visit.
export function createAtlasExplorer({ tr, local, esc, number, icon, onTravel, onRead, onPassage, onOverview, onOpenChange = () => {}, onClearFilters = () => {}, getBookmark = () => null, getVisited = () => new Set() }) {
  const dialog = document.createElement('dialog');
  dialog.id = 'atlas-dialog';
  dialog.className = 'atlas-dialog';
  dialog.setAttribute('aria-labelledby', 'atlas-dialog-title');
  document.body.append(dialog);
  let view = clampAtlasView({ zoom: 1 }, WORLD_BOUNDS);
  let viewport = { width: 800, height: 600 }, focused = null, selected = null, camera = null;
  let query = '', category = 'all', route = 'none', level = 'all', selectedPassage = null, filtered = places, candidates = [];
  let returnFocus = null, restoreFocus = true, frame = 0, drag = null, pinch = null, pointerActivated = 0;
  const pointers = new Map();
  const layers = { water: true, roads: true, relief: true, labels: true, passages: true };
  const find = selector => dialog.querySelector(selector);
  const routeTitle = id => id === 'first' ? tr('سفر آستانه‌ها', 'The first journey') : local(EXPLORATION_CHAPTERS[id]?.title);
  const announce = text => { const status = find('#atlas-map-status'); if (status) status.textContent = text; };
  const displayPlace=id=>filtered.find(place=>place.id===id)||placeById.get(id);

  function render() {
    const activeId = dialog.contains(document.activeElement) ? document.activeElement.id : null;
    dialog.dir = document.documentElement.dir || 'rtl';
    dialog.innerHTML = `<div class="atlas-shell">
      <header class="atlas-header"><div class="atlas-heading">${icon('compass')}<div><span class="atlas-eyebrow" lang="en">HADES REALM · ATLAS</span><h2 id="atlas-dialog-title">${esc(tr('اطلس جهان زیرین', 'Atlas of the Underworld'))}</h2></div></div><div class="atlas-header-actions"><span>${number(places.length)} ${esc(tr('مکان برای کاوش', 'places to explore'))}</span><button id="atlas-close" type="button" class="atlas-tool" aria-label="${esc(tr('بستن اطلس', 'Close atlas'))}">${icon('close')}</button></div></header>
      <div class="atlas-workspace">
        <section class="atlas-map-panel" aria-label="${esc(tr('نقشهٔ قابل کاوش', 'Explorable map'))}">
          <div class="atlas-toolbar"><div class="atlas-zoom-controls"><button id="atlas-zoom-in" type="button" class="atlas-tool" aria-label="${esc(tr('بزرگ‌نمایی نقشه', 'Zoom map in'))}">${icon('plus')}</button><output id="atlas-zoom-level" aria-label="${esc(tr('بزرگ‌نمایی', 'Zoom'))}"></output><button id="atlas-zoom-out" type="button" class="atlas-tool" aria-label="${esc(tr('کوچک‌نمایی نقشه', 'Zoom map out'))}">${icon('minus')}</button></div><button id="atlas-fit" type="button" class="atlas-tool atlas-text-tool" aria-label="${esc(tr('نمایش کل نقشه', 'Fit the whole map'))}">${icon('compass')}<span>${esc(tr('کل نقشه', 'Fit map'))}</span></button><button id="atlas-locate" type="button" class="atlas-tool atlas-text-tool" aria-label="${esc(tr('نمایش جای دوربین', 'Locate the camera'))}">${icon('soul')}<span>${esc(tr('جای دوربین', 'Camera position'))}</span></button></div>
          <div id="atlas-map-stage" class="atlas-map-stage" tabindex="0" role="group" aria-label="${esc(tr('نقشهٔ جهان؛ کلیدهای جهت برای جابه‌جایی، مثبت و منفی برای زوم', 'World map; arrow keys to pan, plus and minus to zoom'))}" aria-describedby="atlas-map-instructions">
            <svg id="atlas-map-svg" class="atlas-map-svg" fill="none" aria-hidden="true"><g class="atlas-grid-lines">${Array.from({ length: 11 }, (_, i) => `<path d="M${-500 + i * 100},-505V365"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<path d="M-525,${-500 + i * 100}H535"/>`).join('')}</g><g id="atlas-lower-terrain">${atlasTerrainMarkup({ full: true, layers })}</g>${atlasPassageGeometry()}<path id="atlas-route-polyline" class="atlas-route-line"/><g id="atlas-camera-indicator"><circle r="15"/><path d="M-6 18 0 25 6 18"/></g></svg>
            <div class="atlas-map-pins">${places.map(place => `<button type="button" tabindex="-1" data-atlas-marker="${place.id}" class="atlas-pin" aria-label="${esc(local(place.title))}"><span class="atlas-pin-dot" aria-hidden="true"></span><span class="atlas-pin-name" aria-hidden="true">${esc(local(place.title))}</span><span class="atlas-pin-order" aria-hidden="true"></span></button>`).join('')}</div>
            <div class="atlas-compass" aria-hidden="true"><span>N</span><i></i></div><div id="atlas-scale" class="atlas-scale" aria-hidden="true"></div><div id="atlas-candidates" class="atlas-candidates" hidden></div>
          </div>
          <div id="atlas-legend" class="atlas-legend" role="group" aria-label="${esc(tr('لایه‌های نقشه', 'Map layers'))}">${Object.entries({ water: tr('آب', 'Water'), roads: tr('راه‌ها', 'Roads'), relief: tr('ارتفاع', 'Relief'), labels: tr('نام‌ها', 'Names'), passages: tr('گذرها', 'Passages') }).map(([key, title]) => `<button type="button" data-explorer-layer="${key}" aria-pressed="${layers[key]}"><i class="atlas-key-${key}" aria-hidden="true"></i>${esc(title)}</button>`).join('')}</div>
          <p id="atlas-map-instructions" class="atlas-map-instructions">${esc(tr('بکش تا نقشه جابه‌جا شود؛ با اسکرول یا دو انگشت زوم کن. انتخاب مکان، پیش‌نمایش آن را باز می‌کند.', 'Drag to move the map; scroll or pinch to zoom. Select a place to preview it.'))}</p>
        </section>
        <aside class="atlas-sidebar" aria-label="${esc(tr('پیداکردن مکان', 'Find a place'))}">
          <div class="atlas-filters"><label for="atlas-explorer-search">${esc(tr('کجا می‌خواهی بروی؟', 'Where would you like to go?'))}</label><div class="atlas-query">${icon('search')}<input id="atlas-explorer-search" type="search" value="${esc(query)}" placeholder="${esc(tr('نام فارسی یا انگلیسی…', 'Persian or English name…'))}" autocomplete="off" aria-controls="atlas-place-list"></div><div class="atlas-filter-row"><label>${esc(tr('نوع مکان', 'Place type'))}<select id="atlas-category">${ATLAS_CATEGORIES.map(item => `<option value="${item.id}" ${item.id === category ? 'selected' : ''}>${esc(local(item.title))}</option>`).join('')}</select></label><label>${esc(tr('مسیر بازدید', 'Visiting route'))}<select id="atlas-route"><option value="none">${esc(tr('کاوش آزاد', 'Free exploration'))}</option>${Object.keys(routes).map(id => `<option value="${id}" ${id === route ? 'selected' : ''}>${esc(routeTitle(id))}</option>`).join('')}</select></label></div><label class="atlas-level-select" for="atlas-world-level">${esc(tr('طبقهٔ جهان','World level'))}<select id="atlas-world-level"><option value="all" ${level==='all'?'selected':''}>${esc(tr('همهٔ طبقات','All levels'))}</option>${WORLD_LEVELS.map(item=>`<option value="${item.id}" ${level===item.id?'selected':''}>${esc(local(item.title))}</option>`).join('')}</select></label><p id="atlas-level-note" class="atlas-level-note"></p><details class="atlas-passage-directory"><summary>${esc(tr('گذرگاه‌های میان طبقات','Passages between levels'))} · ${number(WORLD_PASSAGES.length)}</summary><div id="atlas-passage-list"></div></details><div id="atlas-route-summary" class="atlas-route-summary" hidden></div></div>
          <section id="atlas-place-preview" class="atlas-place-preview" aria-live="polite"></section>
          <div class="atlas-list-heading"><span id="atlas-result-count" role="status"></span><button id="atlas-clear-filters" type="button">${esc(tr('نمایش همه', 'Show all'))}</button></div><div id="atlas-place-list" class="atlas-place-list"></div>
          <p class="atlas-authored-note">${esc(tr('چیدمان جهان، تفسیر HadesRealm از روایت‌های گوناگون است؛ منابع هر مکان در پرونده‌اش آمده‌اند.', 'This geography is HadesRealm’s interpretation of different traditions. Each place links to its sources.'))}</p>
        </aside>
      </div><span id="atlas-map-status" class="sr-only" role="status" aria-live="polite"></span>
    </div>`;
    filterPlaces();
    if (dialog.open) {
      resizeObserver.observe(find('#atlas-map-stage'));
      measure();
      if (activeId) find(`#${activeId}`)?.focus({ preventScroll: true });
    }
  }

  function filterPlaces() {
    filtered = searchAtlasPlaces(atlasPlacesForLevel(places,level), query, { category });
    if (route !== 'none') filtered = routes[route].map(id => filtered.find(place => place.id === id)).filter(Boolean);
    if (selected && !filtered.some(place => place.id === selected)) selected = null;
    candidates = [];
    find('#atlas-candidates').hidden = true;
    find('#atlas-result-count').textContent = `${number(filtered.length)} ${tr('مکان', 'places')}`;
    find('#atlas-clear-filters').hidden = !query && category === 'all' && route === 'none' && level === 'all';
    dialog.dataset.worldLevel=level;
    const passages=atlasPassagesForLevel(level);
    if(selectedPassage&&!passages.some(p=>p.id===selectedPassage))selectedPassage=null;
    find('#atlas-passage-list').innerHTML=passages.map(p=>`<button type="button" data-atlas-passage="${p.id}" aria-pressed="${p.id===selectedPassage}">${icon('gates')}<span>${esc(local(p.title))}</span></button>`).join('');
    find('#atlas-level-note').textContent=level==='surface'?tr('دو دهانهٔ سطحی در تراز ۷۲؛ اندازه و جایگاه، طراحیِ پروژه است.','Two surface mouths at elevation 72; their scale and placement are authored.'):level==='tartarus'?tr('برشِ ژرفا؛ محوطهٔ زندان در تراز ۶۲٫۸−، جدا از کیفرهای انسانی.','Depth section: the prison court at −62.8, separate from human punishments.'):tr('خطِ نقطه‌چینِ زرین، تصویر افقی گذرگاه است؛ برای اختلاف تراز، برش مسیر را باز کن.','Gold dotted lines are passage projections; open a route section to read its changes of elevation.');
    find('#atlas-place-list').innerHTML = filtered.length ? filtered.map(place => `<button type="button" class="atlas-list-place${place.id === selected ? ' is-selected' : ''}" data-atlas-place="${place.id}" aria-pressed="${place.id === selected}">${route !== 'none' ? `<span class="atlas-stop-number">${number(routes[route].indexOf(place.id) + 1)}</span>` : icon(place.icon)}<span>${esc(local(place.title))}</span>${place.id === focused ? `<small>${esc(tr('اکنون', 'Now'))}</small>` : ''}</button>`).join('') : `<p class="atlas-empty">${esc(tr('مکانی با این جست‌وجو پیدا نشد. نام یا فیلتر را تغییر بده.', 'No places match. Try another name or filter.'))}</p>`;
    const routeSummary = find('#atlas-route-summary');
    routeSummary.hidden = route === 'none';
    if (route !== 'none') {
      const bookmark = getBookmark(route), resume = bookmark && placeById.get(bookmark.regionId);
      routeSummary.innerHTML = `<p>${esc(tr('خط سرخ ترتیب بازدید را نشان می‌دهد؛ راه زمینی نیست.', 'The red line shows visiting order, not a ground path.'))}</p><button id="atlas-start-route" type="button">${icon('route')}${esc(resume ? tr('ادامه از ', 'Continue at ') + local(resume.title) : tr('شروع مسیر', 'Start route'))}</button>`;
    }
    renderPreview();
    scheduleMap();
  }

  function renderPreview() {
    const preview = find('#atlas-place-preview');
    if(selectedPassage) {
      const route=getPassage(selectedPassage),profile=passageProfile(selectedPassage),from=WORLD_PORTALS.find(p=>p.id===route.from),to=WORLD_PORTALS.find(p=>p.id===route.to);
      preview.classList.add('has-place');
      preview.innerHTML=`<div class="atlas-preview-meta">${esc(local(route.tradition))}</div><h3>${icon('gates')}${esc(local(route.title))}</h3><svg class="atlas-passage-profile" viewBox="0 0 280 128" aria-hidden="true"><path d="M20 20V108H260" class="atlas-profile-axis"/><path d="${profile.path}"/><circle cx="${profile.points[0][0]}" cy="${profile.points[0][1]}" r="4"/><circle cx="${profile.points.at(-1)[0]}" cy="${profile.points.at(-1)[1]}" r="4"/></svg><div class="atlas-profile-ends"><span>${esc(local(from.title))} · ${number(from.position[1])}</span><span>${esc(local(to.title))} · ${number(to.position[1])}</span></div><p>${esc(tr('برش ارتفاع در طول مسیر؛ مقیاس افقی و عمودی متفاوت است.','Elevation along the route; horizontal and vertical scales differ.'))}</p><p>${esc(local(route.notes))}</p><div class="atlas-preview-actions"><button type="button" id="atlas-enter-passage" class="atlas-travel">${icon('gates')}${esc(tr('ورود به گذرگاه','Enter passage'))}</button></div>`;
      return;
    }
    const place = displayPlace(selected);
    if (!place) {
      preview.innerHTML = `<div class="atlas-preview-empty">${icon('compass')}<p>${esc(tr('یک نشانه روی نقشه یا نامی از فهرست را انتخاب کن.', 'Choose a map marker or a place from the list.'))}</p></div>`;
      preview.classList.remove('has-place');
      return;
    }
    const entry = researchById.get(place.id), group = ATLAS_CATEGORIES.find(item => item.id === categoryForAtlasPlace(place));
    preview.classList.add('has-place');
    preview.innerHTML = `<div class="atlas-preview-meta"><span>${esc(local(group?.title))}</span>${getVisited().has(place.id) ? `<span>${icon('book')}${esc(tr('پرونده باز شده', 'Source card opened'))}</span>` : ''}</div><h3>${icon(place.icon)}${esc(local(place.title))}</h3><p>${esc(local(entry?.summary))}</p><div class="atlas-preview-actions"><button id="atlas-travel" class="atlas-travel" type="button">${icon('compass')}${esc(tr('سفر به این مکان', 'Travel to this place'))}</button><button id="atlas-read" type="button" aria-label="${esc(tr('روایت و منابع این مکان', 'Story and sources for this place'))}">${icon('book')}${esc(tr('روایت و منابع', 'Story & sources'))}</button></div>`;
    const related=WORLD_PASSAGES.filter(route=>[route.from,route.to].some(id=>WORLD_PORTALS.find(portal=>portal.id===id)?.regionId===place.id));
    if(related.length)preview.insertAdjacentHTML('beforeend',`<div class="atlas-related-passages">${related.map(route=>`<button type="button" data-atlas-passage="${route.id}">${icon('gates')}${esc(local(route.title))}</button>`).join('')}</div>`);
  }

  function selectPlace(id, center = false) {
    if (!placeById.has(id)) return;
    selected = id; selectedPassage=null; candidates = [];
    find('#atlas-candidates').hidden = true;
    find('#atlas-place-list').querySelectorAll('[data-atlas-place]').forEach(button => {
      const active = button.dataset.atlasPlace === id;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (center) { const place = displayPlace(id); view = clampAtlasView({ ...view, centerX: place.x, centerZ: place.z }, WORLD_BOUNDS); }
    renderPreview(); scheduleMap();
    announce(local(placeById.get(id).title));
  }

  function measure() {
    const stage = find('#atlas-map-stage');
    if (!stage || !dialog.open) return;
    viewport = { width: stage.clientWidth, height: stage.clientHeight };
    if (viewport.width && viewport.height) updateMap();
  }
  function scheduleMap() {
    if (!dialog.open || frame) return;
    frame = requestAnimationFrame(() => { frame = 0; updateMap(); });
  }
  function updateMap() {
    if (!dialog.open || !viewport.width || !viewport.height) return;
    find('#atlas-map-svg').setAttribute('viewBox', atlasViewBox(view, viewport, WORLD_BOUNDS).join(' '));
    find('#atlas-zoom-level').textContent = `${number(Math.round(view.zoom * 100))}${tr('٪', '%')}`;
    find('#atlas-zoom-in').disabled = view.zoom >= 6;
    find('#atlas-zoom-out').disabled = view.zoom <= 1;
    const ids = new Set(filtered.map(place => place.id));
    const pins = [...dialog.querySelectorAll('[data-atlas-marker]')];
    const labelBoxes = [];
    pins.sort((a, b) => Number(b.dataset.atlasMarker === selected) - Number(a.dataset.atlasMarker === selected));
    for (const pin of pins) {
      const place = displayPlace(pin.dataset.atlasMarker);
      const [x, y] = projectAtlasPoint([place.x, place.z], view, viewport, WORLD_BOUNDS);
      pin.hidden = !ids.has(place.id) || x < 22 || y < 22 || x > viewport.width - 22 || y > viewport.height - 22;
      pin.style.left = `${x}px`; pin.style.top = `${y}px`;
      pin.classList.toggle('is-selected', place.id === selected);
      pin.classList.toggle('is-current', place.id === focused);
      pin.setAttribute('aria-pressed', String(place.id === selected));
      const order = route === 'none' ? 0 : routes[route].indexOf(place.id) + 1;
      pin.querySelector('.atlas-pin-order').textContent = order ? number(order) : '';
      pin.classList.toggle('is-route-stop', Boolean(order));
      const label = pin.querySelector('.atlas-pin-name');
      label.textContent=local(place.title);pin.setAttribute('aria-label',local(place.title));
      const width = Math.min(200, label.scrollWidth || 120), box = { left: x - width / 2, right: x + width / 2, top: y + 18, bottom: y + 44 };
      const fits = box.left >= 4 && box.right <= viewport.width - 4 && box.bottom < viewport.height - 30;
      const overlap = labelBoxes.some(b => box.left < b.right + 8 && box.right > b.left - 8 && box.top < b.bottom + 5 && box.bottom > b.top - 5);
      const show = !pin.hidden && (place.id === selected || (layers.labels && fits && !overlap));
      pin.classList.toggle('show-name', show);
      if (show) labelBoxes.push(box);
    }
    const routeLine = find('#atlas-route-polyline');
    routeLine.setAttribute('d', route === 'none' ? '' : routes[route].map((id, i) => `${i ? 'L' : 'M'}${REGIONS[id].x},${REGIONS[id].z}`).join(' '));
    routeLine.hidden = route === 'none';
    find('#atlas-passage-lines').classList.toggle('is-layer-hidden',!layers.passages);
    const passageIds=new Set(atlasPassagesForLevel(level).map(route=>route.id));
    dialog.querySelectorAll('[data-atlas-route-line]').forEach(path=>{path.classList.toggle('is-layer-hidden',!passageIds.has(path.dataset.atlasRouteLine));path.classList.toggle('is-selected',path.dataset.atlasRouteLine===selectedPassage);});
    dialog.querySelectorAll('[data-atlas-portal-level]').forEach(portal=>portal.classList.toggle('is-layer-hidden',level!=='all'&&portal.dataset.atlasPortalLevel!==level));
    updateCamera(camera);
    const [x1] = projectAtlasPoint([0, 0], view, viewport, WORLD_BOUNDS), [x2] = projectAtlasPoint([100, 0], view, viewport, WORLD_BOUNDS);
    const units = 100 / (view.zoom >= 4 ? 4 : view.zoom >= 2 ? 2 : 1);
    find('#atlas-scale').innerHTML = `<i style="width:${Math.abs(x2 - x1) * units / 100}px"></i><span>${number(units)} ${esc(tr('واحد جهان', 'world units'))}</span>`;
  }
  function updateCamera(state) {
    camera = state;
    if (!dialog.open) return;
    const target = state?.target;
    const marker = find('#atlas-camera-indicator');
    marker.style.display = target ? '' : 'none';
    if (target) {
      const x = Array.isArray(target) ? target[0] : target.x, z = Array.isArray(target) ? target[2] : target.z;
      if (Number.isFinite(x) && Number.isFinite(z)) marker.setAttribute('transform', `translate(${x} ${z}) rotate(${(state.heading || 0) * 180 / Math.PI})`);
    }
  }
  const resizeObserver = new ResizeObserver(measure);

  function open(origin, initialQuery = '') {
    if (dialog.open) return;
    returnFocus = origin || document.activeElement;
    restoreFocus = true;
    if (initialQuery) { query = initialQuery; category = 'all'; route = 'none';level='all';selectedPassage=null; }
    if (focused && !selected) selected = focused;
    render(); dialog.showModal(); onOpenChange(true);
    resizeObserver.observe(find('#atlas-map-stage')); measure();
    if(initialQuery&&filtered.length){view=fitAtlasPlaces(filtered,viewport,WORLD_BOUNDS);scheduleMap();}
    find('#atlas-explorer-search').focus({ preventScroll: true });
  }
  function close(restore = true) { if (dialog.open) { restoreFocus = restore; dialog.close(); } }
  function onClose() {
    resizeObserver.disconnect(); pointers.clear(); drag = null; pinch = null;
    onOpenChange(false);
    if (restoreFocus && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
  function travel(id, index) { close(false); onTravel(id, index); }
  function resetFilters() {
    query = ''; category = 'all'; route = 'none';level='all';selectedPassage=null;
    find('#atlas-explorer-search').value = '';
    find('#atlas-category').value = 'all'; find('#atlas-route').value = 'none';
    find('#atlas-world-level').value='all';
    // Explicit Show all also clears the compact query that can seed this dialog.
    onClearFilters();
    filterPlaces(); view = clampAtlasView({ zoom: 1 }, WORLD_BOUNDS); scheduleMap();
  }
  function selectAt(point) {
    const hits = hitAtlasPlaces(filtered, point, view, viewport, WORLD_BOUNDS, 25);
    if (!hits.length) { candidates = []; find('#atlas-candidates').hidden = true; return; }
    if (hits.length === 1) { selectPlace(hits[0].place.id); return; }
    candidates = hits.map(hit => hit.place.id);
    const chooser = find('#atlas-candidates');
    chooser.hidden = false;
    chooser.innerHTML = `<strong>${esc(tr('چند مکان نزدیک هم‌اند', 'Places close together'))}</strong><button class="atlas-candidates-close" type="button" data-close-candidates aria-label="${esc(tr('بستن انتخاب مکان', 'Close place choices'))}">${icon('close')}</button>${hits.map(({ place }) => `<button type="button" data-atlas-candidate="${place.id}">${icon(place.icon)}${esc(local(place.title))}</button>`).join('')}`;
    announce(tr('از فهرست مکان‌های نزدیک انتخاب کن.', 'Choose one of the nearby places.'));
  }
  function click(event) {
    const target = event.target.closest('button');
    if (!target || target.disabled) return;
    const id = target.id;
    if (id === 'atlas-close') close();
    else if (id === 'atlas-zoom-in' || id === 'atlas-zoom-out') { view = zoomAtlasAt(view, id.endsWith('in') ? 1.4 : 1 / 1.4, [viewport.width / 2, viewport.height / 2], viewport, WORLD_BOUNDS); scheduleMap(); }
    else if (id === 'atlas-fit') { view = clampAtlasView({ zoom: 1 }, WORLD_BOUNDS); scheduleMap(); }
    else if (id === 'atlas-locate') {
      const target = camera?.target, place = placeById.get(focused);
      const centerX = target ? (Array.isArray(target) ? target[0] : target.x) : place?.x;
      const centerZ = target ? (Array.isArray(target) ? target[2] : target.z) : place?.z;
      view = clampAtlasView({ centerX, centerZ, zoom: Math.max(view.zoom, 2) }, WORLD_BOUNDS); scheduleMap();
    } else if (id === 'atlas-travel' && selected) {
      if(level==='surface'){const id=selected==='avernus'?'avernus-descent':'taenarum-descent';close(false);onPassage?.(id,'surface');}
      else travel(selected);
    }
    else if(id==='atlas-enter-passage'&&selectedPassage){const id=selectedPassage;close(false);onPassage?.(id,'section');}
    else if(target.dataset.atlasPassage){
      const passage=getPassage(target.dataset.atlasPassage);if(!passage)return;
      const inDirectory=Boolean(target.closest('#atlas-passage-list'));
      selectedPassage=passage.id;selected=null;filterPlaces();
      view=fitAtlasPlaces(passage.points.map(([x,,z])=>({x,z})),viewport,WORLD_BOUNDS);scheduleMap();announce(local(passage.title));
      (inDirectory?find(`#atlas-passage-list [data-atlas-passage="${passage.id}"]`):find('#atlas-enter-passage'))?.focus({preventScroll:true});
    }
    else if (id === 'atlas-read' && selected) { const place = selected; close(false); onRead?.(place); }
    else if (id === 'atlas-clear-filters') resetFilters();
    else if (id === 'atlas-start-route' && route !== 'none') { const bookmark = getBookmark(route); travel(bookmark?.regionId || routes[route][0], bookmark?.index); }
    else if (target.dataset.atlasPlace) selectPlace(target.dataset.atlasPlace, true);
    else if (target.dataset.atlasCandidate) { selectPlace(target.dataset.atlasCandidate); find('#atlas-map-stage').focus({ preventScroll: true }); }
    else if (target.dataset.atlasMarker && (event.detail === 0 || performance.now() - pointerActivated > 350)) selectPlace(target.dataset.atlasMarker);
    else if (target.hasAttribute('data-close-candidates')) { candidates = []; find('#atlas-candidates').hidden = true; find('#atlas-map-stage').focus({ preventScroll: true }); }
    else if (target.dataset.explorerLayer) {
      const key = target.dataset.explorerLayer; layers[key] = !layers[key];
      target.setAttribute('aria-pressed', String(layers[key]));
      dialog.querySelectorAll(`[data-explorer-map-layer="${key}"]`).forEach(node => node.classList.toggle('is-layer-hidden', !layers[key])); scheduleMap();
    }
  }
  function keydown(event) {
    event.stopPropagation();
    const target = event.target;
    if (event.key === 'Tab') {
      const controls = [...dialog.querySelectorAll('button,input,select,summary,a[href],[tabindex]')]
        .filter(node => node.tabIndex >= 0 && !node.disabled && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
      const index = controls.indexOf(document.activeElement);
      if (controls.length && (index < 0 || (event.shiftKey ? index === 0 : index === controls.length - 1))) {
        event.preventDefault();
        (event.shiftKey ? controls.at(-1) : controls[0]).focus();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (candidates.length) { candidates = []; find('#atlas-candidates').hidden = true; find('#atlas-map-stage').focus({ preventScroll: true }); }
      else if (target.id === 'atlas-explorer-search' && query) { query = ''; target.value = ''; filterPlaces(); }
      else close();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (target.id === 'atlas-explorer-search') {
      if (event.key === 'ArrowDown' || event.key === 'Enter') { event.preventDefault(); find('[data-atlas-place]')?.focus(); }
      return;
    }
    if (target.matches('[data-atlas-place]')) {
      const buttons = [...find('#atlas-place-list').querySelectorAll('[data-atlas-place]')], index = buttons.indexOf(target);
      const next = event.key === 'ArrowDown' ? Math.min(buttons.length - 1, index + 1) : event.key === 'ArrowUp' ? Math.max(0, index - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
      if (next >= 0) { event.preventDefault(); buttons[next]?.focus(); }
      return;
    }
    if (!target.closest('#atlas-map-stage') || target.closest('#atlas-candidates')) return;
    const delta = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[event.key];
    if (delta) { event.preventDefault(); view = panAtlasBy(view, delta, viewport, WORLD_BOUNDS); scheduleMap(); }
    else if (['+', '=', '-'].includes(event.key)) { event.preventDefault(); view = zoomAtlasAt(view, event.key === '-' ? 1 / 1.4 : 1.4, [viewport.width / 2, viewport.height / 2], viewport, WORLD_BOUNDS); scheduleMap(); }
    else if (event.key === 'Home') { event.preventDefault(); view = clampAtlasView({ zoom: 1 }, WORLD_BOUNDS); scheduleMap(); }
  }
  function point(event) { const rect = find('#atlas-map-stage').getBoundingClientRect(); return [event.clientX - rect.left, event.clientY - rect.top]; }
  function pointerDown(event) {
    const stage = event.target.closest('#atlas-map-stage');
    if (!stage || event.target.closest('#atlas-candidates') || event.button > 0) return;
    const position = point(event); pointers.set(event.pointerId, position); stage.setPointerCapture(event.pointerId);
    if (pointers.size === 1) drag = { start: position, previous: position, moved: false };
    else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { distance: Math.hypot(a[0] - b[0], a[1] - b[1]), midpoint: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; if (drag) drag.moved = true; }
  }
  function pointerMove(event) {
    if (!pointers.has(event.pointerId)) return;
    const position = point(event); pointers.set(event.pointerId, position);
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()], distance = Math.hypot(a[0] - b[0], a[1] - b[1]), midpoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (pinch.distance > 0) view = zoomAtlasAt(view, distance / pinch.distance, pinch.midpoint, viewport, WORLD_BOUNDS);
      view = panAtlasBy(view, [midpoint[0] - pinch.midpoint[0], midpoint[1] - pinch.midpoint[1]], viewport, WORLD_BOUNDS);
      pinch = { distance, midpoint }; scheduleMap();
    } else if (pointers.size === 1 && drag) {
      if (Math.hypot(position[0] - drag.start[0], position[1] - drag.start[1]) > 5) drag.moved = true;
      if (drag.moved) { view = panAtlasBy(view, [position[0] - drag.previous[0], position[1] - drag.previous[1]], viewport, WORLD_BOUNDS); scheduleMap(); }
      drag.previous = position;
    }
  }
  function pointerUp(event) {
    if (!pointers.has(event.pointerId)) return;
    const wasPinch = Boolean(pinch), shouldSelect = event.type === 'pointerup' && pointers.size === 1 && drag && !drag.moved && !wasPinch;
    const position = point(event); pointers.delete(event.pointerId);
    if (shouldSelect) selectAt(position);
    pointerActivated = performance.now();
    if (pointers.size === 1) { const remaining = [...pointers.values()][0]; drag = { start: remaining, previous: remaining, moved: true }; }
    else drag = null;
    pinch = null;
  }
  function wheel(event) {
    if (!event.target.closest('#atlas-map-stage') || event.target.closest('#atlas-candidates')) return;
    event.preventDefault(); event.stopPropagation();
    view = zoomAtlasAt(view, Math.exp(-Math.max(-120, Math.min(120, event.deltaY)) * .0035), point(event), viewport, WORLD_BOUNDS); scheduleMap();
  }
  dialog.addEventListener('click', click);
  dialog.addEventListener('keydown', keydown);
  dialog.addEventListener('close', onClose);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('input', event => { if (event.target.id === 'atlas-explorer-search') { query = event.target.value; filterPlaces(); } });
  dialog.addEventListener('change', event => {
    if(event.target.id==='atlas-world-level'){level=event.target.value;route='none';find('#atlas-route').value='none';filterPlaces();view=fitAtlasPlaces(filtered,viewport,WORLD_BOUNDS);scheduleMap();}
    if (event.target.id === 'atlas-category') { category = event.target.value; filterPlaces(); }
    if (event.target.id === 'atlas-route') { route = event.target.value; level='all';find('#atlas-world-level').value='all';filterPlaces(); view = fitAtlasPlaces(filtered, viewport, WORLD_BOUNDS); scheduleMap(); }
  });
  dialog.addEventListener('pointerdown', pointerDown);
  dialog.addEventListener('pointermove', pointerMove);
  dialog.addEventListener('pointerup', pointerUp);
  dialog.addEventListener('pointercancel', pointerUp);
  dialog.addEventListener('wheel', wheel, { passive: false });
  return {
    open, close, isOpen: () => dialog.open,
    refresh() { if (dialog.open) { resizeObserver.disconnect(); render(); } },
    setFocus(id) { focused = placeById.has(id) ? id : null; }, updateCamera,
    destroy() { resizeObserver.disconnect(); cancelAnimationFrame(frame); if (dialog.open) dialog.close(); dialog.remove(); },
  };
}
