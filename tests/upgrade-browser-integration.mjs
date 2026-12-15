import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
import {mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {regionView} from '../src/region-explorations.js';
import {REGIONAL_LANGUAGE_PHASES,regionalLanguageFile,verifyRegionalLanguageEvidence} from '../scripts/regional-language-evidence.mjs';

const knowledge=JSON.parse(readFileSync(new URL('../src/mythology/knowledge.json',import.meta.url)));

// Exercise the real controls and emitted minimap state, without a production
// test hook. Both WebGL and SVG use this same camera and story navigation.
export async function verifyUpgrade({page,mode,ready}) {
  const settle=async()=>{await ready();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));};
  const setLanguage=async language=>{if(await page.locator('html').getAttribute('lang')!==language)await page.locator('#language').click();await settle();};
  const originalLanguage=await page.locator('html').getAttribute('lang');
  const result={stories:[],cameraLock:{},sourcebookEnglish:0};
  await setLanguage('en');
  for(const story of knowledge.stories) {
    const episode=MYTH_EPISODES.find(candidate=>candidate.storyId===story.id);
    assert.ok(episode,'Every researched story needs a real episode');
    await page.locator('#nav-codex').click();
    await page.locator('[data-action="codex-category"][data-category="stories"]').click();
    await page.locator('.codex-entry[data-kind="stories"][data-id="'+story.id+'"]').click();
    const english=await page.locator('#panel-body .lore-section p[lang="en"][dir="ltr"]').allTextContents();
    assert.ok(english.includes(story.summaryEn),story.id+': full English account is available in the actual codex');
    assert.ok(english.includes(story.designNoteEn),story.id+': interpretation remains distinct in English');
    await page.locator('#panel-body [data-action="myth-start"][data-myth="'+episode.id+'"]').click();await settle();
    assert.equal(await page.locator('#myth-player').getAttribute('data-myth-id'),episode.id);
    assert.equal(await page.locator('#myth-shot-title').textContent(),episode.shots[0].title.en);
    await page.locator('[data-myth-control="exit"]').click();await settle();
    assert.ok(await page.locator('[data-map-region="'+episode.regionId+'"]').evaluate(element=>element.classList.contains('is-current')));
    result.stories.push({id:story.id,episode:episode.id,region:episode.regionId,english:true,entryAndExit:true});
    console.log(mode.id,'bilingual story',story.id,'verified');
  }
  // The printable reader must retain the same accounts as the interactive UI.
  const reader=await page.context().newPage();
  try {
    await reader.goto(new URL('codex/',page.url()).href,{waitUntil:'domcontentloaded'});
    for(const story of knowledge.stories) {
      const entry=reader.locator('#story-'+story.id+' .english-reading');
      assert.equal(await entry.getAttribute('lang'),'en');assert.equal(await entry.getAttribute('dir'),'ltr');
      assert.ok((await entry.textContent()).includes(story.summaryEn));result.sourcebookEnglish++;
    }
  }finally{await reader.close();await page.bringToFront();}
  await setLanguage(originalLanguage);
  result.cameraLock=await verifyCameraLock({page,mode,ready});
  result.regionalLanguage=await verifyRegionalLanguage({page,mode,ready});
  return result;
}

