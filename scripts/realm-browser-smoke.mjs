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

const url='http://127.0.0.1:4173/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
const results=[];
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
await mkdir('browser-qa',{recursive:true});
let browser;
try{
  for(let i=0;i<80;i++){
    try{if((await fetch(url)).ok)break;}catch{}
    if(i===79)throw Error('Preview did not start');await new Promise(r=>setTimeout(r,250));
  }
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const mode of selectedModes){
    const context=await browser.newContext({viewport:mode.viewport,reducedMotion:'reduce',deviceScaleFactor:1});
    if(mode.fallback)await context.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return original.call(this,type,...args);};
    });
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    page.on('console',message=>{if(message.type()==='error'&&message.text().includes('Hades Realm could not render'))errors.push(message.text());});
    page.setDefaultTimeout(90000);
    try{
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const ready=async()=>{
        await page.waitForFunction(()=>document.querySelector('#world-canvas')?.getAttribute('aria-busy')==='false'&&document.querySelector('#loading')?.hidden);
        assert.equal(await page.locator('#render-notice').evaluate(el=>el.hidden),true);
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
      // Earlier phases and all six living myths remain regression coverage.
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
        if(['plouton','persephone'].includes(episode.id))for(const chapter of [1,2]){
          const control=page.locator('[data-myth-control="chapter"][data-chapter="'+chapter+'"]');
          await control.click();await ready();
          assert.equal(await control.getAttribute('aria-current'),'step');
          await page.screenshot({path:'browser-qa/'+mode.id+'-myth-'+episode.id+'-'+chapter+'.png',timeout:90000});views++;
        }
        await page.locator('[data-myth-control="exit"]').click();await ready();
      }
      const atlas=await verifyAtlasExplorer({page,mode,ready});
      assert.equal(await page.locator('#world-canvas').getAttribute('data-motion'),'paused');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal page overflow');
      assert.deepEqual(errors,[]);
      results.push({mode:mode.id,renderer:mode.renderer,views,atlasCaptures:atlas.captures,captures:views+atlas.captures,atlas,overviewLabels,anchors:WORLD_PLACES.length,newRegionalViews:45,retainedPhaseFourViews:27,myths:6,affectedMythViews:4,search:true,bookmarkReload:true,passed:true});
      console.log(mode.id,'passed');
    }catch(error){results.push({mode:mode.id,error:String(error),pageErrors:errors});await page.screenshot({path:'browser-qa/'+mode.id+'-failure.png',timeout:15000}).catch(()=>{});throw error;}
    finally{await context.close();}
  }
}finally{
  await writeFile('browser-qa/report.json',JSON.stringify(results,null,2));
  await browser?.close();server.kill();
}
