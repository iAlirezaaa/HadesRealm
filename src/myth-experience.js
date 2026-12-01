import { MYTH_EPISODES, mythEpisode } from './myth-episodes.js';
import { MYTH_BRIDGES } from './myth-bridges.js';
import { knowledge } from './world-lore.js';
import { pendingStoryEntries } from './story-atlas.js';

// This interface owns no scene timer or progress currency. Choosing a chapter
// changes the actual 3D camera; animation stays on the world's shared clock.
export function createMythExperience({ element, tr, local, esc, number, icon, heading, sourceById, characterById, renderDestination, onFocus, onExit, onResearch, onCatalogue, onChange }) {
  let current = null, chapter = 0, disposed = false;
  const motif = id => MYTH_BRIDGES[id]?.icon || 'theatre';

  function render() {
    element.hidden = !current;
    document.body.classList.toggle('myth-mode', Boolean(current));
    if (!current) { element.replaceChildren(); return; }
    const shot = current.shots[chapter];
    element.setAttribute('aria-label',local(current.title));
    element.innerHTML = `<div class="myth-player-heading"><span class="myth-emblem">${icon(motif(current.id))}</span><div><span class="myth-player-kicker">${esc(tr('روایت زنده','A LIVING MYTH'))}</span><strong>${esc(local(current.title))}</strong></div><button type="button" class="icon-button myth-exit" data-myth-control="exit" aria-label="${esc(tr('پایان تماشای روایت','Leave the story'))}">${icon('close')}</button></div>
      <div class="myth-caption" aria-live="polite"><h2 id="myth-shot-title">${esc(local(shot.title))}</h2><p>${esc(local(shot.text))}</p></div>
      <div class="myth-chapters" role="group" aria-label="${esc(tr('پرده‌های روایت','Story chapters'))}">${current.shots.map((item,index)=>`<button type="button" data-myth-control="chapter" data-chapter="${index}" ${index===chapter?'aria-current="step"':''} aria-label="${esc(tr('پردهٔ ','Chapter ')+number(index+1)+': '+local(item.title))}"><span>${number(index+1)}</span><i aria-hidden="true"></i></button>`).join('')}</div>
      <div class="myth-player-actions"><button type="button" class="myth-secondary" data-myth-control="previous" ${chapter===0?'disabled':''}>${esc(tr('پردهٔ قبل','Previous'))}</button><button type="button" class="myth-next" data-myth-control="next">${esc(chapter===current.shots.length-1?tr('افسانهٔ دیگر','Another myth'):tr('پردهٔ بعد','Next chapter'))}</button><button type="button" class="myth-source" data-myth-control="research" aria-label="${esc(tr('روایت و منابع','Story & sources'))}">${icon('book')}<span>${esc(tr('روایت و منابع','Story & sources'))}</span></button></div>`;
  }
  function start(id, index = 0) {
    const episode = mythEpisode(id);
    if (!episode || disposed) return false;
    const next = Math.max(0, Math.min(episode.shots.length - 1, Math.trunc(Number(index) || 0)));
    if (onFocus(id,next) === false) return false;
    current = episode; chapter = next; render(); onChange?.();
    return true;
  }
  function go(index) {
    if (!current) return;
    const id = current.id;
    if (start(id,index)) element.querySelector('[data-myth-control="next"]').focus({preventScroll:true});
  }
  function stop() {
    if (!current) return;
    current = null; chapter = 0; render(); onChange?.();
  }
  function exit() {
    const region = current?.regionId;
    stop(); onExit(region);
  }
  function click(event) {
    const target = event.target.closest('[data-myth-control]');
    if (!target || target.disabled || !current) return;
    const action = target.dataset.mythControl;
    if (action === 'exit') exit();
    else if (action === 'research') onResearch(current.id);
    else if (action === 'chapter') go(Number(target.dataset.chapter));
    else if (action === 'previous') go(chapter-1);
    else if (action === 'next') chapter < current.shots.length-1 ? go(chapter+1) : onCatalogue();
  }
  function keydown(event) {
    if (!current || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const direction = document.documentElement.dir === 'rtl' ? -1 : 1;
    go(chapter+(event.key==='ArrowRight'?1:-1)*direction);
  }
  function renderCatalogue() {
    const pending=pendingStoryEntries(knowledge.stories,MYTH_EPISODES);
    return heading('theatre',tr('افسانه‌ها زنده‌اند','The myths are alive'),tr('به دلِ صحنه برو؛ پیکره‌ها، حرکت و سه قاب، هر روایت را پیش روی تو باز می‌کنند.','Enter the scene. Figures, movement and three views unfold each account before you.'),number(MYTH_EPISODES.length)+' '+tr('صحنهٔ زنده در جهان زیرین','LIVING SCENES BENEATH THE EARTH'))+
      `<div class="myth-catalogue">${MYTH_EPISODES.map(episode=>`<button class="myth-card myth-card-${episode.id}" type="button" data-action="myth-start" data-myth="${episode.id}"><span class="myth-card-emblem">${icon(motif(episode.id))}</span><span class="myth-card-copy"><strong>${esc(local(episode.title))}</strong><span>${esc(local(episode.subtitle))}</span><small>${esc(tr('تماشای روایت سه‌بعدی','Explore the 3D story'))}</small></span><span class="myth-card-play">${icon('play')}</span></button>`).join('')}</div>`+
      (pending.length?`<section class="lore-section"><h2>${esc(tr('روایت‌های قابل مطالعه و کاوش','Stories to read & explore'))}</h2><p>${esc(tr('صحنه‌های اختصاصی این روایت‌ها هنوز در دست ساخت‌اند؛ متن و مکان‌های مرتبط اکنون در دسترس‌اند.','Dedicated tableaux for these accounts are still planned; their texts and related map locations are available now.'))}</p><div class="myth-catalogue">${pending.map(story=>`<button class="myth-card" type="button" data-action="lore-entry" data-kind="stories" data-id="${esc(story.id)}"><span class="myth-card-emblem">${icon('book')}</span><span class="myth-card-copy"><strong>${esc(local(story.title))}</strong><small>${esc(tr('خواندن و دیدن مکان‌ها','Read & locate places'))}</small></span></button>`).join('')}</div></section>`:'')+
      `<p class="panel-note">${esc(tr('این صحنه‌ها اقتباسِ امروزی از متن‌ها و آثار باستانی‌اند. منابع و تفاوت روایت‌ها کنار هر صحنه در دسترس‌اند.','These scenes are contemporary interpretations of ancient texts and objects. Sources and differences between accounts accompany each scene.'))}</p>`;
  }
  function renderStudy(id) {
    const episode = mythEpisode(id);
    if (!episode) return renderCatalogue();
    const bridge = MYTH_BRIDGES[id];
    return `<button type="button" class="text-button" data-action="myths">${icon('theatre')}${esc(tr('همهٔ افسانه‌ها','All myths'))}</button>`+
      heading(motif(id),local(episode.title),local(episode.subtitle),local(episode.tradition))+
      `<button type="button" class="primary-button lore-focus" data-action="myth-start" data-myth="${id}" data-chapter="${current?.id===id?chapter:0}">${icon('play')}${esc(tr('رفتن به صحنه','Enter the scene'))}</button>`+
      `<ol class="myth-account">${episode.shots.map(shot=>`<li><h2>${esc(local(shot.title))}</h2><p>${esc(local(shot.text))}</p></li>`).join('')}</ol>`+
      `<section class="lore-section"><h2>${esc(tr('دربارهٔ این اقتباس','About this interpretation'))}</h2><p>${esc(local(episode.interpretation))}</p></section>`+
      `<section class="lore-section"><h2>${esc(tr('شخصیت‌های این روایت','The people in this account'))}</h2><div class="related-places">${episode.characterIds.map(id=>characterById.get(id)).filter(Boolean).map(person=>`<button type="button" data-action="lore-entry" data-kind="characters" data-id="${person.id}">${esc(local(person.title))}</button>`).join('')}</div></section>`+
      `<section class="lore-section"><h2>${esc(tr('شواهد باستانی و منابع','Ancient evidence & sources'))}</h2><ul class="source-links">${episode.sourceIds.map(id=>sourceById.get(id)).filter(Boolean).map(source=>`<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title || source.work)}</a><span dir="auto">${esc(source.passage)}</span></li>`).join('')}</ul></section>`+
      `<section class="myth-destinations"><span class="section-label">${esc(tr('از این روایت، به جهانِ کاریِ هادس','FROM THIS STORY TO HADES’S WORK'))}</span><h2>${esc(local(bridge.title))}</h2><p>${esc(local(bridge.text))}</p><div class="destination-list">${bridge.destinations.map(renderDestination).join('')}</div></section>`;
  }
  element.addEventListener('click',click); element.addEventListener('keydown',keydown);
  render();
  return { start,go,stop,exit,render,renderCatalogue,renderStudy,
    getState:()=>current?{id:current.id,chapter,regionId:current.regionId}:null,
    destroy(){disposed=true;stop();element.removeEventListener('click',click);element.removeEventListener('keydown',keydown);},
  };
}
