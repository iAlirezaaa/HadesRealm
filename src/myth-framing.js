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

// The regional portrait camera used a fixed full-width band; the small Atlas
// and translated controls can cover part of that band. Refit only when the
// projected authored subject envelope actually intersects a visible HUD.
export function regionHudFrame({width,height,occluders=[],projected}) {
  if(!valid(projected))return null;
  const margin=12, blocked=occluders.filter(valid);
  const padded=r=>({left:r.left-margin,right:r.right+margin,top:r.top-margin,bottom:r.bottom+margin});
  if(!blocked.some(r=>overlaps(projected,padded(r))))return null;
  const top=Math.min(190,height*.34),bottom=height*.50;
  // Prefer the established composition band (24px side clearance). If the
  // Atlas consumes it, allow the other real free area rather than hide UI.
  const band=[
    {left:0,right:width,top:0,bottom:top-margin},
    {left:0,right:width,top:bottom+margin,bottom:height},
    {left:0,right:24-margin,top:0,bottom:height},
    {left:width-24+margin,right:width,top:0,bottom:height},
  ];
  const adequate=r=>valid(r)&&(r.right-r.left)>=width*.25&&(r.bottom-r.top)>=height*.12;
  const local=largestHudFreeRect({width,height,occluders:[...blocked,...band],margin});
  if(adequate(local))return local;
  const full=largestHudFreeRect({width,height,occluders:blocked,margin});
  // A fully occupied screen has no readable composition; preserve the authored
  // camera instead of retreating to an arbitrarily tiny, misleading subject.
  return adequate(full)?full:null;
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

// New scenes author fixed motion envelopes. Fit the entire action into the
// measured free area, not just the actor's position at the instant of entry.
export function fitAuthoredMythShot({id,shotIndex,width,height,occluders=[],fov=worldCameraFov(width/height)}) {
  const shot=mythShot(id,shotIndex);
  if(!shot?.bounds||!shot.bounds.flat().every(Number.isFinite))return null;
  const frame=largestHudFreeRect({width,height,occluders});if(!frame)return null;
  const bounds=new THREE.Box3(new THREE.Vector3(...shot.bounds[0]),new THREE.Vector3(...shot.bounds[1]));
  if(bounds.isEmpty())return null;
  const target=bounds.getCenter(new THREE.Vector3());
  const back=width/height<.85&&shot.portraitOffset
    ?new THREE.Vector3(...shot.portraitOffset)
    :new THREE.Vector3(...shot.camera.position).sub(new THREE.Vector3(...shot.camera.target));
  const spherical=new THREE.Spherical().setFromVector3(back);
  spherical.phi=THREE.MathUtils.clamp(spherical.phi,Math.PI*.13,Math.PI*.43);
  back.setFromSpherical(spherical).normalize();
  const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
  const tan=Math.tan(THREE.MathUtils.degToRad(fov/2)),horizontal=(frame.right-frame.left)/width,vertical=(frame.bottom-frame.top)/height;
  let distance=14;
  for(let i=0;i<8;i++) {
    const point=new THREE.Vector3(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z).sub(target);
    distance=Math.max(distance,point.dot(back)+Math.abs(point.dot(right))/(tan*(width/height)*horizontal),point.dot(back)+Math.abs(point.dot(up))/(tan*vertical));
  }
  return {target,position:target.clone().addScaledVector(back,distance*1.045),bounds,frame,
    offsetX:width/2-(frame.left+frame.right)/2,offsetY:height/2-(frame.top+frame.bottom)/2};
}

// A single fit contains the complete authored performance. It never follows
// an actor each frame, and it retains each desktop shot's original bearing.
// Keep Persephone's established framing above independent of these lane fits.
function fitMovingMyth({id,shotIndex,width,height,occluders=[],fov=worldCameraFov(width/height),envelope,portraitOffset}) {
  if(![0,1,2].includes(shotIndex))return null;
  const frame=largestHudFreeRect({width,height,occluders});if(!frame)return null;
  const shot=mythShot(id,shotIndex),origin=new THREE.Vector3(...MYTH_LAYOUTS[id].position);
  const bounds=new THREE.Box3(new THREE.Vector3(...envelope[0]).add(origin),new THREE.Vector3(...envelope[1]).add(origin)).expandByScalar(.35);
  const target=bounds.getCenter(new THREE.Vector3());
  const back=width/height<.85?new THREE.Vector3(...portraitOffset):new THREE.Vector3(...shot.camera.position).sub(new THREE.Vector3(...shot.camera.target));
  back.normalize();
  const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
  const tan=Math.tan(THREE.MathUtils.degToRad(fov/2)),horizontal=(frame.right-frame.left)/width,vertical=(frame.bottom-frame.top)/height;
  let distance=14;
  for(let i=0;i<8;i++){
    const point=new THREE.Vector3(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z).sub(target);
    distance=Math.max(distance,
      point.dot(back)+Math.abs(point.dot(right))/(tan*(width/height)*horizontal),
      point.dot(back)+Math.abs(point.dot(up))/(tan*vertical));
  }
  return {target,position:target.clone().addScaledVector(back,distance*1.045),bounds,frame,
    offsetX:width/2-(frame.left+frame.right)/2,offsetY:height/2-(frame.top+frame.bottom)/2};
}

export function fitOrpheusShot(options) {
  // World bounds before the .35 margin: [-145.1,3.8,-79]..[-118.8,6.8,-76.7].
  // Includes both actors, lyre, reaching hands and the entire 32-second walk.
  return fitMovingMyth({...options,id:'orpheus',envelope:[[-15.1,.2,-1],[11.2,3.2,1.3]],portraitOffset:[.2,.55,1]});
}

export function fitSisyphusShot(options) {
  // The stone, labourer's ascent and separate return path all stay in view.
  return fitMovingMyth({...options,id:'sisyphus',envelope:[[-9.6,.2,-2.1],[9.1,11.1,3.9]],portraitOffset:[options.shotIndex===1?.3:.18,.37,1]});
}
