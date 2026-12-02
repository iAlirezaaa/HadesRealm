// Focused diagnostic only; not a replacement for realm-browser-smoke.mjs.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { verifyCameraLock } from '../tests/upgrade-browser-integration.mjs';

const url='http://127.0.0.1:4173/';
const dir='svg-camera-qa';
mkdirSync(dir,{recursive:true});
const log=dir+'/checkpoints.jsonl';
writeFileSync(log,'');
const record=(event,fields={})=>{
  const row=JSON.stringify({at:new Date().toISOString(),event,...fields});
  appendFileSync(log,row+'\n'); console.log(row);
};
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
let browser,context,page,cdp,phase='startup',passed=false;
const errors=[];
try {
  for(let i=0;i<80;i++){
    if(server.exitCode!==null)throw Error('Preview exited: '+server.exitCode);
    try{if((await fetch(url)).ok)break;}catch{}
    if(i===79)throw Error('Preview did not start');
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  browser=await chromium.launch({headless:true,...(process.env.REALM_QA_BROWSER?{executablePath:process.env.REALM_QA_BROWSER}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  record('browser',{version:browser.version(),viewport:[390,844]});
  context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',deviceScaleFactor:1});
  await context.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){if(['webgl','webgl2','experimental-webgl'].includes(type))return null;return original.call(this,type,...args);};
  });
  page=await context.newPage();
  page.setDefaultTimeout(90000);
  page.on('crash',()=>record('page-crash',{phase}));
  page.on('pageerror',error=>{errors.push(String(error));record('page-error',{phase,error:String(error)});});
  page.on('console',message=>{if(message.type()==='error'&&message.text().includes('Hades Realm could not render'))errors.push(message.text());});
  cdp=await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const ready=async()=>{
    await page.waitForFunction(()=>document.querySelector('#world-canvas')?.getAttribute('aria-busy')==='false'&&document.querySelector('#loading')?.hidden);
    assert.equal(await page.locator('#render-notice').evaluate(el=>el.hidden),true);
  };
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await ready();
  assert.equal(await page.locator('#world-canvas').getAttribute('data-renderer'),'svg');
  assert.ok(await page.locator('.realm-svg-renderer path').count()>30,'SVG scene has no geometry');
  const checkpoint=async name=>{
    phase=name;
    // Write the phase BEFORE sampling or interacting; a browser crash or
    // killed runner must not erase the last started phase.
    record('checkpoint',{phase});
    let timer;
    try {
      const {metrics}=await Promise.race([cdp.send('Performance.getMetrics'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('metrics timed out')),3000);})]);
      const wanted=['Nodes','Documents','LayoutObjects','JSHeapUsedSize','JSHeapTotalSize'];
      record('metrics',{phase,values:Object.fromEntries(metrics.filter(m=>wanted.includes(m.name)).map(m=>[m.name,m.value]))});
    }catch(error){record('metrics-unavailable',{phase,error:String(error)});}
    finally{clearTimeout(timer);}
  };
  const cameraLock=await verifyCameraLock({page,mode:{id:'svg-camera-diagnostic',renderer:'svg'},ready,checkpoint});
  assert.deepEqual(errors,[]);
  record('passed',{cameraLock});
  passed=true;
}catch(error){
  record('failed',{phase,error:String(error)});
  process.exitCode=1;
}finally{
  writeFileSync(dir+'/result.json',JSON.stringify({passed,phase,errors},null,2));
  await browser?.close().catch(()=>{});
  server.kill();
}
