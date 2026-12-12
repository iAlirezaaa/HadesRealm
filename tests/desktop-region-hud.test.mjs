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
