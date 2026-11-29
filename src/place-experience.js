import { regionExploration, regionView, nextShadePlace } from './region-explorations.js';
import { WORLD_PLACES } from './world-plan.js';

export function createPlaceExperience({element,tr,local,esc,number,icon,onView,onChange}) {
  let current=null;
  function render() {
    const entry=current&&regionExploration(current.id),view=current&&regionView(current.id,current.index);
    element.hidden=!view;
    document.body.classList.toggle('exploring-place',Boolean(view));
    if(!view){element.replaceChildren();onChange?.();return;}
    const place=WORLD_PLACES.find(p=>p.id===current.id),next=nextShadePlace(current.id);
    element.setAttribute('aria-label',local(place.title));
    element.innerHTML=`<div class="place-heading"><span class="place-emblem">${icon(entry.icon)}</span><div><small>${esc(tr('فصل سایه‌ها','THE SHADES'))}</small><strong>${esc(local(place.title))}</strong></div><button class="place-collapse" type="button" data-place-collapse aria-label="${esc(tr('جمع‌کردن راهنمای مکان','Minimize the place guide'))}">${icon('minus')}</button></div>
      <div class="place-detail"><h2 id="place-view-title">${esc(local(view.title))}</h2><p>${esc(local(view.caption))}</p>
      <div class="place-views" role="group" aria-label="${esc(tr('نماهای این مکان','Views of this place'))}">${entry.views.map((v,i)=>`<button type="button" data-place-view="${i}" ${i===current.index?'aria-current="step"':''} aria-label="${esc(tr('نمای ','View ')+number(i+1)+': '+local(v.title))}"><span>${number(i+1)}</span><i aria-hidden="true"></i></button>`).join('')}</div>
      <div class="place-actions"><button type="button" class="place-story" data-action="lore-entry" data-kind="regions" data-id="${current.id}">${icon('book')}${esc(tr('روایت و منابع','Story & sources'))}</button>${next?`<button type="button" class="place-continue" data-action="world-start" data-region="${next}">${esc(next==='palace'?tr('ورود به بارگاه','Enter the court'):tr('مکان بعدی','Next place'))}</button>`:''}</div></div>`;
    element.classList.toggle('is-collapsed',Boolean(current.collapsed));
    const toggle=element.querySelector('[data-place-collapse]');
    toggle.innerHTML=icon(current.collapsed?'plus':'minus');
    toggle.setAttribute('aria-expanded',String(!current.collapsed));
    toggle.setAttribute('aria-label',current.collapsed?tr('بازکردن راهنمای مکان','Expand the place guide'):tr('جمع‌کردن راهنمای مکان','Minimize the place guide'));
    onChange?.();
  }
  function update(id,index) {
    if(!regionExploration(id)){if(current){current=null;render();}return;}
    const same=current?.id===id;
    current={id,index:Number.isInteger(index)&&regionView(id,index)?index:same?current.index:0,collapsed:same?current.collapsed:false};
    render();
  }
  function choose(index) {
    if(!current||!regionView(current.id,index))return;
    if(onView(current.id,index)!==false)element.querySelector(`[data-place-view="${index}"]`)?.focus({preventScroll:true});
  }
  function click(event){
    const view=event.target.closest('[data-place-view]');
    if(view){choose(Number(view.dataset.placeView));return;}
    if(event.target.closest('[data-place-collapse]')&&current){current.collapsed=!current.collapsed;render();element.querySelector('[data-place-collapse]')?.focus({preventScroll:true});}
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