// Shared with the focused SVG diagnostic; the full release matrix still calls
// exactly these same UI assertions after the bilingual story traversal.
export async function verifyCameraLock({page,mode,ready,checkpoint=async phase=>console.log(mode.id,'camera checkpoint',phase)}) {
  const settle=async()=>{await ready();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));};
  await checkpoint('prepare-camera');
  if(await page.locator('#close-panel').isVisible())await page.locator('#close-panel').click();
  await page.locator('#reset-camera').click();await settle();
  if(await page.locator('#motion-toggle').getAttribute('data-playing')==='true')await page.locator('#motion-toggle').click();
  if(await page.locator('#navigation-mode').getAttribute('aria-pressed')==='true')await page.locator('#navigation-mode').click();
  const marker=async()=>{
    const transform=await page.locator('#minimap-camera').getAttribute('transform');
    const values=transform.match(/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)/);
    assert.ok(values,'The rendered minimap exposes the actual camera target and heading');
    return {x:Number(values[1]),z:Number(values[2]),heading:Number(values[3])};
  };
  const delta=(a,b)=>Math.abs(((a-b+540)%360)-180);
  const drag=async({button='left',modifier=null}={})=>{
    // Previous story navigation can leave the mobile Atlas expanded across
    // the viewport center. Exercise OrbitControls on an actual canvas path,
    // including a small edge clearance, rather than dragging a HUD control.
    const path=await page.evaluate(()=>{
      const canvas=document.getElementById('world-canvas'),rect=canvas.getBoundingClientRect();
      const dx=Math.min(70,innerWidth*.16),dy=24;
      const preferred={x:innerWidth*.5,y:Math.max(190,innerHeight*.3)};
      const clear=({x,y})=>Array.from({length:7},(_,i)=>({x:x+dx*i/6,y:y+dy*i/6})).every(point=>
        [[0,0],[-3,0],[3,0],[0,-3],[0,3]].every(([ox,oy])=>document.elementFromPoint(point.x+ox,point.y+oy)===canvas));
      if(clear(preferred))return {...preferred,dx,dy};
      const rows=[preferred.y];for(let y=rect.top+16;y<rect.bottom-dy-16;y+=24)rows.push(y);
      for(const y of rows)for(let x=rect.left+16;x<rect.right-dx-16;x+=24)if(clear({x,y}))return {x,y,dx,dy};
      return null;
    });
    assert.ok(path,mode.id+': camera gestures need an uncovered canvas path');
    const {x,y,dx,dy}=path;
    if(modifier)await page.keyboard.down(modifier);
    try{
      await page.mouse.move(x,y);
      assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)===document.getElementById('world-canvas'),path),true,'The drag must begin on the actual world canvas');
      await page.mouse.down({button});await page.mouse.move(x+dx,y+dy,{steps:6});await page.mouse.up({button});
    }
    finally{if(modifier)await page.keyboard.up(modifier);}
    await settle();
  };
  await checkpoint('locked-left-drag');
  const before=await marker();await drag();const panned=await marker();
  assert.ok(delta(before.heading,panned.heading)<.15,'Locked left drag must preserve the camera heading');
  assert.ok(Math.hypot(before.x-panned.x,before.z-panned.z)>.1,'Locked mode must retain actual travel');
  await checkpoint('locked-right-drag');
  await drag({button:'right'});const right=await marker();
  assert.ok(delta(panned.heading,right.heading)<.15,'Right drag must not bypass the camera lock');
  await checkpoint('locked-control-drag');
  await drag({modifier:'Control'});const modified=await marker();
  assert.ok(delta(right.heading,modified.heading)<.15,'Modifier drag must not bypass the camera lock');
  const labelPositions=()=>page.locator('#landmark-labels .landmark-label').evaluateAll(elements=>Object.fromEntries(elements.filter(el=>!el.hidden&&el.getClientRects().length).map(el=>{const r=el.getBoundingClientRect();return [el.dataset.landmark,[r.left,r.top]];})));
  await checkpoint('locked-zoom');
  const beforeZoom=await labelPositions();await page.locator('#zoom-in').click();await settle();const afterZoom=await labelPositions();
  assert.ok(Object.entries(beforeZoom).some(([id,point])=>afterZoom[id]&&Math.hypot(point[0]-afterZoom[id][0],point[1]-afterZoom[id][1])>2),'Locked mode retains real zoom');
  assert.ok(delta(modified.heading,(await marker()).heading)<.15);
  await checkpoint('unlocked-orbit');
  await page.locator('#navigation-mode').click();const unlocked=await marker();await drag();const turned=await marker();
  assert.ok(delta(unlocked.heading,turned.heading)>1,'Unlocking the camera must restore orbit');
  await checkpoint('relock-damping');
  // Enable damping before locking so a pending turn cannot leak past the lock.
  await page.locator('#motion-toggle').click();await drag();await page.locator('#navigation-mode').click();await settle();
  const locked=await marker();await page.waitForTimeout(350);await settle();const held=await marker();
  assert.ok(delta(locked.heading,held.heading)<.15,'Locking clears residual rotation');
  await page.locator('#motion-toggle').click();await settle();
  assert.equal(await page.locator('#world-canvas').getAttribute('data-motion'),'paused');
  assert.equal(await page.locator('#world-canvas').getAttribute('data-navigation'),'pan');
  await checkpoint('camera-assertions-passed');
  const cameraLock={pan:true,rightDrag:true,modifierDrag:true,zoom:true,orbit:true,residualRotationCleared:true,renderer:mode.renderer};
  await page.locator('#reset-camera').click();await settle();
  await checkpoint('camera-reset-passed');
  return cameraLock;
}

