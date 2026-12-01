import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createMythScenes } from '../src/myth-scenes.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';
import { mythShot } from '../src/myth-episodes.js';
import { fitPersephoneShot, largestHudFreeRect } from '../src/myth-framing.js';
import { worldCameraFov } from '../src/world-camera.js';
import { mythHudRects } from './fixtures/myth-hud-rects.mjs';

const corners=box=>Array.from({length:8},(_,i)=>new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z));
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
function projectedBounds(box,camera,width,height) {
  const points=corners(box).map(point=>point.project(camera));
  return {left:Math.min(...points.map(p=>(p.x+1)*width/2)),right:Math.max(...points.map(p=>(p.x+1)*width/2)),
    top:Math.min(...points.map(p=>(1-p.y)*height/2)),bottom:Math.max(...points.map(p=>(1-p.y)*height/2)),
    depth:points.map(p=>p.z)};
}
function cameraFor(fit,width,height) {
  const camera=new THREE.PerspectiveCamera(worldCameraFov(width/height),width/height,.2,2800);
  camera.position.copy(fit.position);camera.lookAt(fit.target);
  camera.setViewOffset(width,height,fit.offsetX,fit.offsetY,width,height);camera.updateMatrixWorld(true);return camera;
}
function legacyCamera(index,width,height) {
  const shot=mythShot('persephone',index),camera=new THREE.PerspectiveCamera(worldCameraFov(width/height),width/height,.2,2800);
  const target=new THREE.Vector3(...shot.camera.target),offset=new THREE.Vector3(...shot.camera.position).sub(target);
  if(width/height<.85) {
    const bounds=new THREE.Box3(new THREE.Vector3(86.25,3.25,-118.45),new THREE.Vector3(94.55,9.35,-108.75));
    target.copy(bounds.getCenter(new THREE.Vector3()));offset.set(index===1?-.2:-.08,.55,1).normalize();
    const right=new THREE.Vector3(0,1,0).cross(offset).normalize(),up=offset.clone().cross(right).normalize();
    const top=Math.min(140,height*.175),bottom=height*.48,tan=Math.tan(Math.PI/6);let distance=14;
    for(const point of corners(bounds)) {
      point.sub(target);distance=Math.max(distance,
        point.dot(offset)+Math.abs(point.dot(right))/(tan*(width/height)*Math.max(.45,(width-48)/width)),
        point.dot(offset)+Math.abs(point.dot(up))/(tan*((bottom-top)/height)));
    }
    offset.multiplyScalar(distance*1.045);camera.setViewOffset(width,height,0,height/2-(top+bottom)/2,width,height);
  }
  camera.position.copy(target).add(offset);camera.lookAt(target);camera.updateMatrixWorld(true);return camera;
}

test('the previous Persephone framing reproduces the observed desktop occlusion and short-phone return crop',()=>{
  const myths=createMythScenes({parent:new THREE.Group(),webgl:true});
  try {
    for(const[index,width,height]of[[1,1280,800],[2,1280,800],[2,320,568]]) {
      myths.seek('persephone',index);myths.root.updateWorldMatrix(true,true);
      const body=new THREE.Box3().setFromObject(myths.root.getObjectByName('Persephone-returning'),true);
      const rect=projectedBounds(body,legacyCamera(index,width,height),width,height);
      assert.ok(mythHudRects(width,height).some(hud=>overlaps(rect,hud)),`legacy ${index}/${width}px should reproduce its actual HUD overlap`);
    }
  }finally{myths.dispose();}
});

