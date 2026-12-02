import { regionExploration, regionView, regionChapter } from './region-explorations.js';
import { WORLD_PLACES } from './world-plan.js';
import { CHAPTER_ROUTES } from './chapter-bookmarks.js';

import { NARRATIONS, renderNarration } from './narrations.js';

const places = new Map(WORLD_PLACES.map(place => [place.id, place]));

export function createPlaceExperience({element,tr,local,esc,number,icon,onView,onChange}) {
  let current=null;
  const placeTitle = id => local(places.get(id)?.title);
  function travelButton(id, direction) {
    const label=direction==='previous'?tr('مکان قبل','Previous place'):tr('مکان بعد','Next place');
    return `<button type="button" class="place-step place-step-${direction}" data-action="${id?'world-start':'world-overview'}" ${id?`data-region="${id}"`:''}><small>${esc(label)}</small><span>${esc(id?placeTitle(id):tr('نقشهٔ جهان','World overview'))}</span></button>`;
  }
  function render() {
    const entry=current&&regionExploration(current.id),view=current&&regionView(current.id,current.index);
    element.hidden=!view;
    document.body.classList.toggle('exploring-place',Boolean(view));
    if(!view){element.replaceChildren();onChange?.();return;}
    const place=places.get(current.id),chapter=regionChapter(current.id),route=CHAPTER_ROUTES[chapter.id],position=route.indexOf(current.id);
    const previous=route[position-1],next=route[position+1];
    const story=view.mythId?view:entry.views.find(item=>item.mythId);
    element.setAttribute('aria-label',local(place.title));
    element.innerHTML=`<div class="place-heading"><span class="place-emblem">${icon(entry.icon)}</span><div><small>${esc(local(chapter.title))}</small><strong>${esc(local(place.title))}</strong></div><button class="place-collapse" type="button" data-place-collapse aria-expanded="${!current.collapsed}" aria-controls="place-guide-detail" aria-label="${esc(current.collapsed?tr('بازکردن راهنمای مکان','Expand the place guide'):tr('جمع‌کردن راهنمای مکان','Minimize the place guide'))}">${icon(current.collapsed?'plus':'minus')}</button></div>
      <div class="place-detail" id="place-guide-detail">${entry.tradition?`<div class="place-tradition">${esc(local(entry.tradition))}</div>`:''}<div class="place-caption" aria-live="polite"><h2 id="place-view-title">${esc(local(view.title))}</h2><p>${esc(local(view.caption))}</p></div>
      ${renderNarration(NARRATIONS[current.id], "./codex/audio/")}
      <div class="place-views" role="group" aria-label="${esc(tr('نماهای این مکان','Views of this place'))}">${entry.views.map((v,i)=>`<button type="button" data-place-view="${i}" ${i===current.index?'aria-current="step"':''} aria-label="${esc(tr('نمای ','View ')+number(i+1)+': '+local(v.title))}"><span class="place-view-number" aria-hidden="true">${number(i+1)}</span><span>${esc(local(v.title))}</span></button>`).join('')}</div>
      <nav class="place-steps" aria-label="${esc(tr('ادامهٔ مسیر فصل','Continue the chapter route'))}">${travelButton(previous,'previous')}${travelButton(next,'next')}</nav>
      <div class="place-actions${story?' has-story':''}"><button type="button" class="place-source" data-action="lore-entry" data-kind="regions" data-id="${current.id}">${icon('book')}${esc(tr('روایت و منابع','Story & sources'))}</button>${story?`<button type="button" class="place-play" data-action="myth-start" data-myth="${story.mythId}" data-chapter="${story.mythShot||0}">${icon('play')}${esc(tr('افسانهٔ زنده','Living myth'))}</button>`:''}<button type="button" class="place-route-toggle" data-place-route aria-expanded="${current.routeOpen}" aria-controls="place-itinerary">${icon('route')}<span>${esc(tr('مسیر فصل','Chapter route'))}</span><span class="place-route-count" dir="ltr">${number(position+1)}/${number(route.length)}</span></button></div>
      <div class="place-itinerary" id="place-itinerary" ${current.routeOpen?'':'hidden'}><p>${esc(tr('هر مکان را می‌توانی مستقیم انتخاب کنی.','Choose any place to travel directly.'))}</p><ol>${route.map((id,i)=>`<li><button type="button" data-action="world-start" data-region="${id}" ${id===current.id?'aria-current="location"':''}><span class="place-stop-number" aria-hidden="true">${number(i+1)}</span><span>${esc(placeTitle(id))}</span>${id===current.id?`<span class="sr-only">${esc(tr('مکان فعلی','Current location'))}</span>`:''}</button></li>`).join('')}</ol></div></div>`;
    element.classList.toggle('is-collapsed',Boolean(current.collapsed));
    onChange?.();
  }
  function update(id,index) {
    if(!regionExploration(id)){if(current){current=null;render();}return;}
    const same=current?.id===id;
    current={id,index:Number.isInteger(index)&&regionView(id,index)?index:same?current.index:0,collapsed:same?current.collapsed:false,routeOpen:same?current.routeOpen:false};
    render();
    // A new place starts at its heading; switching views or language in the
    // same place keeps the reader's position in the compact scrollable guide.
    if(!same)element.scrollTop=0;
  }
  function choose(index) {
    if(!current||!regionView(current.id,index))return;
    if(onView(current.id,index)!==false)element.querySelector(`[data-place-view="${index}"]`)?.focus({preventScroll:true});
  }
  function click(event){
    const view=event.target.closest('[data-place-view]');
    if(view){choose(Number(view.dataset.placeView));return;}
    if(event.target.closest('[data-place-collapse]')&&current){current.collapsed=!current.collapsed;render();element.querySelector('[data-place-collapse]')?.focus({preventScroll:true});return;}
    if(event.target.closest('[data-place-route]')&&current){current.routeOpen=!current.routeOpen;render();const toggle=element.querySelector('[data-place-route]');toggle?.focus({preventScroll:true});if(current.routeOpen)element.querySelector('#place-itinerary')?.scrollIntoView({block:'nearest',behavior:'instant'});}
  }
  function key(event){
    if(!current||!event.target.closest('[data-place-view]')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    const views=regionExploration(current.id).views,rtl=document.documentElement.dir==='rtl';
    const direction=event.key===(rtl?'ArrowLeft':'ArrowRight')?1:-1;
    choose(event.key==='Home'?0:event.key==='End'?views.length-1:(current.index+direction+views.length)%views.length);
  }
  element.addEventListener('click',click);element.addEventListener('keydown',key);
  return {update,render,getState:()=>current&&({...current}),destroy(){element.removeEventListener('click',click);element.removeEventListener('keydown',key);element.replaceChildren();document.body.classList.remove('exploring-place');}};
}
