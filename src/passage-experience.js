import { WORLD_PASSAGES, WORLD_PORTALS, WORLD_LEVELS, WORLD_THRESHOLDS, getPassage } from './world-passages.js';

export function createPassageExperience({element,tr,local,esc,number,icon,heading,sourceById,getState,onFocus,onMode,onSeek,onReverse,onPlay,onExit,onCatalogue,onRead,onAtlas,onChange}) {
  let current=null,lastSignature='',disposed=false;
  const annotations=document.getElementById('passage-annotations');
  const portal=id=>WORLD_PORTALS.find(item=>item.id===id);
  const level=id=>local(WORLD_LEVELS.find(item=>item.id===id)?.title);
  const modes=()=>[['surface',tr('دهانه','Entrance')],['section',tr('برش طبقات','Section')],['walk',tr('داخل گذرگاه','Inside')]];
  const checkpoints=()=>{
    if(!current)return [];
    const items=getPassage(current.id).checkpoints;
    return current.reverse?[...items].reverse().map(item=>({...item,progress:1-item.progress})):items;
  };
  function render() {
    const active=element.contains(document.activeElement)?document.activeElement:null;
    const focusControl=active?.dataset.passageControl,focusMode=active?.dataset.passageMode;
    element.hidden=!current;document.body.classList.toggle('passage-mode',Boolean(current));
    if(annotations)annotations.hidden=!current||current.mode!=='section';
    if(!current){element.replaceChildren();annotations?.replaceChildren();return;}
    const route=getPassage(current.id);
    const start=portal(current.reverse?route.to:route.from),end=portal(current.reverse?route.from:route.to);
    element.setAttribute('aria-label',local(route.title));
    element.innerHTML=`<div class="passage-heading"><span class="passage-symbol">${icon('gates')}</span><div><span class="passage-kicker">${esc(tr('راهِ میان جهان‌ها','BETWEEN THE WORLDS'))}</span><h2>${esc(local(route.title))}</h2></div><button class="icon-button" type="button" data-passage-control="exit" aria-label="${esc(tr('خروج از گذرگاه','Leave passage'))}">${icon('close')}</button></div>
      <p class="passage-endpoints"><span>${esc(local(start.title))}</span><span aria-hidden="true">${document.documentElement.dir==='rtl'?'←':'→'}</span><span>${esc(local(end.title))}</span></p>
      <div class="passage-modes" role="group" aria-label="${esc(tr('نمای گذرگاه','Passage view'))}">${modes().map(([id,title])=>`<button type="button" data-passage-control="mode" data-passage-mode="${id}" aria-pressed="${current.mode===id}">${esc(title)}</button>`).join('')}</div>
      <p class="passage-view-note">${esc(current.mode==='surface'?tr('دهانه و پاگرد ورود؛ ارتفاع‌ها از سطح مرجع پروژه سنجیده می‌شوند.','The entrance and its landing; elevations use the project’s reference plane.'):current.mode==='section'?tr('سنگ پیرامون کنار رفته تا راه و اختلاف تراز خوانا باشد.','Surrounding rock is cut away to reveal the route and changes of level.'):tr('از روی کفِ گذرگاه پیش برو؛ لغزنده یا ایستگاه بعد را انتخاب کن.','Follow the passage floor; use the slider or the next stop.'))}</p>
      <div class="passage-progress"><label for="passage-progress">${esc(tr('جای تو در مسیر','Your place on the route'))}<output id="passage-progress-value"></output></label><input id="passage-progress" type="range" min="0" max="1000" step="1" value="${Math.round(current.progress*1000)}" ${current.mode==='surface'?'disabled':''}><div class="passage-position"><span id="passage-level"></span><span id="passage-elevation"></span></div></div>
      <div class="passage-transport"><button type="button" data-passage-control="previous" aria-label="${esc(tr('ایستگاه قبل','Previous stop'))}">${icon('chevron')}<span>${esc(tr('قبل','Previous'))}</span></button><button class="passage-play" type="button" data-passage-control="play"></button><button type="button" data-passage-control="next" aria-label="${esc(tr('ایستگاه بعد','Next stop'))}"><span>${esc(tr('بعد','Next'))}</span>${icon('chevron')}</button><button type="button" data-passage-control="reverse" aria-label="${esc(tr('عوض‌کردن جهت مسیر','Reverse the route'))}">${icon('route')}</button></div>
      <div class="passage-links"><button type="button" data-passage-control="atlas" aria-label="${esc(tr('بازکردن نقشهٔ بزرگ','Open the full map'))}">${icon('compass')}</button><button type="button" data-passage-control="catalogue">${esc(tr('همهٔ گذرگاه‌ها','All passages'))}</button><button type="button" data-passage-control="read">${icon('book')}${esc(tr('روایت و منابع','Story & sources'))}</button></div>`;
    if(annotations)annotations.innerHTML='<span class="passage-level-marker" data-passage-endpoint="0"></span><span class="passage-level-marker" data-passage-endpoint="1"></span>';
    update(current);onChange?.();
    if(focusControl)element.querySelector(focusMode?`[data-passage-mode="${focusMode}"]`:`[data-passage-control="${focusControl}"]`)?.focus({preventScroll:true});
  }
  function update(state) {
    if(disposed)return;
    const signature=state?`${state.id}:${state.mode}:${state.reverse}`:'';
    current=state;
    if(signature!==lastSignature){lastSignature=signature;render();return;}
    if(!current)return;
    if(annotations) {
      annotations.hidden=current.mode!=='section';
      for(const [index,endpoint] of (current.endpoints||[]).entries()) {
        const label=annotations.querySelector(`[data-passage-endpoint="${index}"]`);if(!label)continue;
        label.hidden=!endpoint.visible;label.style.left=`${endpoint.x}px`;label.style.top=`${endpoint.y}px`;
        label.textContent=`${level(endpoint.levelId)} · ${number(Math.round(endpoint.elevation*10)/10)}`;
      }
    }
    element.dataset.passage=current.id;element.dataset.mode=current.mode;element.dataset.progress=current.progress.toFixed(4);
    element.dataset.playing=String(Boolean(current.playing&&current.motion));
    const stops=checkpoints();
    const stop=[...stops].reverse().find(item=>item.progress<=current.progress+.0001)||stops[0];
    const progress=element.querySelector('#passage-progress');
    if(progress){progress.value=Math.round(current.progress*1000);progress.setAttribute('aria-valuetext',`${number(Math.round(current.progress*100))}${tr('٪','%')} · ${local(stop?.title)}`);}
    element.querySelector('#passage-progress-value').textContent=`${number(Math.round(current.progress*100))}${tr('٪','%')}`;
    element.querySelector('#passage-level').textContent=local(stop?.title)||level(current.levelId);
    element.querySelector('#passage-elevation').textContent=Number.isFinite(current.elevation)?tr('تراز ','Elevation ')+number(Math.round(current.elevation*10)/10):'';
    const play=element.querySelector('[data-passage-control="play"]');
    play.disabled=current.mode==='surface';play.setAttribute('aria-pressed',String(Boolean(current.playing&&current.motion)));
    play.innerHTML=icon(current.playing&&current.motion?'pause':'play')+`<span>${esc(current.playing&&current.motion?tr('توقف','Pause'):current.progress===1?tr('دوباره','Replay'):tr('حرکت در مسیر','Follow route'))}</span>`;
    for(const direction of ['previous','next'])element.querySelector(`[data-passage-control="${direction}"]`).disabled=current.mode==='surface'||!stops.some(item=>direction==='previous'?item.progress<current.progress-.001:item.progress>current.progress+.001);
  }
  function start(id,mode='section') {
    if(disposed||!getPassage(id)||onFocus(id,{mode})===false)return false;
    update(getState());return true;
  }
  function stop() {lastSignature='';current=null;render();}
  function exit() {const id=current?.id;stop();onExit(id);}
  function click(event) {
    const button=event.target.closest('[data-passage-control]');if(!current||!button||button.disabled)return;
    const action=button.dataset.passageControl;
    if(action==='exit'){exit();return;}
    if(action==='atlas'){onAtlas();return;}
    if(action==='catalogue'){onCatalogue();return;}
    if(action==='read'){onRead(getPassage(current.id));return;}
    if(action==='mode')onMode(button.dataset.passageMode);
    if(action==='reverse')onReverse();
    if(action==='play')onPlay(!(current.playing&&current.motion));
    if(action==='previous'||action==='next') {
      const stops=checkpoints(),next=action==='previous'?[...stops].reverse().find(item=>item.progress<current.progress-.001):stops.find(item=>item.progress>current.progress+.001);
      if(next)onSeek(next.progress);
    }
    update(getState());
  }
  function input(event){if(event.target.id==='passage-progress'){onSeek(Number(event.target.value)/1000);update(getState());}}
  function keydown(event){if(event.key==='Escape'){event.preventDefault();event.stopPropagation();exit();}else if(event.target.tagName==='INPUT')event.stopPropagation();}
  function renderCatalogue() {
    return heading('gates',tr('راه‌های میان جهان‌ها','Passages between worlds'),tr('دهانه‌ها را ببین، برشِ طبقات را بخوان و مسیر را از داخل دنبال کن. تاینارون و آورِنوس دو ورودی جغرافیایی‌اند؛ راه‌های پسوخه و اورفئوس خوانش‌های رواییِ تاینارون‌اند.','Explore entrances, read each section, and follow the route from inside. Taenarum and Avernus are the two geographical entrances; Psyche and Orpheus follow narrative branches of Taenarum.'),tr('سطح · جهان زیرین · تارتاروس','SURFACE · UNDERWORLD · TARTARUS'))+
      `<div class="passage-catalogue">${WORLD_PASSAGES.map(route=>`<article class="passage-card"><span class="passage-tradition">${esc(local(route.tradition))}</span><h2>${esc(local(route.title))}</h2><div class="passage-card-levels">${route.levels.map(id=>`<span>${esc(level(id))}</span>`).join('<i aria-hidden="true">↔</i>')}</div><p>${esc(local(route.notes))}</p><div><button class="primary-button" type="button" data-action="passage-start" data-passage="${route.id}">${icon('gates')}${esc(tr('بازکردن گذرگاه','Open passage'))}</button><button class="text-button" type="button" data-action="passage-study" data-passage="${route.id}">${icon('book')}${esc(tr('شواهد','Evidence'))}</button></div></article>`).join('')}</div>`+
      `<section class="lore-section"><h2>${esc(tr('دروازه‌ها و آستانه‌های روایت','Gates and narrative thresholds'))}</h2><p>${esc(tr('همهٔ دروازه‌ها یک تونل جغرافیایی نیستند. دروازهٔ خورشید با دروازه‌های شاخ و عاج، متن و کارکرد یکسان ندارد.','Not every gate is a geographical tunnel. The gates of the Sun and the gates of horn and ivory have distinct textual settings and functions.'))}</p><div class="related-places">${WORLD_THRESHOLDS.map(item=>`<button type="button" data-action="focus-region" data-region="${item.regionId}">${icon('gates')}${esc(local(item.title))}</button><p>${esc(local(item.note))}</p>`).join('')}</div></section>`+
      `<p class="panel-note">${esc(tr('ارتفاع‌ها، اتصال شاخه‌ها و شکل تونل‌ها طراحیِ HadesRealm هستند. متن‌های باستانی نقشه‌ای واحد از جهان زیرین نمی‌دهند؛ بازگشت آزاد در این نما امکانِ کاوش است و برای همهٔ شخصیت‌ها ادعای روایی نیست.','Elevations, branch connections and tunnel forms are HadesRealm’s design. Ancient texts do not supply a single underworld map. Free reverse navigation is an exploration tool, not a claim about every character’s journey.'))}</p>`;
  }
  function renderStudy(id) {
    const route=getPassage(id);if(!route)return renderCatalogue();
    return heading('gates',local(route.title),local(route.designNote),local(route.tradition))+`<button class="primary-button" type="button" data-action="passage-start" data-passage="${route.id}">${icon('play')}${esc(tr('ورود به گذرگاه','Enter passage'))}</button><p class="passage-source-note">${esc(local(route.notes))}</p><ol class="passage-stop-list">${route.checkpoints.map(point=>`<li>${esc(local(point.title))}</li>`).join('')}</ol><section class="lore-section"><h2>${esc(tr('شواهد باستانی','Ancient evidence'))}</h2><ul class="source-links">${route.sourcePassages.map(reference=>({source:sourceById.get(reference.id),passage:reference.passage})).filter(item=>item.source).map(({source,passage})=>`<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title||source.work)}</a><span dir="auto">${esc(passage)}</span></li>`).join('')}</ul></section><button class="text-button" type="button" data-action="passages">${esc(tr('همهٔ گذرگاه‌ها','All passages'))}</button>`;
  }
  element.addEventListener('click',click);element.addEventListener('input',input);element.addEventListener('keydown',keydown);
  return {start,stop,exit,render,update,renderCatalogue,renderStudy,getState:()=>current&&{...current},destroy(){disposed=true;stop();element.removeEventListener('click',click);element.removeEventListener('input',input);element.removeEventListener('keydown',keydown);}};
}
