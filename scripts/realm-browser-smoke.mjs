// Production build smoke test. Use SwiftShader for actual WebGL 2 and a
// separate forced SVG session, rather than assuming compilation proves rendering.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { WORLD_PLACES } from '../src/world-plan.js';
import { regionExploration } from '../src/region-explorations.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
import { verifyAtlasExplorer } from '../tests/atlas-browser-integration.mjs';
import { verifyPassages } from '../tests/passages-browser-integration.mjs';
import { verifyMythNarratives } from '../tests/narrative-browser-integration.mjs';
import { verifyUpgrade } from '../tests/upgrade-browser-integration.mjs';

const url='http://127.0.0.1:4173/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
const results=[];
const boundedMyths=MYTH_EPISODES.filter(episode=>episode.shots.every(shot=>shot.bounds));
const capturesAllBeats=episode=>['plouton','persephone'].includes(episode.id)||boundedMyths.includes(episode);
const expectedViews=1+WORLD_PLACES.length+WORLD_PLACES.filter(place=>place.phase>=4).reduce((sum,place)=>sum+regionExploration(place.id).views.length-1,0)+MYTH_EPISODES.length+MYTH_EPISODES.filter(capturesAllBeats).length*2+4+boundedMyths.length;
const modes=[{id:'webgl-desktop',renderer:'webgl',viewport:{width:1280,height:800}},{id:'svg-mobile',renderer:'svg',viewport:{width:390,height:844},fallback:true}];
const selectedModes=process.env.REALM_QA_MODE?modes.filter(mode=>mode.id===process.env.REALM_QA_MODE):modes;
assert.ok(selectedModes.length,'Unknown REALM_QA_MODE');
async function verifyOverviewLabels(page){
  const measured=await page.locator('#landmark-labels .landmark-label').evaluateAll(nodes=>{
    const labels=nodes.filter(el=>!el.hidden&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden').map(el=>({id:el.dataset.landmark||el.title,rect:el.getBoundingClientRect()}));
    const collisions=[];
    for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
      const a=labels[i].rect,b=labels[j].rect;
      if(Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top))collisions.push([labels[i].id,labels[j].id]);
    }
    return {visible:labels.length,collisions,clipped:labels.filter(({rect:r})=>r.left<11.5||r.top<11.5||r.right>innerWidth-11.5||r.bottom>innerHeight-11.5).map(x=>x.id)};
  });
  assert.ok(measured.visible>=3,'Whole-world overview must retain useful landmark controls');
  assert.deepEqual(measured.collisions,[],'Visible world labels must not overlap each other');
  assert.deepEqual(measured.clipped,[],'Visible world labels must fit the viewport');
  return measured.visible;
}
async function measureMythCameraHud(page){
  return page.evaluate(()=>{
    const rectOf=element=>{
      const {x,y,left,top,right,bottom,width,height}=element.getBoundingClientRect();
      return {x,y,left,top,right,bottom,width,height};
    };
    const canvas=rectOf(document.querySelector('#world-canvas'));
    const hud=Object.fromEntries(Object.entries({header:'.hud-header',cameraTools:'.camera-tools',worldNavigation:'#world-navigation',storyCard:'#myth-player',navigation:'.game-dock'}).map(([name,selector])=>{
      const element=document.querySelector(selector),style=element&&getComputedStyle(element);
      const visible=Boolean(element&&!element.hidden&&element.getClientRects().length&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0);
      const rect=visible?rectOf(element):null;
      return [name,{selector,visible,rect,canvasRect:rect?{left:rect.left-canvas.left,top:rect.top-canvas.top,right:rect.right-canvas.left,bottom:rect.bottom-canvas.top,width:rect.width,height:rect.height}:null}];
    }));
    return {viewport:{width:innerWidth,height:innerHeight},language:document.documentElement.lang,direction:document.documentElement.dir,canvas,hud,chapter:Number(document.querySelector('[data-myth-control="chapter"][aria-current="step"]')?.dataset.chapter),title:document.querySelector('#myth-shot-title')?.textContent};
  });
}
await mkdir('browser-qa',{recursive:true});
let browser;
try{
  for(let i=0;i<80;i++){
    try{if((await fetch(url)).ok)break;}catch{}
    if(i===79)throw Error('Preview did not start');await new Promise(r=>setTimeout(r,250));
  }
  browser=await chromium.launch({headless:true,...(process.env.REALM_QA_BROWSER?{executablePath:process.env.REALM_QA_BROWSER}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const mode of selectedModes){
    const context=await browser.newContext({viewport:mode.viewport,reducedMotion:'reduce',deviceScaleFactor:1});
    if(mode.fallback)await context.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return original.call(this,type,...args);};
    });
    const page=await context.newPage(),errors=[],mythCameraEvidence=[],passageEvidence={captures:0,routes:[]},narrativeEvidence={captures:0,episodes:[],framingCaptures:0,framingViews:[]};
    page.on('pageerror',error=>errors.push(String(error)));
    page.on('console',message=>{if(message.type()==='error'&&message.text().includes('Hades Realm could not render'))errors.push(message.text());});
    page.setDefaultTimeout(90000);
    try{
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const ready=async()=>{
        await page.waitForFunction(()=>document.querySelector('#world-canvas')?.getAttribute('aria-busy')==='false'&&document.querySelector('#loading')?.hidden);
        assert.equal(await page.locator('#render-notice').evaluate(el=>el.hidden),true);
      };
      let mythFramingVariantViews=0;
      const capturePersephone=async({chapter,variant,language,viewport,file})=>{
        // Language and viewport changes refit the active shot through the real
        // app hook. Measure only after fonts, ResizeObserver and paint settle.
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
        await ready();
        const measured=await measureMythCameraHud(page);
        assert.deepEqual(measured.viewport,viewport);
        assert.equal(measured.language,language);
        assert.equal(measured.direction,language==='fa'?'rtl':'ltr');
        assert.equal(measured.chapter,chapter);
        assert.equal(measured.title,MYTH_EPISODES.find(episode=>episode.id==='persephone').shots[chapter].title[language]);
        for(const name of ['header','cameraTools','storyCard','navigation'])assert.equal(measured.hud[name].visible,true,name+' must be measured in the live story view');
        for(const {visible,rect} of Object.values(measured.hud))if(visible)assert.ok(Object.values(rect).every(Number.isFinite)&&rect.width>0&&rect.height>0,'HUD bounds must be real, finite rectangles');
        const panels=['worldNavigation','cameraTools','storyCard'].filter(name=>measured.hud[name].visible);
        for(let i=0;i<panels.length;i++)for(let j=i+1;j<panels.length;j++){
          const a=measured.hud[panels[i]].rect,b=measured.hud[panels[j]].rect;
          const overlapX=Math.min(a.right,b.right)-Math.max(a.left,b.left),overlapY=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
          assert.ok(overlapX<=.5||overlapY<=.5,variant+' chapter '+chapter+': '+panels[i]+' and '+panels[j]+' overlap by '+overlapX+'×'+overlapY+'px');
        }
        await page.screenshot({path:'browser-qa/'+file,timeout:90000});
        mythCameraEvidence.push({file,myth:'persephone',variant,...measured});
      };
      const setLanguage=async language=>{
        if(await page.locator('html').getAttribute('lang')!==language)await page.locator('#language').click();
        await page.waitForFunction(language=>document.documentElement.lang===language,language);
        await ready();
      };
      await ready();
      assert.equal(await page.locator('#world-canvas').getAttribute('data-renderer'),mode.renderer);
      if(mode.fallback)assert.ok(await page.locator('.realm-svg-renderer path').count()>30,'SVG scene has no geometry');
      const openAtlas=async()=>{if(await page.locator('.navigator-toggle').getAttribute('aria-expanded')==='false')await page.locator('.navigator-toggle').click();};
      await openAtlas();
      assert.equal(await page.locator('[data-map-region]').count(),42);
      assert.equal(await page.locator('#realm-travel option').count(),WORLD_PLACES.length+2);
      for(const layer of ['water','roads','relief']){
        const b=page.locator('[data-atlas-layer="'+layer+'"]'),g=page.locator('[data-layer="'+layer+'"]');
        assert.equal(await b.getAttribute('aria-pressed'),'true');await b.click();
        assert.equal(await b.getAttribute('aria-pressed'),'false');assert.ok(await g.evaluateAll(nodes=>nodes.length>0&&nodes.every(el=>el.classList.contains('is-layer-hidden'))));
        await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');
      }
      await page.locator('#realm-travel').selectOption('overview');await ready();
      await page.screenshot({path:'browser-qa/'+mode.id+'-overview.png',timeout:90000});
      const overviewLabels=await verifyOverviewLabels(page);
      // Every anchor, all 45 new views and the 27 retained phase-four views.
      // Earlier phases and all retained myths remain regression coverage.
      let views=1;
      for(const place of WORLD_PLACES){
        const id=place.id;
        await openAtlas();await page.locator('#realm-travel').selectOption(id);
        await page.waitForFunction(id=>document.querySelector('[data-map-region="'+id+'"]')?.classList.contains('is-current'),id);
        await ready();assert.ok((await page.locator('[data-atlas-elevation]').textContent()).trim().length>0);
        await page.screenshot({path:'browser-qa/'+mode.id+'-'+id+'.png',timeout:90000});
        views++;
        if(place.phase>=4)for(let index=1;index<regionExploration(id).views.length;index++){
          await page.locator('[data-place-view="'+index+'"]').click();await ready();
          assert.equal(await page.locator('[data-place-view="'+index+'"]').getAttribute('aria-current'),'step');
          // The detail guide replaces the redundant map pin over the subject.
          await page.waitForFunction(id=>document.querySelector('#landmark-labels [data-landmark="'+id+'"]')?.hidden===true,id);
          assert.equal(await page.locator('#place-explorer .place-source[data-id="'+id+'"]').count(),1,'Detail view retains its source entry');
          await page.screenshot({path:'browser-qa/'+mode.id+'-'+id+'-'+index+'.png',timeout:90000});views++;
        }
        console.log(mode.id,id,'rendered');
      }
      await openAtlas();
      await page.locator('#atlas-search').fill('تيرسياس');
      assert.equal(await page.locator('[data-atlas-result]').count(),1);
      await page.locator('[data-atlas-result="tiresias-precinct"]').click();await ready();
      assert.ok(await page.locator('[data-map-region="tiresias-precinct"]').evaluate(el=>el.classList.contains('is-current')));
      await openAtlas();await page.locator('#atlas-search').fill('Psyche');
      await page.locator('#atlas-search').press('Enter');await ready();
      assert.ok(await page.locator('[data-map-region="psyche-descent"]').evaluate(el=>el.classList.contains('is-current')));
      await page.locator('[data-place-view="2"]').click();await ready();
      await page.reload({waitUntil:'domcontentloaded'});await ready();await openAtlas();
      await page.locator('[data-chapter="remaining"][data-action="chapter-resume"]').click();await ready();
      assert.ok(await page.locator('[data-map-region="psyche-descent"]').evaluate(el=>el.classList.contains('is-current')));
      assert.equal(await page.locator('[data-place-view="2"]').getAttribute('aria-current'),'step');
      await openAtlas();
      await page.locator('.minimap[data-open-atlas]').click();
      await page.waitForFunction(()=>document.querySelector('#atlas-dialog')?.open);
      await page.locator('#atlas-explorer-search').fill('dream-gates');
      await page.locator('[data-atlas-place="dream-gates"]').click();
      await page.locator('#atlas-travel').click();
      await page.waitForFunction(()=>document.querySelector('[data-map-region="dream-gates"]')?.classList.contains('is-current'));
      await ready();
      for(const episode of MYTH_EPISODES){
        await openAtlas();await page.locator('.navigator-myths').click();
        await page.locator('.myth-card[data-myth="'+episode.id+'"]').click();await ready();
        assert.ok(await page.locator('#myth-shot-title').isVisible());
        await page.screenshot({path:'browser-qa/'+mode.id+'-myth-'+episode.id+'.png',timeout:90000});views++;
        if(capturesAllBeats(episode))for(const chapter of [1,2]){
          const control=page.locator('[data-myth-control="chapter"][data-chapter="'+chapter+'"]');
          await control.click();await ready();
          assert.equal(await control.getAttribute('aria-current'),'step');
          const file=mode.id+'-myth-'+episode.id+'-'+chapter+'.png';
          if(episode.id==='persephone')await capturePersephone({chapter,variant:'normal-fa',language:'fa',viewport:mode.viewport,file});
          else await page.screenshot({path:'browser-qa/'+file,timeout:90000});
          views++;
        }
        if(episode.id==='persephone'){
          const originalViewport=page.viewportSize(),originalLanguage=await page.locator('html').getAttribute('lang');
          try{
            for(const variant of [{id:'normal-en',language:'en',viewport:originalViewport,suffix:'en'},{id:'small-portrait-fa',language:'fa',viewport:{width:320,height:568},suffix:'fa-320x568'}]){
              await page.setViewportSize(variant.viewport);await setLanguage(variant.language);
              for(const chapter of [1,2]){
                const control=page.locator('[data-myth-control="chapter"][data-chapter="'+chapter+'"]');
                await control.click();await ready();
                assert.equal(await control.getAttribute('aria-current'),'step');
                await capturePersephone({...variant,variant:variant.id,chapter,file:mode.id+'-myth-persephone-'+chapter+'-'+variant.suffix+'.png'});
                views++;mythFramingVariantViews++;
              }
            }
          }finally{
            await page.setViewportSize(originalViewport);await setLanguage(originalLanguage);
          }
          assert.deepEqual(page.viewportSize(),mode.viewport);
          assert.equal(await page.locator('html').getAttribute('lang'),'fa');
        }
        if(boundedMyths.includes(episode)) {
          try {
            await page.setViewportSize({width:320,height:568});await setLanguage('en');
            assert.equal(await page.locator('#myth-shot-title').textContent(),episode.shots[2].title.en);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'English phone story overflows');
            // The panel may scroll to camera choices, but at its initial top
            // all four playback controls must be fully visible and reachable.
            await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
            const playback=await page.evaluate(()=>{
              const panel=document.querySelector('#myth-player');
              panel.scrollTop=0;
              const bounds=panel.getBoundingClientRect();
              const top=bounds.top+panel.clientTop,bottom=top+panel.clientHeight;
              return [...panel.querySelectorAll('.myth-moment-controls button')].map(button=>{
                const rect=button.getBoundingClientRect();
                const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
                return {id:button.dataset.mythControl,visible:rect.top>=top-0.5&&rect.bottom<=bottom+0.5&&rect.height>=44&&button.contains(hit)};
              });
            });
            assert.equal(playback.length,4);
            assert.ok(playback.every(control=>control.visible),episode.id+' compact phone playback clipped: '+JSON.stringify(playback));
            await page.screenshot({path:'browser-qa/'+mode.id+'-myth-'+episode.id+'-2-en-320x568.png',timeout:90000});views++;
             if(episode.id==='heracles-cerberus'){
               const caption=page.locator('.myth-beat-copy'), panel=page.locator('#myth-player');
               const scroll=()=>caption.evaluate(el=>el.scrollTop+el.querySelector('#myth-beat-text').scrollTop);
               const beat=await panel.getAttribute('data-beat-index');
               await caption.focus();await caption.press('End');
               assert.ok(await scroll()>0,'Focused compact caption must scroll to its end');
               assert.equal(await panel.getAttribute('data-beat-index'),beat,'Reading End must not seek the narrative');
               await caption.press('Home');assert.equal(await scroll(),0,'Reading Home must return to the caption start');
               await caption.press('End');
               await panel.locator('[data-myth-control="beat-next"]').click();await ready();
               assert.equal(Number(await panel.getAttribute('data-beat-index')),Number(beat)+1);
               assert.equal(await scroll(),0,'A new story moment must begin at the caption start');
             }
          } finally {await page.setViewportSize(mode.viewport);await setLanguage('fa');}
        }
        await page.locator('[data-myth-control="exit"]').click();await ready();
        assert.ok(await page.locator('[data-map-region="'+episode.regionId+'"]').evaluate(el=>el.classList.contains('is-current')),'Story exit must reach its real map region');
      }
      assert.equal(mythFramingVariantViews,4);
      assert.equal(mythCameraEvidence.length,6);
      assert.equal(views,expectedViews,'All retained scenes, new story beats and framing variants must be captured');
      const atlas=await verifyAtlasExplorer({page,mode,ready});
      assert.equal(atlas.captures,5);
      const passages=await verifyPassages({page,mode,ready,evidence:passageEvidence});
      const narratives=await verifyMythNarratives({page,mode,ready,evidence:narrativeEvidence});
      const upgrade=await verifyUpgrade({page,mode,ready});
      const captures=views+atlas.captures+passages.captures+narratives.captures+narratives.framingCaptures;
      assert.equal(captures,expectedViews+5+15+8+boundedMyths.length*3+16,'Capture every retained/new story, passage and affected framing variant');
      assert.equal(await page.locator('#world-canvas').getAttribute('data-motion'),'paused');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal page overflow');
      assert.deepEqual(errors,[]);
      results.push({mode:mode.id,renderer:mode.renderer,views,atlasCaptures:atlas.captures,passageCaptures:passages.captures,narrativeCaptures:narratives.captures,narrativeFramingCaptures:narratives.framingCaptures,captures,atlas,passages,narratives,upgrade,overviewLabels,anchors:WORLD_PLACES.length,newRegionalViews:45,retainedPhaseFourViews:27,myths:MYTH_EPISODES.length,newMythViews:boundedMyths.length*3,newMythPhoneVariants:boundedMyths.length,affectedMythViews:4,mythFramingVariantViews,mythCameraEvidence,search:true,bookmarkReload:true,passed:true});
      console.log(mode.id,'passed');
    }catch(error){results.push({mode:mode.id,error:String(error),pageErrors:errors,mythCameraEvidence,passages:passageEvidence,narratives:narrativeEvidence});await page.screenshot({path:'browser-qa/'+mode.id+'-failure.png',timeout:15000}).catch(()=>{});throw error;}
    finally{await context.close();}
  }
}finally{
  await writeFile('browser-qa/report.json',JSON.stringify(results,null,2));
  await browser?.close();server.kill();
}
