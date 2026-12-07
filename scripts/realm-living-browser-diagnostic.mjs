// Focused browser test of the actual scene API and both renderers. This does
// not replace the release matrix or assert the performance of a physical phone.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { ferryPose } from '../src/living-clock.js';
import { riverCenterZ } from '../src/world-layout.js';
import { repeatedFerrySamples, ferryPan, FERRY_GRIP_EVIDENCE, FERRY_PASSENGER_EVIDENCE, farPassengerMidpoints, farShoreEvidenceTargets, nearRoadEvidence, alternateShoreDrag } from './living-qa-plan.mjs';

const base=Date.UTC(2026,11,3),url='http://127.0.0.1:4175/';
const modes=[{id:'webgl-desktop',viewport:{width:1280,height:800},renderer:'webgl'},{id:'svg-mobile',viewport:{width:390,height:844},renderer:'svg'}];
const chosen=modes.filter(m=>!process.env.REALM_QA_MODE||m.id===process.env.REALM_QA_MODE);
assert.ok(chosen.length,'known renderer');
const out='living-browser-qa';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'inherit'});
let browser;const reports=[];
try{
  for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===79)throw Error('Vite did not start');await new Promise(r=>setTimeout(r,250));}
  browser=await chromium.launch({headless:true,...(process.env.REALM_QA_BROWSER?{executablePath:process.env.REALM_QA_BROWSER}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const mode of chosen){
    const context=await browser.newContext({viewport:mode.viewport,reducedMotion:'reduce',deviceScaleFactor:1});
    const page=await context.newPage(),errors=[],record={mode:mode.id,browser:browser.version(),commit:process.env.GITHUB_SHA||null,samples:[],passed:false};
    reports.push(record);
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('crash',()=>errors.push('page crash'));
    page.setDefaultTimeout(120000);
    try{
      // Use a minimal test-only stage on the same origin. Vite resolves the
      // real Three.js scene module; no production global or UI is added.
      await page.route(url+'__living_diagnostic',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><style>html,body,#stage,#world-canvas{margin:0;width:100%;height:100%;overflow:hidden}#stage{position:relative}#world-canvas{position:absolute;inset:0}</style></head><body><main id="stage"><canvas id="world-canvas"></canvas></main></body></html>'}));
      await context.addInitScript(({stamp,svg})=>{
        window.__stamp=stamp;Date.now=()=>window.__stamp;
        if(svg){const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(['webgl','webgl2','experimental-webgl'].includes(type))return null;return original.call(this,type,...args);};}
      },{stamp:base+20000,svg:mode.renderer==='svg'});
      await page.goto(url+'__living_diagnostic');
      await page.evaluate(async()=>{
        const {createUnderworldScene}=await import('/src/underworld-scene.js');
        window.__errors=[];
        window.__scene=createUnderworldScene({canvas:document.getElementById('world-canvas'),onReady:()=>window.__ready=true,onError:e=>window.__errors.push(String(e)),onCameraChange:state=>window.__camera=state});
      });
      await page.waitForFunction(()=>window.__ready===true,null,{polling:250});
      const info=()=>page.evaluate(()=>{const i=window.__scene.getInfo();return {renderer:i.renderer,motion:i.motion,reducedMotion:i.reducedMotion,triangles:i.triangles,renderMilliseconds:i.renderMilliseconds,living:i.livingWorld,story:window.__scene.getMythNarrativeState(),paths:document.querySelectorAll('.realm-svg-renderer path').length,errors:window.__errors};});
      const settled=()=>page.waitForFunction(()=>document.getElementById('world-canvas').getAttribute('aria-busy')==='false',null,{polling:250});
      const at=stamp=>page.waitForFunction(iso=>window.__scene.getInfo().livingWorld.utc===iso,new Date(stamp).toISOString(),{polling:250});
      const capture=async name=>{await settled();const data=await info();assert.deepEqual(data.errors,[]);await page.screenshot({path:out+'/'+mode.id+'-'+name+'.png',timeout:120000});return data;};
      await page.evaluate(()=>window.__scene.focus('acheron'));await settled();
      const opening=await info();assert.equal(opening.renderer,mode.renderer);assert.equal(opening.motion,false);assert.equal(opening.reducedMotion,true);
      const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
      const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.filter(m=>['JSHeapUsedSize','Nodes','LayoutObjects'].includes(m.name)).map(m=>[m.name,m.value]));
      // Retain the original pre-GC metrics, then sample retained heap/DOM
      // after explicit collection. These are diagnostic observations, not FPS.
      const retainedMetrics=async()=>{
        await cdp.send('HeapProfiler.collectGarbage');
        return {...await metrics(),...await cdp.send('Memory.getDOMCounters')};
      };
      record.baselineAfterGC=await retainedMetrics();
      const expected=['near-dock','outbound','far-dock','returning','near-dock'];
      for(const [i,sec]of [20,45,90,115,145].entries()){
        const stamp=base+sec*1000;
        await page.evaluate(stamp=>{window.__stamp=stamp;window.__scene.setMotion(true);},stamp);
        await at(stamp);
        await page.evaluate(()=>window.__scene.setMotion(false));
        const data=await capture('ferry-'+sec);
        assert.equal(data.living.utc,new Date(stamp).toISOString());
        assert.equal(data.living.ferry,expected[i]);
        const position=data.living.ferryTransform.position,travel=ferryPose(stamp).travel;
        assert.ok(Math.abs(position[0]-(-92.9+7.8*travel))<1e-6,'rendered boat root follows the UTC crossing');
        assert.ok(Math.abs(position[2]-(riverCenterZ(-92.9)+8.5+(riverCenterZ(-85.1)-8.5-riverCenterZ(-92.9)-8.5)*travel))<1e-6,'rendered boat root follows the cleared cross-river path');
        assert.ok(position[1]<-1.2&&position[1]>-1.4,'draft is immersed');
        assert.ok(data.triangles>0||data.paths>30,'real renderer produced geometry');
        record.samples.push({sec,...data,metrics:await metrics(),afterGC:await retainedMetrics()});
      }
      const held=(await info()).living;
      // Seek in the actual narrative while the world clock is held, then
      // change the wall clock while reduced-motion remains in effect.
      await page.evaluate(()=>{window.__scene.setMotion(null);window.__stamp+=86400000;window.__scene.focusMyth('psyche-descent',0);});
      await settled();
      const first=await info();
      assert.equal(first.motion,false);assert.equal(first.living.utc,held.utc);
      assert.equal(await page.evaluate(()=>window.__scene.seekMythBeat('psyche-descent',1)),true);
      const seek=await capture('seek-held');
      assert.equal(seek.story.beatIndex,1);
      assert.notEqual(seek.story.time,first.story.time);
      assert.deepEqual(seek.living,held,'story seek must not mutate the held world state');
      // Headless tabs do not reliably become hidden when a second tab opens.
      // Exercise the real visibility event handler using an explicit test
      // visibility state; this is not a physical-device backgrounding claim.
      await page.evaluate(()=>{
        window.__hidden=true;
        Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hidden});
        document.dispatchEvent(new Event('visibilitychange'));
        window.__scene.setMotion(true);
      });
      await page.waitForTimeout(300);
      const hidden=await info();assert.deepEqual(hidden.living,held);
      assert.equal(hidden.story.time,seek.story.time);
      const resumed=base+86400000+45000;
      await page.evaluate(stamp=>{window.__stamp=stamp;window.__hidden=false;document.dispatchEvent(new Event('visibilitychange'));},resumed);
      await at(resumed);
      await page.evaluate(()=>window.__scene.setMotion(false));
      const resumedInfo=await capture('visibility-resume');
      assert.equal(resumedInfo.living.ferry,ferryPose(resumed).state);
      assert.ok(resumedInfo.story.time>=seek.story.time&&resumedInfo.story.time-seek.story.time<2,'story may advance only by actual resumed frames, not the UTC jump');
      record.visibility={synthetic:true,held:held.utc,resumed:resumedInfo.living.utc,storyBefore:seek.story.time,storyAfter:resumedInfo.story.time,metrics:await metrics(),afterGC:await retainedMetrics()};
      // Return to the same regional camera before taking additional retained
      // samples. Compare same-view/same-UTC poses, rather than the different
      // geometry and DOM of the Psyche view after visibility resume.
      await page.evaluate(()=>window.__scene.focus('acheron'));await settled();
      record.repeatBaseline=await retainedMetrics();
      record.repeated=[];
      const setStamp=async stamp=>{
        await page.evaluate(stamp=>{window.__stamp=stamp;window.__scene.setMotion(true);},stamp);
        await at(stamp);await page.evaluate(()=>window.__scene.setMotion(false));await settled();
        const data=await info();
        assert.deepEqual(data.errors,[]);
        assert.equal(data.living.utc,new Date(stamp).toISOString());
        const expected=ferryPose(stamp);
        assert.equal(data.living.ferry,expected.state);
        assert.ok(Math.abs(data.living.ferryTransform.position[0]-(-92.9+7.8*expected.travel))<1e-6);
        assert.ok(Math.abs(data.living.ferryTransform.position[2]-(riverCenterZ(-92.9)+8.5+(riverCenterZ(-85.1)-8.5-riverCenterZ(-92.9)-8.5)*expected.travel))<1e-6);
        assert.ok(data.living.ferryTransform.position[1]<-1.2&&data.living.ferryTransform.position[1]>-1.4);
        return data;
      };
      for(const {day,sec,stamp} of repeatedFerrySamples(base)){
        const data=await setStamp(stamp);
        if(day===0){
          const original=record.samples.find(s=>s.sec===sec);
          assert.deepEqual(data.living.ferryTransform,original.living.ferryTransform,'same UTC gives same boat pose after intervening days');
        }
        record.repeated.push({day,sec,utc:data.living.utc,ferry:data.living.ferry,paths:data.paths,triangles:data.triangles,renderMilliseconds:data.renderMilliseconds,metrics:await metrics(),afterGC:await retainedMetrics()});
      }
      // Five independent close views using only the existing public camera
      // controls. They supplement, not replace, the original full views.
      record.closeups=[];
      record.shoreCloseups=[];
      const closePlan=[20,45,90,115,145].map(sec=>({sec,stamp:base+sec*1000,id:'ferry-close-'+sec,maxDistance:26}));
      for(const sample of FERRY_GRIP_EVIDENCE) closePlan.push({...sample,maxDistance:17});
      // Preserve all earlier diagnostic views. Add the exact handoff
      // timestamps and one actual scheduled midpoint for each passenger.
      await setStamp(FERRY_PASSENGER_EVIDENCE[0].stamp);
      const passengerInfo=()=>page.evaluate(()=>window.__scene.getFerryPassengerInfo());
      const midpoints=farPassengerMidpoints(await passengerInfo());
      record.alternateShoreCloseups=[];
      const captureAlternateShore=async(id,stamp,passengers,primaryCamera,ferryTransform)=>{
        const drag=alternateShoreDrag(id,mode.viewport);
        if(!drag)return;
        await page.evaluate(()=>window.__scene.setNavigationMode('orbit'));
        await page.mouse.move(drag.x,drag.y);
        await page.mouse.down();
        try{await page.mouse.move(drag.endX,drag.y);}finally{await page.mouse.up();}
        await page.waitForFunction(heading=>{
          const d=window.__camera.heading-heading;
          return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>.3;
        },primaryCamera.heading,{polling:250});
        await page.evaluate(()=>window.__scene.setNavigationMode('pan'));
        await settled();
        const altId=id+'-alternate';
        const alt=await capture(altId);
        const camera=await page.evaluate(()=>window.__camera);
        const delta=camera.heading-primaryCamera.heading;
        const turn=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
        assert.ok(turn>.3&&turn<1.1,'distinct bounded azimuth: '+altId);
        assert.equal(camera.mode,'pan','restore camera lock: '+altId);
        assert.ok(Math.hypot(...['x','y','z'].map(k=>camera.target[k]-primaryCamera.target[k]))<1e-6,'same world target: '+altId);
        assert.ok(Math.abs(camera.distance-primaryCamera.distance)<=.2,'same camera distance: '+altId);
        assert.deepEqual(await passengerInfo(),passengers,'alternate framing retains actual actors: '+altId);
        assert.deepEqual(alt.living.ferryTransform,ferryTransform,'alternate framing retains ferry: '+altId);
        assert.equal(alt.living.utc,new Date(stamp).toISOString());
        assert.deepEqual(errors,[]);
        record.alternateShoreCloseups.push({id:altId,source:id,utc:alt.living.utc,camera,turn,paths:alt.paths,triangles:alt.triangles,renderMilliseconds:alt.renderMilliseconds});
      };
      for(const sample of [FERRY_PASSENGER_EVIDENCE[0],...midpoints,...FERRY_PASSENGER_EVIDENCE.slice(1)])
        closePlan.push({...sample,maxDistance:17});
      for(const sample of closePlan){
        const {sec,stamp,id,maxDistance,state}=sample;
        await page.evaluate(()=>window.__scene.focus('acheron'));await settled();
        const data=await setStamp(stamp);
        if(state)assert.equal(data.living.ferry,state,'fixed grip evidence phase: '+id);
        await page.evaluate(limit=>{
          for(let i=0;i<16&&window.__scene.getInfo().cameraDistance>limit;i++)window.__scene.zoom(1);
        },maxDistance-1);
        await settled();
        const camera=await page.evaluate(()=>window.__camera);
        const position=data.living.ferryTransform.position;
        const pan=ferryPan(camera,position);
        await page.evaluate(([dx,dz])=>window.__scene.pan(dx,dz),pan);await settled();
        const before=sample.bank?await passengerInfo():null;
        const close=await capture(id);
        const framed=await page.evaluate(()=>window.__camera);
        assert.ok(framed.distance<=maxDistance&&framed.distance>=12,'bounded close camera: '+id);
        assert.ok(Math.hypot(framed.target.x-position[0],framed.target.z-position[2])<.5,'camera targets boat in world space');
        assert.deepEqual(close.living.ferryTransform,data.living.ferryTransform,'camera motion must not change held ferry');
        assert.equal(close.living.utc,new Date(stamp).toISOString(),'capture retains exact UTC');
        let passengers;
        if(sample.bank){
          passengers=await passengerInfo();
          assert.deepEqual(passengers,before,'camera/capture must not advance held actors');
          const pose=ferryPose(stamp),fraction=sample.bank==='near'?pose.nearGangway:pose.farGangway;
          assert.ok(Math.abs(fraction-sample.fraction)<.002,'exact gangway phase: '+id);
          assert.equal(passengers.actors.length,4,'bounded actor pool');
          const current=passengers.actors.filter(a=>a.slot===passengers.slot);
          assert.deepEqual(current.map(a=>a.candidateIndex).sort((a,b)=>a-b),[0,4]);
          assert.equal(new Set(current.map(a=>a.id)).size,2);
          for(const actor of passengers.actors){
            assert.ok(actor.parts.length>0);
            for(const part of actor.parts){
              assert.equal(part.visible,actor.gain>0);
              if(part.gain!==null)assert.ok(Math.abs(part.gain-actor.gain)<1e-8,'actual fade material');
            }
            if(actor.gain>0){
              assert.ok(actor.rootVisible&&Number.isFinite(actor.yaw));
              assert.ok(actor.expectedContact&&Math.hypot(...actor.contact.map((v,i)=>v-actor.expectedContact[i]))<1e-7,'actual actor contact');
            }
          }
          assert.equal(passengers.reserve.length,1);
          const reserve=passengers.reserve[0];
          assert.equal(reserve.index,8);assert.ok(reserve.visible);
          assert.ok(Math.hypot(...reserve.position.map((v,i)=>v-[reserve.expected.x,reserve.expected.y,reserve.expected.z][i]))<1e-7,'reserve stays in queue');
          if(fraction<.998)assert.ok(current.every(a=>!['boarding','disembarking'].includes(a.phase)),'no transfer on a half-open bridge');
          if(sample.shore)assert.ok(current.every(a=>['egress','arrived'].includes(a.phase)),'both passengers cleared before closure');
          if(sample.activeCandidate!==undefined){
            assert.deepEqual(current.filter(a=>a.phase==='disembarking').map(a=>a.candidateIndex),[sample.activeCandidate],'single-file scheduled passenger');
          }
          assert.deepEqual(errors,[]);
        }
        record.closeups.push({sec,id,utc:close.living.utc,ferry:close.living.ferry,ferryTransform:close.living.ferryTransform,camera:framed,paths:close.paths,triangles:close.triangles,renderMilliseconds:close.renderMilliseconds,...(passengers?{passengers}: {})});
        if(sample.bank==='far'){
          for(const target of farShoreEvidenceTargets(passengers)){
            const shoreId=id+'-shore-'+target.candidateIndex;
            const currentCamera=await page.evaluate(()=>window.__camera);
            await page.evaluate(([dx,dz])=>window.__scene.pan(dx,dz),ferryPan(currentCamera,target.position));
            await settled();
            const shore=await capture(shoreId);
            const shoreCamera=await page.evaluate(()=>window.__camera);
            assert.ok(shoreCamera.distance<=maxDistance&&shoreCamera.distance>=12,'bounded shore camera: '+shoreId);
            assert.ok(Math.hypot(shoreCamera.target.x-target.position[0],shoreCamera.target.z-target.position[2])<.5,'camera targets actual shore actor: '+shoreId);
            assert.deepEqual(await passengerInfo(),passengers,'shore framing must not advance held actors');
            assert.deepEqual(shore.living.ferryTransform,data.living.ferryTransform,'shore framing retains ferry');
            assert.equal(shore.living.utc,new Date(stamp).toISOString(),'shore framing retains exact UTC');
            assert.deepEqual(errors,[]);
            record.shoreCloseups.push({id:shoreId,source:id,candidateIndex:target.candidateIndex,position:target.position,
              utc:shore.living.utc,camera:shoreCamera,paths:shore.paths,triangles:shore.triangles,renderMilliseconds:shore.renderMilliseconds});
            await captureAlternateShore(shoreId,stamp,passengers,shoreCamera,shore.living.ferryTransform);
          }
        }
      }
      // Road staging precedes boarding. Capture each actual arriving actor
      // on the road and sill, even when it belongs to the next UTC slot.
      await setStamp(Date.UTC(2026,11,8,20,15));
      const roadPlan=nearRoadEvidence(await passengerInfo());
      record.nearRoadCloseups=[];
      for(const sample of roadPlan){
        await page.evaluate(()=>window.__scene.focus('acheron'));await settled();
        const data=await setStamp(sample.stamp);
        const before=await passengerInfo();
        const actor=before.actors.find(a=>a.slot===sample.slot&&a.candidateIndex===sample.candidateIndex);
        assert.ok(actor&&actor.phase==='approach'&&actor.gain===1&&actor.rootVisible,'scheduled approaching actor: '+sample.id);
        assert.ok(actor.parts.length>0&&actor.parts.every(p=>p.visible),'actual approaching meshes: '+sample.id);
        assert.ok(Math.hypot(...actor.contact.map((v,i)=>v-sample.position[i]))<.002,'actual road/sill contact: '+sample.id);
        assert.ok(actor.expectedContact&&Math.hypot(...actor.contact.map((v,i)=>v-actor.expectedContact[i]))<1e-7);
        assert.equal(before.reserve.length,1);assert.equal(before.reserve[0].index,8);assert.ok(before.reserve[0].visible);
        await page.evaluate(()=>{for(let i=0;i<16&&window.__scene.getInfo().cameraDistance>16;i++)window.__scene.zoom(1);});
        await settled();
        const camera=await page.evaluate(()=>window.__camera);
        await page.evaluate(([dx,dz])=>window.__scene.pan(dx,dz),ferryPan(camera,actor.contact));await settled();
        const close=await capture(sample.id);
        const framed=await page.evaluate(()=>window.__camera);
        assert.ok(framed.distance>=12&&framed.distance<=17,'bounded near-road camera');
        assert.ok(Math.hypot(framed.target.x-actor.contact[0],framed.target.z-actor.contact[2])<.5);
        assert.deepEqual(await passengerInfo(),before,'near-road framing retains actual actors');
        assert.deepEqual(close.living.ferryTransform,data.living.ferryTransform);
        assert.equal(close.living.utc,new Date(sample.stamp).toISOString());
        assert.deepEqual(errors,[]);
        record.nearRoadCloseups.push({...sample,utc:close.living.utc,actor,camera:framed,paths:close.paths,triangles:close.triangles,renderMilliseconds:close.renderMilliseconds});
        await captureAlternateShore(sample.id,sample.stamp,before,framed,close.living.ferryTransform);
      }
      assert.equal(record.alternateShoreCloseups.length,3,'all three supplementary views recorded');
      await page.evaluate(()=>{delete document.hidden;window.__scene.destroy();});
      assert.deepEqual(errors,[]);record.passed=true;
      console.log(JSON.stringify(record));
    }catch(error){record.error=String(error);record.pageErrors=errors;await page.screenshot({path:out+'/'+mode.id+'-failure.png',timeout:15000}).catch(()=>{});throw error;}
    finally{await context.close();}
  }
}finally{await writeFile(out+'/report.json',JSON.stringify(reports,null,2));await browser?.close();server.kill();}
