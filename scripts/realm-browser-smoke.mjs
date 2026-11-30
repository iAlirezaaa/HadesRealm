// Production build smoke test. Use SwiftShader for actual WebGL 2 and a
// separate forced SVG session, rather than assuming compilation proves rendering.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const url='http://127.0.0.1:4173/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
const results=[];
await mkdir('browser-qa',{recursive:true});
let browser;
try{
  for(let i=0;i<80;i++){
    try{if((await fetch(url)).ok)break;}catch{}
    if(i===79)throw Error('Preview did not start');await new Promise(r=>setTimeout(r,250));
  }
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const mode of [{id:'webgl-desktop',renderer:'webgl',viewport:{width:1280,height:800}},{id:'svg-mobile',renderer:'svg',viewport:{width:390,height:844},fallback:true}]){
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
      assert.equal(await page.locator('[data-map-region]').count(),27);
      for(const layer of ['water','roads','relief']){
        const b=page.locator('[data-atlas-layer="'+layer+'"]'),g=page.locator('[data-layer="'+layer+'"]');
        assert.equal(await b.getAttribute('aria-pressed'),'true');await b.click();
        assert.equal(await b.getAttribute('aria-pressed'),'false');assert.ok(await g.evaluate(el=>el.classList.contains('is-layer-hidden')));
        await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');
      }
      await page.locator('#realm-travel').selectOption('overview');await ready();
      await page.screenshot({path:'browser-qa/'+mode.id+'-overview.png',timeout:90000});
      // Detail release additionally exercises the monumental facades, deep
      // prison and shore locations, not just the previous hydrology sample.
      const sample=['threshold','acheron','cerberus-gate','judgement','palace','persephone-garden','cocytus','styx','tartarus','titan-prison','phlegethon','elysium','isles-blessed','night-house','lethe','mnemosyne','acherousia','oceanus','taenarum','avernus','mourning-fields'];
      for(const id of sample){
        await openAtlas();await page.locator('#realm-travel').selectOption(id);
        await page.waitForFunction(id=>document.querySelector('[data-map-region="'+id+'"]')?.classList.contains('is-current'),id);
        await ready();assert.ok((await page.locator('[data-atlas-elevation]').textContent()).trim().length>0);
        await page.screenshot({path:'browser-qa/'+mode.id+'-'+id+'.png',timeout:90000});
        console.log(mode.id,id,'rendered');
      }
      await openAtlas();
      await page.locator('[data-map-region="dream-gates"]').click();
      await page.waitForFunction(()=>document.querySelector('[data-map-region="dream-gates"]')?.classList.contains('is-current'));
      await ready();
      await page.screenshot({path:'browser-qa/'+mode.id+'-dream-gates.png',timeout:90000});
      assert.equal(await page.locator('#world-canvas').getAttribute('data-motion'),'paused');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal page overflow');
      assert.deepEqual(errors,[]);
      results.push({mode:mode.id,renderer:mode.renderer,views:sample.length+2,passed:true});
      console.log(mode.id,'passed');
    }catch(error){results.push({mode:mode.id,error:String(error),pageErrors:errors});await page.screenshot({path:'browser-qa/'+mode.id+'-failure.png',timeout:15000}).catch(()=>{});throw error;}
    finally{await context.close();}
  }
}finally{
  await writeFile('browser-qa/report.json',JSON.stringify(results,null,2));
  await browser?.close();server.kill();
}