async function verifyRegionalLanguage({page,mode,ready}) {
  const id='tityos-rock',index=1,originalLanguage=await page.locator('html').getAttribute('lang'),rows=[];
  const settle=async()=>{
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
    await ready();
  };
  const setLanguage=async language=>{
    if(await page.locator('html').getAttribute('lang')!==language)await page.locator('#language').click();
    await settle();
  };
  await mkdir('browser-qa/regional-language',{recursive:true});
  try{
    await setLanguage('fa');
    if(await page.locator('.navigator-toggle').getAttribute('aria-expanded')==='false')await page.locator('.navigator-toggle').click();
    await page.locator('#realm-travel').selectOption(id);await settle();
    await page.locator('[data-place-view="1"]').click();await settle();
    for(const phase of REGIONAL_LANGUAGE_PHASES){
      await setLanguage(phase.language);
      assert.equal(await page.locator('[data-place-view="1"]').getAttribute('aria-current'),'step');
      assert.equal(await page.locator('[data-place-view][aria-current="step"]').count(),1);
      assert.equal(await page.locator('#place-view-title').textContent(),regionView(id,index).title[phase.language]);
      assert.ok(await page.locator('[data-map-region="'+id+'"]').evaluate(el=>el.classList.contains('is-current')));
      assert.equal(await page.locator('#place-explorer .place-source[data-id="'+id+'"]').count(),1);
      assert.equal(await page.locator('#world-canvas').getAttribute('data-renderer'),mode.renderer);
      assert.equal(await page.locator('#world-canvas').getAttribute('data-motion'),'paused');
      assert.equal(await page.locator('#world-canvas').getAttribute('data-navigation'),'pan');
      const measured=await page.evaluate(()=>{
        const canvas=document.getElementById('world-canvas').getBoundingClientRect(),hud=[];
        for(const selector of ['.hud-header','.camera-tools','#view-breadcrumb','#world-navigation','#place-explorer','.game-dock']){
          const el=document.querySelector(selector),style=el&&getComputedStyle(el);
          if(!el||el.hidden||style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
          const r=el.getBoundingClientRect();
          if(r.width&&r.height)hud.push({selector,left:r.left-canvas.left,right:r.right-canvas.left,top:r.top-canvas.top,bottom:r.bottom-canvas.top});
        }
        return {language:document.documentElement.lang,direction:document.documentElement.dir,viewport:{width:innerWidth,height:innerHeight},hud,
          title:document.querySelector('#place-view-title')?.textContent,marker:document.querySelector('#minimap-camera')?.getAttribute('transform')};
      });
      assert.equal(measured.language,phase.language);assert.equal(measured.direction,phase.direction);
      assert.deepEqual(measured.viewport,mode.viewport);
      const camera=measured.hud.find(r=>r.selector==='.camera-tools');
      assert.ok(camera,'Missing regional camera controls');
      for(const selector of ['#world-navigation','#place-explorer']){
        const panel=measured.hud.find(r=>r.selector===selector);
        assert.ok(panel,'Missing regional panel '+selector);
        const overlapX=Math.min(camera.right,panel.right)-Math.max(camera.left,panel.left);
        const overlapY=Math.min(camera.bottom,panel.bottom)-Math.max(camera.top,panel.top);
        assert.ok(overlapX<=0||overlapY<=0,`Camera controls covered by ${selector} (${phase.id}, ${mode.id}): ${overlapX} × ${overlapY}`);
      }
      const cameraButtons=await page.locator('.camera-tools button:visible').evaluateAll(buttons=>buttons.map(button=>{
        const r=button.getBoundingClientRect();
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return {id:button.id||button.getAttribute('aria-label'),reachable:!!hit&&button.contains(hit)};
      }));
      assert.ok(cameraButtons.length>=3,'Missing visible camera actions');
      for(const button of cameraButtons)assert.ok(button.reachable,`Camera action is covered: ${button.id} (${phase.id}, ${mode.id})`);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Regional language switch creates horizontal overflow');
      const file=regionalLanguageFile(mode.id,phase.id);
      const png=await page.screenshot({path:'browser-qa/'+file,timeout:90000});
      rows.push({...measured,id:phase.id,region:id,view:index,file,bytes:png.length,sha256:createHash('sha256').update(png).digest('hex')});
    }
    await verifyRegionalLanguageEvidence('browser-qa',mode.id,rows);
    return rows;
  }finally{
    await setLanguage(originalLanguage);
    await page.locator('#reset-camera').click();await settle();
  }
}