test('both corrected shots fit the real moving queen and their context clear of Persian/English HUD rectangles',()=>{
  const scene=new THREE.Scene(),myths=createMythScenes({parent:scene,webgl:true});
  const architecture=createSovereignArchitecture({parent:scene,webgl:true});
  try {
    const queen=myths.root.getObjectByName('Persephone-returning');
    // The altar is baked into the stage's material meshes. Select its actual
    // vertices inside its small precinct, including pedestal, slab and fruit.
    scene.updateMatrixWorld(true);const altar=new THREE.Box3();
    myths.staticRoot.getObjectByName('stage-persephone').traverse(object=>{
      if(!object.isMesh)return;const vertices=object.geometry.getAttribute('position');
      for(let i=0;i<vertices.count;i++) {
        const point=new THREE.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(object.matrixWorld);
        if(point.x>86.4&&point.x<89.6&&point.z>-113.1&&point.z<-109.9&&point.y>3.9&&point.y<6.9)altar.expandByPoint(point);
      }
    });
    assert.ok(!altar.isEmpty()&&altar.max.y-altar.min.y>2);
    for(const[width,height]of[[1280,800],[390,844],[320,568]])for(const language of['fa','en'])for(const shotIndex of[2,1]) {
      const occluders=mythHudRects(width,height,language),fit=fitPersephoneShot({shotIndex,width,height,occluders});
      assert.ok(fit);const camera=cameraFor(fit,width,height);
      const frame=projectedBounds(fit.bounds,camera,width,height);
      assert.ok(frame.depth.every(z=>z>-1&&z<1));
      assert.ok(frame.left>=fit.frame.left-.01&&frame.right<=fit.frame.right+.01&&frame.top>=fit.frame.top-.01&&frame.bottom<=fit.frame.bottom+.01);
      assert.ok(occluders.every(hud=>!overlaps(frame,hud)),`${shotIndex}/${width}/${language}: context intersects HUD`);
      const altarRect=projectedBounds(altar,camera,width,height);
      assert.ok(occluders.every(hud=>!overlaps(altarRect,hud)),`${shotIndex}/${width}/${language}: actual altar intersects HUD`);
      assert.ok(altarRect.left>0&&altarRect.right<width&&altarRect.top>0&&altarRect.bottom<height);
      const expected=width/height<.85?new THREE.Vector3(shotIndex===1?-.2:-.08,.55,1):new THREE.Vector3(...mythShot('persephone',shotIndex).camera.position).sub(new THREE.Vector3(...mythShot('persephone',shotIndex).camera.target));
      assert.ok(fit.position.clone().sub(fit.target).normalize().dot(expected.normalize())>1-1e-12,'retain the authored view direction');
      // Include both ends and middle of the complete existing walking cycle,
      // not merely the paused pose used by a screenshot.
      myths.update(0);myths.seek('persephone',0);
      for(const time of[0,Math.PI/.48,Math.PI/.24,3*Math.PI/.48,2*Math.PI/.24]) {
        myths.update(time);scene.updateMatrixWorld(true);
        const body=new THREE.Box3().setFromObject(queen,true),rect=projectedBounds(body,camera,width,height);
        assert.ok(rect.depth.every(z=>z>-1&&z<1));
        assert.ok(rect.left>0&&rect.right<width&&rect.top>0&&rect.bottom<height);
        assert.ok(occluders.every(hud=>!overlaps(rect,hud)),`${shotIndex}/${width}/${language}: walking queen intersects HUD at ${time}`);
        assert.ok(rect.bottom-rect.top>18,`${width}px queen must remain legible instead of disappearing into an arbitrary zoom-out`);
        for(const y of[body.min.y+(body.max.y-body.min.y)*.5,body.max.y-.5]) {
          const point=body.getCenter(new THREE.Vector3());point.y=y;
          const distance=point.distanceTo(camera.position),ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize());
          const block=ray.intersectObjects([myths.staticRoot,architecture.root],true).find(hit=>hit.distance<distance-.25);
          assert.ok(!block,`${shotIndex}/${width}/${language}: retreat puts retained architecture in front of the queen`);
        }
      }
    }
    assert.equal(fitPersephoneShot({shotIndex:0,width:1280,height:800}),null,'the opening shot stays unchanged');
    assert.equal(fitPersephoneShot({shotIndex:3,width:1280,height:800}),null);
  }finally{
    myths.dispose();const geometries=new Set(),materials=new Set();
    architecture.root.traverse(object=>{if(object.isMesh){geometries.add(object.geometry);materials.add(object.material);}});
    geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());architecture.root.removeFromParent();
  }
});

test('HUD fitting responds to relocated or taller panels without remembering a previous shot',()=>{
  const first=fitPersephoneShot({shotIndex:2,width:1280,height:800,occluders:mythHudRects(1280,800,'fa')});
  const translated=fitPersephoneShot({shotIndex:2,width:1280,height:800,occluders:mythHudRects(1280,800,'en')});
  assert.notDeepEqual(first.frame,translated.frame);
  assert.ok(first.offsetX>0&&translated.offsetX<0,'move the composition away from the RTL or LTR story card');
  assert.equal(largestHudFreeRect({width:0,height:800}),null);
  assert.equal(largestHudFreeRect({width:320,height:568,occluders:[{left:0,top:0,right:320,bottom:568}]}),null);
});
