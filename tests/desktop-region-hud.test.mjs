import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY_EXPANSION_VIEWS } from '../src/story-expansion-cameras.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_EXPLORATIONS } from '../src/story-expansion-explorations.js';
import {desktopRegionHudEnabled,projectRegionalEnvelope,fitDesktopRegionEnvelope} from '../src/desktop-region-hud.mjs';

// Persian HUD rounded from webgl-tityos.png, exact-head 84f2b5a. English is a mirrored stress fixture, not a capture.
const fixture=(side)=>({bounds:[[414,9,-304],[452,20,-285]],target:[432,12,-295],position:[404,35,-249],width:1280,height:800,fov:43,occluders:side==="fa"?[{left:31,right:257,top:123,bottom:683},{left:899,right:1249,top:193,bottom:683},{left:467,right:813,top:110,bottom:158},{left:31,right:1249,top:701,bottom:780}]:[{left:1023,right:1249,top:123,bottom:683},{left:31,right:381,top:193,bottom:683},{left:467,right:813,top:110,bottom:158},{left:31,right:1249,top:701,bottom:780}],frame:side==="fa"?{left:269,right:887,top:170,bottom:689}:{left:393,right:1011,top:170,bottom:689}});
function testCases(assert) {
  for(const side of ['fa','en']){
    const input=fixture(side),before=projectRegionalEnvelope(input),fit=fitDesktopRegionEnvelope(input);
    assert(!!fit,side+' needs a fit');
    assert(input.occluders.some(o=>before.left<o.right&&before.right>o.left&&before.top<o.bottom&&before.bottom>o.top),'legacy overlap '+side);
    const after=projectRegionalEnvelope({...input,position:fit.position});
    assert(after.left-fit.offsetX>=input.frame.left&&after.right-fit.offsetX<=input.frame.right&&after.top-fit.offsetY>=input.frame.top&&after.bottom-fit.offsetY<=input.frame.bottom,'safe frame '+side);
    assert(fit.target.every((v,i)=>v===input.target[i]),'target unchanged');
    const d0=input.position.map((v,i)=>v-input.target[i]),d1=fit.position.map((v,i)=>v-fit.target[i]);
    assert(d1.every((v,i)=>Math.abs(v/d0[i]-d1[0]/d0[0])<1e-10),'bearing unchanged');
    assert(Math.hypot(...d1)>=Math.hypot(...d0)-1e-10,'no approach');
    assert(after.right-after.left>180,'legible subject envelope');
  }
  const input=fixture('fa');
  assert(fitDesktopRegionEnvelope({...input,occluders:[],frame:{left:12,right:1268,top:12,bottom:788}})===null,'clear scene unchanged');
  assert(fitDesktopRegionEnvelope({...input,frame:{left:400,right:500,top:200,bottom:250}})===null,'unusable frame not fitted');
  assert(desktopRegionHudEnabled('tityos-rock',1,1.6)&&!desktopRegionHudEnabled('tityos-rock',0,1.6)&&!desktopRegionHudEnabled('tityos-rock',2,1.6)&&!desktopRegionHudEnabled('tityos-rock',1,390/844)&&!desktopRegionHudEnabled('tiresias-precinct',1,1.6),'scope only affected desktop view');
}
test('desktop Tityos action fits the visible HUD while retaining its bearing and unaffected views',()=>testCases((v,msg)=>assert.ok(v,msg)));

