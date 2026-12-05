import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const emitter=source.slice(source.indexOf('  function emitCameraState('),source.indexOf('  function arrivalPosition('));
const flush=source.match(/if \(cameraChangePending\) emitCameraState\([^;\n]*\);/)?.[0];
assert.ok(emitter.includes('lastCameraNotice') && flush,'real camera notification code is available');

// Reproduce a fast WebGL paused pan: clearFocusForPan publishes the old
// target, then the sole dirty frame completes within the 85ms throttle.
function scenario(moving,cameraFlight=null) {
  const run=new Function('moving','cameraFlight',`
    let now=100,lastCameraNotice=-Infinity,cameraChangePending=true;
    const performance={now:()=>now}, notices=[];
    const onCameraChange=state=>notices.push(state);
    const focused=null,cameraView='free',regionViewIndex=null,mythView=null;
    const passageState={getState:()=>null},navigationMode='pan',WORLD_BOUNDS={};
    const controls={target:{x:0,y:.8,z:0},getAzimuthalAngle:()=>.57,getPolarAngle:()=>1.04};
    const camera={position:{distanceTo:()=>22}};
    ${emitter}
    emitCameraState(true);
    controls.target.x=12; controls.target.z=-7;
    cameraChangePending=true; now=116;
    ${flush}
    return {notices:notices.map(n=>n.target),pending:cameraChangePending};
  `);
  return run(moving,cameraFlight);
}

test('a paused settled frame publishes the final target inside the throttle window',()=>{
  assert.deepEqual(scenario(false),{notices:[{x:0,y:.8,z:0},{x:12,y:.8,z:-7}],pending:false});
});

test('moving or in-flight frames retain the original notification throttle',()=>{
  for(const args of [[true,null],[false,{}]]) {
    assert.deepEqual(scenario(...args),{notices:[{x:0,y:.8,z:0}],pending:true});
  }
});
