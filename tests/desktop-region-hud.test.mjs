import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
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
