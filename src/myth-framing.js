import * as THREE from 'three';
import { MYTH_LAYOUTS, mythShot } from './myth-episodes.js';
import { worldCameraFov } from './world-camera.js';

const overlaps = (a,b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const valid = r => r && [r.left,r.right,r.top,r.bottom].every(Number.isFinite) && r.right > r.left && r.bottom > r.top;

// Find a continuous scene area between measured controls. The finite edge
// search runs only on entry/refit/resize, never on the animation clock.
export function largestHudFreeRect({width,height,occluders=[],margin=12}) {
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=margin*2||height<=margin*2)return null;
  const outer={left:margin,right:width-margin,top:margin,bottom:height-margin};
  const blocked=occluders.filter(valid).map(r=>({
    left:Math.max(outer.left,r.left-margin),right:Math.min(outer.right,r.right+margin),
    top:Math.max(outer.top,r.top-margin),bottom:Math.min(outer.bottom,r.bottom+margin),
  })).filter(valid);
  const xs=[...new Set([outer.left,outer.right,...blocked.flatMap(r=>[r.left,r.right])])].sort((a,b)=>a-b);
  const ys=[...new Set([outer.top,outer.bottom,...blocked.flatMap(r=>[r.top,r.bottom])])].sort((a,b)=>a-b);
  let best=null,area=0;
  for(let l=0;l<xs.length-1;l++)for(let r=l+1;r<xs.length;r++)for(let t=0;t<ys.length-1;t++)for(let b=t+1;b<ys.length;b++) {
    const candidate={left:xs[l],right:xs[r],top:ys[t],bottom:ys[b]},size=(xs[r]-xs[l])*(ys[b]-ys[t]);
    if(size<=area||blocked.some(rect=>overlaps(candidate,rect)))continue;
    best=candidate;area=size;
  }
  return best;
}

// These are framing envelopes, not new world geometry. Both include the whole
// queen's existing walk. Desktop keeps the barren garden in beat 1 and the
// passage in beat 2; portrait retains the established near-garden envelope.
const desktopBounds={
  1:[[-11,.15,-7],[5.4,7.8,3.8]],
  2:[[-3.4,.15,-9.2],[5.4,9.5,3.8]],
};
const portraitBounds=[[-1.75,-.35,-5.45],[6.55,5.75,4.25]];

export function fitPersephoneShot({shotIndex,width,height,occluders=[],fov=worldCameraFov(width/height)}) {
  if(shotIndex!==1&&shotIndex!==2)return null;
  const frame=largestHudFreeRect({width,height,occluders});if(!frame)return null;
  const portrait=width/height<.85,origin=new THREE.Vector3(...MYTH_LAYOUTS.persephone.position);
  const corners=portrait?portraitBounds:desktopBounds[shotIndex];
  const bounds=new THREE.Box3(new THREE.Vector3(...corners[0]).add(origin),new THREE.Vector3(...corners[1]).add(origin));
  const target=bounds.getCenter(new THREE.Vector3()),shot=mythShot('persephone',shotIndex);
  const back=portrait?new THREE.Vector3(shotIndex===1?-.2:-.08,.55,1):new THREE.Vector3(...shot.camera.position).sub(new THREE.Vector3(...shot.camera.target));
  back.normalize();
  const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
  const tan=Math.tan(THREE.MathUtils.degToRad(fov/2));
  const horizontal=(frame.right-frame.left)/width,vertical=(frame.bottom-frame.top)/height;
  let distance=14;
  for(let i=0;i<8;i++) {
    const point=new THREE.Vector3(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z).sub(target);
    distance=Math.max(distance,
      point.dot(back)+Math.abs(point.dot(right))/(tan*(width/height)*horizontal),
      point.dot(back)+Math.abs(point.dot(up))/(tan*vertical));
  }
  return {target,position:target.clone().addScaledVector(back,distance*1.045),bounds,frame,
    offsetX:width/2-(frame.left+frame.right)/2,offsetY:height/2-(frame.top+frame.bottom)/2};
}