function checkRegionalLanguageRefit(app, scene, assert) {
  const start=app.indexOf('function renderLanguage() {');
  const end=app.indexOf('\nasync function recordOpen',start);
  assert.ok(start>=0&&end>start,'actual language function');
  const language=app.slice(start,end);
  const tail=language.slice(language.lastIndexOf('  renderState();'),language.lastIndexOf('\n}'));
  assert.ok(/focusRegionView, refitRegion, resetCamera/.test(scene),'regional refit must be exported by the scene');
  const a=scene.indexOf('  function refitRegion() {');
  const b=scene.indexOf('  function refitMyth() {',a);
  assert.ok(a>=0&&b>a,'actual regional refit');
  const make=new Function('desktopRegionHudEnabled',`
    let destroyed=false,cameraView='region',focused='tityos-rock',regionViewIndex=1,width=1280,height=800;
    let regionHudKey='fa',measured={key:'fa'},poses=0;
    const regionView=()=>({bounds:[[0,0,0],[1,1,1]]});
    const measureRegionHud=()=>measured;
    const regionPose=(id,index,hud)=>{regionHudKey=hud.key;return {position:id,target:index};};
    const pose=()=>{poses++;};
    ${scene.slice(a,b)}
    return {refitRegion,setHud:key=>{measured={key};},setView:view=>{cameraView=view;},setFocus:id=>{focused=id;},count:()=>poses};
  `);
  const fixture=make((id,index,aspect)=>id==='tityos-rock'&&index===1&&aspect>=.85);
  const invoke=new Function('scene','renderState',tail);
  let renders=0,myths=0;
  const run=()=>invoke({refitRegion:fixture.refitRegion,refitMyth:()=>{myths++;}},()=>{renders++;});
  run();
  assert.equal(fixture.count(),0,'unchanged HUD must not reset camera');
  // The viewport and panel size stay fixed; only the HUD position changes.
  // No ResizeObserver callback is invoked by this fixture.
  fixture.setHud('en');run();
  assert.equal(fixture.count(),1,'language change must refit a moved regional HUD');
  run();
  assert.equal(fixture.count(),1,'unchanged translated geometry must not refit again');
  fixture.setHud('fa');run();
  assert.equal(fixture.count(),2,'switching back must restore the original composition');
  fixture.setView('myth');fixture.setHud('other');run();
  assert.equal(fixture.count(),2,'myth camera stays outside regional refit');
  fixture.setView('region');fixture.setFocus('tiresias-precinct');run();
  assert.equal(fixture.count(),2,'unaffected desktop region stays outside the fit');
  assert.equal(renders,6);assert.equal(myths,6);
}

test('language rendering explicitly refits a position-only regional HUD change without a resize',()=>{
  const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
  const scene=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  checkRegionalLanguageRefit(app,scene,assert);
});

test('Psyche tower detail clears the desktop breadcrumb and dock without changing its authored bearing',()=>{
  // Rounded from the actual 50c3c55 Persian 1280x800 tower capture.
  // English is a mirrored layout stress case, not a separate screenshot.
  const view=STORY_EXPANSION_VIEWS['psyche-descent'].detail;
  const fa=[{left:31,right:257,top:123,bottom:683},{left:900,right:1249,top:171,bottom:683},
    {left:455,right:825,top:110,bottom:158},{left:31,right:1249,top:701,bottom:779},
    {left:31,right:1249,top:22,bottom:87},{left:988,right:1249,top:111,bottom:156}];
  for(const language of ['fa','en']){
    const occluders=language==='fa'?fa:fa.map(r=>({...r,left:1280-r.right,right:1280-r.left}));
    const frame=language==='fa'?{left:269,right:888,top:170,bottom:689}:{left:392,right:1011,top:170,bottom:689};
    const input={...view,width:1280,height:800,fov:43,occluders,frame};
    assert.ok(desktopRegionHudEnabled('psyche-descent',2,1.6),'tower must use measured desktop HUD fit');
    const before=projectRegionalEnvelope(input);
    assert.ok(before.top<158&&before.bottom>701,'authored envelope intersects breadcrumb and dock');
    const fit=fitDesktopRegionEnvelope(input);
    assert.ok(fit,'fit available');
    const after=projectRegionalEnvelope({...input,position:fit.position});
    const visible={left:after.left-fit.offsetX,right:after.right-fit.offsetX,top:after.top-fit.offsetY,bottom:after.bottom-fit.offsetY};
    assert.ok(visible.left>=frame.left&&visible.right<=frame.right&&visible.top>=frame.top&&visible.bottom<=frame.bottom,'entire tower envelope within HUD free rectangle');
    assert.ok(visible.bottom-visible.top>400,'tower remains legible');
    assert.deepEqual(fit.target,view.target);
    const d0=view.position.map((v,i)=>v-view.target[i]),d1=fit.position.map((v,i)=>v-fit.target[i]);
    assert.ok(d1.every((v,i)=>Math.abs(v/d0[i]-d1[0]/d0[0])<1e-10),'same bearing');
  }
  for(const i of [0,1])assert.ok(!desktopRegionHudEnabled('psyche-descent',i,1.6),'overview and coffer stay unchanged');
  assert.ok(!desktopRegionHudEnabled('psyche-descent',2,390/844),'existing portrait path stays unchanged');
});

