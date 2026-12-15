import { MYTH_EPISODES, mythEpisode } from './myth-episodes.js';
import { MYTH_BRIDGES } from './myth-bridges.js';
import { sampleMythNarrative } from './myth-narrative.js';
import { knowledge } from './world-lore.js';
import { pendingStoryEntries } from './story-atlas.js';
import { resetMythCaption, handleMythCaptionKey, captureMythCaption, restoreMythCaption } from './myth-caption-scroll.js';

// This interface owns no timer or progress currency. Camera views and narrative
// moments are independent; the host sends state from the world's shared clock.
export function createMythExperience({ element, tr, local, esc, number, icon, heading, sourceById, characterById, renderDestination, onFocus, onExit, onResearch, onCatalogue, onChange, getNarrativeState, onSeekBeat, onReplay, onMotion }) {
  let current = null, chapter = 0, disposed = false, narrativeState = null;
  const motif = id => MYTH_BRIDGES[id]?.icon || 'theatre';

  function applyNarrative(next, notify = true) {
    if (disposed || !current || next?.id !== current.id || !Number.isInteger(next.beatIndex) || !current.narrative.beats[next.beatIndex] || !Number.isFinite(next.time)) return false;
    const changed = narrativeState?.beatId !== next.beatId;
    narrativeState = { ...next, beat: current.narrative.beats[next.beatIndex], playing: Boolean(next.playing) };
    const { beat, beatIndex, time, progress, playing } = narrativeState;
    Object.assign(element.dataset, { mythId: current.id, shotIndex: String(chapter), beatId: beat.id,
      beatIndex: String(beatIndex), storyTime: time.toFixed(3), storyProgress: progress.toFixed(4), playing: String(playing) });
    const title = element.querySelector('#myth-beat-title'), text = element.querySelector('#myth-beat-text');
    if (title && title.textContent !== local(beat.title)) title.textContent = local(beat.title);
    if (text && text.textContent !== local(beat.text)) text.textContent = local(beat.text);
    if (changed) resetMythCaption(element);
    const position = element.querySelector('#myth-beat-position');
    const positionText = tr('لحظهٔ ','Moment ') + number(beatIndex + 1) + ' / ' + number(current.narrative.beats.length);
    if (position && position.textContent !== positionText) position.textContent = positionText;
    const bar = element.querySelector('#myth-progress');
    if (bar) { bar.value = progress; bar.setAttribute('aria-valuetext',local(beat.title) + ' · ' + number(Math.round(progress * 100)) + tr(' درصد',' percent')); }
    const previous = element.querySelector('[data-myth-control="beat-previous"]'), nextButton = element.querySelector('[data-myth-control="beat-next"]');
    if (previous) previous.disabled = beatIndex === 0;
    if (nextButton) nextButton.disabled = beatIndex === current.narrative.beats.length - 1;
    const motion = element.querySelector('[data-myth-control="motion"]');
    if (motion) {
      const label = playing ? tr('توقف حرکتِ صحنه','Pause scene motion') : tr('ادامهٔ حرکتِ صحنه','Resume scene motion');
      motion.setAttribute('aria-label',label); motion.setAttribute('title',label); motion.setAttribute('aria-pressed',String(playing));
      if (motion.dataset.playing !== String(playing)) { motion.dataset.playing = String(playing); motion.innerHTML = icon(playing ? 'pause' : 'play'); }
    }
    const status = element.querySelector('#myth-play-state');
    if (status) status.textContent = playing ? tr('در حال اجرا','Playing') : tr('متوقف','Paused');
    if (changed && notify) onChange?.();
    return true;
  }
  const updateNarrative = next => applyNarrative(next);
  function refreshNarrative() {
    const next = getNarrativeState?.();
    if (next?.id === current?.id) return applyNarrative(next);
    return false;
  }

  function render() {
    element.hidden = !current;
    document.body.classList.toggle('myth-mode', Boolean(current));
    if (!current) {
      element.replaceChildren();
      for (const key of ['mythId','shotIndex','beatId','beatIndex','storyTime','storyProgress','playing']) delete element.dataset[key];
      return;
    }
    const reading = captureMythCaption(element);
    const shot = current.shots[chapter];
    const host = getNarrativeState?.(), state = host?.id === current.id ? host : narrativeState?.id === current.id ? narrativeState : { ...sampleMythNarrative(current.id,0), playing: false };
    element.setAttribute('aria-label',local(current.title));
    element.innerHTML = `<div class="myth-player-heading"><span class="myth-emblem">${icon(motif(current.id))}</span><div><span class="myth-player-kicker">${esc(tr('روایت زنده','A LIVING MYTH'))}</span><strong>${esc(local(current.title))}</strong></div><button type="button" class="icon-button myth-source" data-myth-control="research" aria-label="${esc(tr('روایت و منابع','Story & sources'))}" title="${esc(tr('روایت و منابع','Story & sources'))}">${icon('book')}</button><button type="button" class="icon-button myth-exit" data-myth-control="exit" aria-label="${esc(tr('پایان تماشای روایت','Leave the story'))}">${icon('close')}</button></div>
      <div class="myth-caption myth-beat-copy" role="region" tabindex="0" aria-label="${esc(tr('متن لحظهٔ روایت؛ قابل پیمایش','Story moment text; scroll to read'))}" aria-live="polite" aria-atomic="true"><span id="myth-beat-position" class="myth-beat-position"></span><h2 id="myth-beat-title"></h2><p id="myth-beat-text"></p></div>
      <div class="myth-timeline"><progress id="myth-progress" max="1" value="0" aria-label="${esc(tr('پیشرویِ چرخهٔ روایت','Progress through the story cycle'))}"></progress><span id="myth-play-state"></span></div>
      <div class="myth-moment-controls" role="group" aria-label="${esc(tr('لحظه‌های روایت','Story moments'))}"><button type="button" data-myth-control="beat-previous">${esc(tr('لحظهٔ قبل','Previous moment'))}</button><button type="button" class="myth-motion" data-myth-control="motion"></button><button type="button" data-myth-control="replay">${esc(tr('از آغاز','Replay'))}</button><button type="button" data-myth-control="beat-next">${esc(tr('لحظهٔ بعد','Next moment'))}</button></div>
      <div class="myth-camera-heading"><span>${esc(tr('نمای دوربین','Camera view'))}</span><strong id="myth-shot-title">${esc(local(shot.title))}</strong></div>
      <div class="myth-chapters" role="group" aria-label="${esc(tr('سه زاویهٔ مستقلِ دوربین','Three independent camera views'))}">${current.shots.map((item,index)=>`<button type="button" data-myth-control="chapter" data-chapter="${index}" aria-pressed="${index===chapter}" ${index===chapter?'aria-current="step"':''} aria-label="${esc(tr('نمای ','View ')+number(index+1)+': '+local(item.title))}"><span>${number(index+1)}</span><span class="myth-view-name">${esc(local(item.title))}</span></button>`).join('')}</div>`;
    applyNarrative(state,false);
    restoreMythCaption(element,reading);
  }
  function start(id, index = 0) {
    const episode = mythEpisode(id);
    if (!episode || disposed) return false;
    const next = Math.max(0, Math.min(episode.shots.length - 1, Math.trunc(Number(index) || 0)));
    if (onFocus(id,next) === false) return false;
    if (current?.id !== id) narrativeState = null;
    current = episode; chapter = next; render(); onChange?.();
    return true;
  }
  function go(index) {
    if (!current) return;
    const id = current.id;
    if (start(id,index)) element.querySelector(`[data-myth-control="chapter"][data-chapter="${chapter}"]`)?.focus({preventScroll:true});
  }
  function seekMoment(index) {
    if (!current || disposed || !Number.isInteger(index) || !current.narrative.beats[index]) return false;
    if (onSeekBeat?.(current.id,index) !== true) return false;
    refreshNarrative();
    if (element.contains(document.activeElement) && document.activeElement.disabled) element.querySelector('[data-myth-control="replay"]')?.focus({preventScroll:true});
    return true;
  }
  function replay() {
    if (!current || disposed || onReplay?.(current.id) !== true) return false;
    refreshNarrative(); resetMythCaption(element); return true;
  }
  function stop() {
    if (!current) return;
    current = null; chapter = 0; narrativeState = null; render(); onChange?.();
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
    else if (action === 'beat-previous') seekMoment((narrativeState?.beatIndex || 0)-1);
    else if (action === 'beat-next') seekMoment((narrativeState?.beatIndex || 0)+1);
    else if (action === 'replay') replay();
    else if (action === 'motion') { onMotion?.(!narrativeState?.playing); refreshNarrative(); }
  }
  function keydown(event) {
    if (current && handleMythCaptionKey(event)) return;
    if (!current || event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const direction = document.documentElement.dir === 'rtl' ? -1 : 1;
    const camera = event.target.closest('.myth-chapters'), last = camera ? current.shots.length-1 : current.narrative.beats.length-1;
    const currentIndex = camera ? chapter : narrativeState?.beatIndex || 0;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : Math.max(0,Math.min(last,currentIndex+(event.key==='ArrowRight'?1:-1)*direction));
    if (camera) go(next); else seekMoment(next);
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
      `<section class="lore-section"><h2>${esc(tr('لحظه‌های این اجرا','Moments in this performance'))}</h2><ol class="myth-account">${episode.narrative.beats.map(beat=>`<li><h3>${esc(local(beat.title))}</h3><p>${esc(local(beat.text))}</p></li>`).join('')}</ol></section>`+
      `<section class="lore-section"><h2>${esc(tr('نماهای دوربین؛ زاویه‌های یک روایت','Camera views of the same account'))}</h2><ul class="myth-account">${episode.shots.map(shot=>`<li><h3>${esc(local(shot.title))}</h3><p>${esc(local(shot.text))}</p></li>`).join('')}</ul></section>`+
      `<section class="lore-section"><h2>${esc(tr('دربارهٔ این اقتباس','About this interpretation'))}</h2><p>${esc(local(episode.interpretation))}</p></section>`+
      `<section class="lore-section"><h2>${esc(tr('شخصیت‌های این روایت','The people in this account'))}</h2><div class="related-places">${episode.characterIds.map(id=>characterById.get(id)).filter(Boolean).map(person=>`<button type="button" data-action="lore-entry" data-kind="characters" data-id="${person.id}">${esc(local(person.title))}</button>`).join('')}</div></section>`+
      `<section class="lore-section"><h2>${esc(tr('شواهد باستانی و منابع','Ancient evidence & sources'))}</h2><ul class="source-links">${episode.sourceIds.map(id=>sourceById.get(id)).filter(Boolean).map(source=>`<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title || source.work)}</a><span dir="auto">${esc(source.passage)}</span></li>`).join('')}</ul></section>`+
      `<section class="myth-destinations"><span class="section-label">${esc(tr('از این روایت، به جهانِ کاریِ هادس','FROM THIS STORY TO HADES’S WORK'))}</span><h2>${esc(local(bridge.title))}</h2><p>${esc(local(bridge.text))}</p><div class="destination-list">${bridge.destinations.map(renderDestination).join('')}</div></section>`;
  }
  element.addEventListener('click',click); element.addEventListener('keydown',keydown);
  render();
  return { start,go,stop,exit,render,renderCatalogue,renderStudy,updateNarrative,seekMoment,replay,
    getState:()=>current?{id:current.id,chapter,regionId:current.regionId,beatId:narrativeState?.beatId,beatIndex:narrativeState?.beatIndex,time:narrativeState?.time,playing:narrativeState?.playing}:null,
    destroy(){disposed=true;stop();element.removeEventListener('click',click);element.removeEventListener('keydown',keydown);},
  };
}
