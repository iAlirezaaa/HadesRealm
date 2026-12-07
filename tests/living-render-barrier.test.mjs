import test from 'node:test';
import assert from 'node:assert/strict';
import { waitForCameraRender } from '../scripts/living-render-barrier.mjs';

// Minimal browser protocol fixture: a render may leave aria-busy=false
// throughout the move, but the renderer writes it again on completion.
function fixture(t) {
  let observer, busy='false', distance=30, zooms=0, pans=0;
  const frames=[];
  const canvas={getAttribute:()=>busy};
  const old=Object.fromEntries(['window','document','MutationObserver','requestAnimationFrame'].map(k=>[k,globalThis[k]]));
  globalThis.window={__scene:{pan(){assert.ok(observer);pans++;},zoom(){assert.ok(observer);zooms++;distance/=1.25;},getInfo:()=>({cameraDistance:distance})}};
  globalThis.document={getElementById:()=>canvas};
  globalThis.MutationObserver=class {
    constructor(callback){this.callback=callback;}
    observe(node,options){assert.equal(node,canvas);assert.deepEqual(options.attributeFilter,['aria-busy']);observer=this;}
    disconnect(){observer=null;}
  };
  globalThis.requestAnimationFrame=callback=>frames.push(callback);
  t.after(()=>{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}});
  return {write(value){busy=value;observer?.callback();},frames,get zooms(){return zooms;},get pans(){return pans;},get observing(){return !!observer;}};
}

test('pan waits for a fresh render even when aria-busy was already false',async t=>{
  const f=fixture(t);let complete=false;
  const p=waitForCameraRender({pan:[1,2]}).then(()=>{complete=true;});
  await Promise.resolve();assert.equal(f.pans,1);assert.equal(complete,false);
  f.write('true');assert.equal(f.frames.length,0);
  f.write('false');assert.equal(f.observing,false);assert.equal(f.frames.length,1);
  f.frames.shift()();await Promise.resolve();assert.equal(complete,false);
  f.frames.shift()();await p;assert.equal(complete,true);
});

test('zoom waits for the final pass and no-op camera actions do not hang',async t=>{
  const f=fixture(t);assert.equal(waitForCameraRender({pan:[0,0]}),false);
  assert.equal(waitForCameraRender({zoomLimit:31}),false);
  const p=waitForCameraRender({zoomLimit:16});assert.equal(f.zooms,3);
  f.write('false');f.frames.shift()();f.frames.shift()();assert.equal(await p,true);
});