test('Psyche desktop detail includes all eighteen grounded treads without changing portrait framing',()=>{
  const view=STORY_EXPANSION_VIEWS['psyche-descent'].detail;
  const region=PHASE_FIVE_REGIONS['psyche-descent'];
  const runtime=STORY_EXPANSION_EXPLORATIONS['psyche-descent'].views[2];
  assert.deepEqual(runtime.desktopBounds,view.desktopBounds,'desktop envelope reaches runtime region view');
  assert.deepEqual(runtime.bounds,[[-24,.1,-25],[-5,28,-4]].map(([x,y,z])=>[x+region.x,y+region.y,z+region.z]));
  assert.deepEqual(runtime.portraitOffset,[.25,.95,1]);
  const scene=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  assert.ok(scene.includes('fitDesktopRegionEnvelope({bounds:view.desktopBounds??view.bounds,'),'desktop-only runtime consumption');
  const treadBoxes=Array.from({length:18},(_,i)=>{
    const x=i===0?-15:-14+i*.68,z=i===0?-7.3125:-6.8+i*1.23,depth=i===0?2.375:1.35;
    return [[x-2.55,.05,z-depth/2],[x+2.55,6.15-i*.33,z+depth/2]].map(([x,y,z])=>[x+region.x,y+region.y,z+region.z]);
  });
  for(const [i,box] of treadBoxes.entries()){
    assert.ok(box[0].every((v,k)=>v>=view.desktopBounds[0][k])&&box[1].every((v,k)=>v<=view.desktopBounds[1][k]),'desktop envelope contains full tread '+i);
  }
  const fa=[{left:31,right:257,top:123,bottom:683},{left:900,right:1249,top:171,bottom:683},
    {left:455,right:825,top:110,bottom:158},{left:31,right:1249,top:701,bottom:779},
    {left:31,right:1249,top:22,bottom:87},{left:988,right:1249,top:111,bottom:156}];
  for(const language of ['fa','en']){
    const occluders=language==='fa'?fa:fa.map(r=>({...r,left:1280-r.right,right:1280-r.left}));
    const frame=language==='fa'?{left:269,right:888,top:170,bottom:689}:{left:392,right:1011,top:170,bottom:689};
    const input={...view,width:1280,height:800,fov:43,occluders,frame};
    const previous=fitDesktopRegionEnvelope(input);
    assert.ok(previous);
    const oldFoot=projectRegionalEnvelope({...input,bounds:treadBoxes[17],position:previous.position});
    assert.ok(oldFoot.bottom-previous.offsetY>frame.bottom,'old stair foot cut off '+language);
    const fit=fitDesktopRegionEnvelope({...input,bounds:runtime.desktopBounds});
    assert.ok(fit);
    for(const box of [view.bounds,...treadBoxes]){
      const p=projectRegionalEnvelope({...input,bounds:box,position:fit.position});
      assert.ok(p.left-fit.offsetX>=frame.left&&p.right-fit.offsetX<=frame.right&&p.top-fit.offsetY>=frame.top&&p.bottom-fit.offsetY<=frame.bottom,'tower and every tread in safe rectangle '+language);
    }
    const tower=projectRegionalEnvelope({...input,position:fit.position});
    assert.ok(tower.bottom-tower.top>340,'tower still legible');
    assert.deepEqual(fit.target,view.target);
    const d0=view.position.map((v,i)=>v-view.target[i]),d1=fit.position.map((v,i)=>v-fit.target[i]);
    assert.ok(d1.every((v,i)=>Math.abs(v/d0[i]-d1[0]/d0[0])<1e-10),'same bearing');
  }
  for(const [id,views] of Object.entries(STORY_EXPANSION_VIEWS))for(const [name,other] of Object.entries(views))
    if(id!=='psyche-descent'||name!=='detail')assert.equal(other.desktopBounds,undefined,'other view unchanged '+id+'/'+name);
});
