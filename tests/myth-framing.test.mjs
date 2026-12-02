import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createMythScenes } from '../src/myth-scenes.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';
import { MYTH_EPISODES, mythShot } from '../src/myth-episodes.js';
import { fitAuthoredMythShot, fitOrpheusShot, fitPersephoneShot, fitSisyphusShot, largestHudFreeRect, regionHudFrame } from '../src/myth-framing.js';
import { MYTH_NARRATIVES } from '../src/myth-narrative.js';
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

test('all 24 new story shots fit their complete motion envelopes clear of both language HUDs',()=>{
  let checked=0;
  for(const episode of MYTH_EPISODES.filter(episode=>episode.shots.every(shot=>shot.bounds))) {
    for(let shotIndex=0;shotIndex<episode.shots.length;shotIndex++)for(const [width,height]of[[1280,800],[390,844],[320,568]])for(const language of['fa','en']) {
      const occluders=mythHudRects(width,height,language);
      const fit=fitAuthoredMythShot({id:episode.id,shotIndex,width,height,occluders});
      assert.ok(fit,episode.id);const rect=projectedBounds(fit.bounds,cameraFor(fit,width,height),width,height);
      assert.ok(rect.depth.every(z=>z>-1&&z<1));
      assert.ok(rect.left>=fit.frame.left-.01&&rect.right<=fit.frame.right+.01&&rect.top>=fit.frame.top-.01&&rect.bottom<=fit.frame.bottom+.01,episode.id+' stays in its safe frame');
      assert.ok(occluders.every(hud=>!overlaps(rect,hud)),`${episode.id}/${shotIndex}/${width}/${language}: scene intersects HUD`);
      assert.ok(fit.bounds.getSize(new THREE.Vector3()).length()>2);
      checked++;
    }
  }
  assert.equal(checked,144);
  assert.equal(fitAuthoredMythShot({id:'unknown',shotIndex:0,width:1280,height:800}),null);
  assert.equal(fitAuthoredMythShot({id:'plouton',shotIndex:0,width:1280,height:800}),null);
});

const rect=(left,top,right,bottom)=>({left,top,right,bottom});
function narrativeHudRects(width,height,language='fa') {
  // Actual v4.8 WebGL report.json, mythCameraEvidence: both desktop languages
  // and the 320px Persian layout. In particular, the Persian player now starts
  // at 321.3125, above the earlier 343px fixture used by the retained tests.
  if(width===1280&&height===800)return [
    rect(30.71875,22,1249.28125,87.046875),
    language==='fa'?rect(986.28125,111,1249.28125,155.5):rect(30.71875,111,280.71875,155.5),
    language==='fa'?rect(30.71875,123,256.71875,683):rect(1023.28125,123,1249.28125,683),
    language==='fa'?rect(869.28125,321.3125,1249.28125,683):rect(30.71875,290.53125,410.71875,683),
    rect(30.71875,700,1249.28125,780),
  ];
  if(width===320&&height===568&&language==='fa')return [
    rect(10,12,310,60),rect(135,80,306,122),rect(14,221.09375,306,471),rect(10,482,310,558),
  ];
  // The remaining phone cases deliberately use the responsive maximum player
  // height. These are conservative layout stress fixtures, not new captures.
  const bottom=height-97,playerHeight=Math.min(height*.44,language==='en'?330:310);
  return [rect(10,12,width-10,60),
    language==='fa'?rect(width-185,80,width-14,122):rect(14,80,185,122),
    rect(14,bottom-playerHeight,width-14,bottom),rect(10,height-86,width-10,height-10)];
}

function authoredNarrativeCamera(id,shotIndex,width=1280,height=800) {
  const shot=mythShot(id,shotIndex),camera=new THREE.PerspectiveCamera(worldCameraFov(width/height),width/height,.2,2800);
  camera.position.set(...shot.camera.position);camera.lookAt(new THREE.Vector3(...shot.camera.target));camera.updateMatrixWorld(true);
  return camera;
}

function nativePerformance(myths,id,names) {
  const narrative=MYTH_NARRATIVES[id],times=new Set([0,narrative.duration]);
  // Sample the complete real animation, plus every exact beat boundary, held
  // cue and transition endpoint. Neither screenshot cues nor envelope corners
  // alone cover the hands, rotating boulder and separate downhill return.
  for(let i=0;i<narrative.duration*10;i++)times.add(i/10);
  for(const beat of narrative.beats)for(const time of[beat.start,beat.seekTime,beat.end-.0001])times.add(time);
  const objects=names.map(name=>{const object=myths.root.getObjectByName(name);assert.ok(object,name);return object;});
  const result=[];myths.update(0);myths.replay(id);
  for(const time of[...times].sort((a,b)=>a-b)){
    myths.update(time);myths.root.updateWorldMatrix(true,true);
    result.push({time,beat:myths.getNarrativeState(id).beatId,
      boxes:objects.map((object,index)=>({name:names[index],box:new THREE.Box3().setFromObject(object,true)}))});
  }
  assert.deepEqual(new Set(result.map(pose=>pose.beat)),new Set(narrative.beats.map(beat=>beat.id)));
  return result;
}

test('original Orpheus and Sisyphus cameras reproduce native actor and boulder occlusion by the measured HUD',()=>{
  const myths=createMythScenes({parent:new THREE.Group(),webgl:true}),hud=narrativeHudRects(1280,800);
  try{
    // Each assertion uses real posed geometry, not merely the padded framing
    // box. It covers both side panels, every camera and the independently
    // moving stone, including the large movement after the starting cue.
    for(const[id,shotIndex,name,time,hudIndex]of[
      ['orpheus',0,'Eurydice',0,2],['orpheus',0,'Orpheus',11,3],
      ['orpheus',1,'Orpheus',22,3],['orpheus',2,'Eurydice',0,2],
      ['sisyphus',0,'sisyphus-boulder',10,3],['sisyphus',0,'Sisyphus',20,3],
      ['sisyphus',1,'Sisyphus',0,2],['sisyphus',1,'sisyphus-boulder',16,3],
      ['sisyphus',2,'sisyphus-boulder',14,3],
    ]){
      myths.update(0);myths.replay(id);myths.update(time);myths.root.updateWorldMatrix(true,true);
      const body=new THREE.Box3().setFromObject(myths.root.getObjectByName(name),true);
      const projected=projectedBounds(body,authoredNarrativeCamera(id,shotIndex),1280,800);
      assert.ok(overlaps(projected,hud[hudIndex]),`${id}/${shotIndex}/${name}/${time}: reproduce the photographed panel obstruction`);
    }
  }finally{myths.dispose();}
});

for(const[id,names,fitter]of[
  ['orpheus',['Orpheus','Eurydice'],fitOrpheusShot],
  ['sisyphus',['Sisyphus','sisyphus-boulder'],fitSisyphusShot],
])test(`${id}: every actual cycle pose fits all three retained bearings and Persian/English desktop/phone HUDs`,()=>{
  const myths=createMythScenes({parent:new THREE.Group(),webgl:true});
  try{
    const performance=nativePerformance(myths,id,names),union=new THREE.Box3();
    performance.forEach(pose=>pose.boxes.forEach(({box})=>union.union(box)));
    assert.ok(union.max.x-union.min.x>(id==='orpheus'?20:15),'the test must include the entire walk, not only a held pose');
    if(id==='sisyphus')assert.ok(union.max.y-union.min.y>9,'the boulder must reach the high end of the real slope');
    for(const[width,height]of[[1280,800],[390,844],[320,568]])for(const language of['fa','en'])for(const shotIndex of[0,1,2]){
      const occluders=narrativeHudRects(width,height,language),fit=fitter({shotIndex,width,height,occluders});
      assert.ok(fit);const camera=cameraFor(fit,width,height),frame=projectedBounds(fit.bounds,camera,width,height);
      assert.ok(frame.depth.every(z=>z>-1&&z<1));
      assert.ok(frame.left>=fit.frame.left-.01&&frame.right<=fit.frame.right+.01&&frame.top>=fit.frame.top-.01&&frame.bottom<=fit.frame.bottom+.01);
      assert.ok(occluders.every(hud=>!overlaps(frame,hud)),`${id}/${shotIndex}/${width}/${language}: entire lane intersects HUD`);
      const shot=mythShot(id,shotIndex);
      const expected=width/height<.85
        ?new THREE.Vector3(...(id==='orpheus'?[.2,.55,1]:[shotIndex===1?.3:.18,.37,1]))
        :new THREE.Vector3(...shot.camera.position).sub(new THREE.Vector3(...shot.camera.target));
      assert.ok(fit.position.clone().sub(fit.target).normalize().dot(expected.normalize())>1-1e-12,'retain each authored viewing direction');
      for(const{time,beat,boxes}of performance)for(const{name,box}of boxes){
        const context=`${id}/${shotIndex}/${width}/${language}/${beat}/${time}/${name}`;
        assert.ok(fit.bounds.containsBox(box),`${context}: native pose escapes the complete framing envelope`);
        const projected=projectedBounds(box,camera,width,height);
        assert.ok(projected.depth.every(z=>z>-1&&z<1),`${context}: native pose falls outside camera depth`);
        assert.ok(projected.left>=fit.frame.left&&projected.right<=fit.frame.right&&projected.top>=fit.frame.top&&projected.bottom<=fit.frame.bottom,`${context}: native pose escapes the free frame`);
        assert.ok(occluders.every(hud=>!overlaps(projected,hud)),`${context}: native actor or stone intersects HUD`);
        assert.ok(projected.bottom-projected.top>(id==='orpheus'?18:10),`${context}: unnecessary retreat makes the subject disappear`);
      }
    }
    for(const shotIndex of[-1,3,NaN])assert.equal(fitter({shotIndex,width:1280,height:800}),null);
    assert.equal(fitter({shotIndex:1,width:320,height:568,occluders:[rect(0,0,320,568)]}),null);
    const fa=fitter({shotIndex:1,width:1280,height:800,occluders:narrativeHudRects(1280,800,'fa')});
    const en=fitter({shotIndex:1,width:1280,height:800,occluders:narrativeHudRects(1280,800,'en')});
    assert.ok(fa.offsetX>0&&en.offsetX<0,'language refit moves the composition clear of the current player');
  }finally{myths.dispose();}
});

// Rectangles rounded outward from svg-mobile-night-house-2.png in #12's
// 46808675744 artifact (390x844); smaller sizes below are stress fixtures.
test('regional portrait refit excludes the actual Atlas and keeps clear compositions unchanged',()=>{
  const hud=[{left:14,right:375,top:12,bottom:60},{left:14,right:375,top:79,bottom:129},
    {left:14,right:132,top:136,bottom:309},{left:205,right:375,top:136,bottom:178},
    {left:14,right:375,top:434,bottom:747},{left:9,right:381,top:758,bottom:834}];
  const projected={left:34,right:332,top:190,bottom:355};
  assert.ok(overlaps(projected,hud[2]),'old subject envelope crosses Atlas');
  const safe=regionHudFrame({width:390,height:844,occluders:hud,projected});
  assert.ok(safe);assert.ok(safe.left>=144&&safe.right<=366&&safe.top>=190&&safe.bottom<=422);
  assert.ok(hud.every(r=>!overlaps(safe,r)));
  assert.equal(regionHudFrame({width:390,height:844,occluders:hud,projected:{left:158,right:310,top:211,bottom:400}}),null);
});
test('regional portrait refit handles compact layouts, translated overlays and a fully covered view',()=>{
  const width=320,height=568,projected={left:30,right:290,top:195,bottom:273};
  for(const side of ['left','right']) {
    const nav=side==='left'?{left:14,right:132,top:136,bottom:309}:{left:188,right:306,top:136,bottom:309};
    const hud=[nav,{left:14,right:306,top:79,bottom:129},{left:14,right:306,top:290,bottom:471},{left:9,right:311,top:482,bottom:558}];
    const safe=regionHudFrame({width,height,occluders:hud,projected});
    assert.ok(safe);assert.ok(hud.every(r=>!overlaps(safe,r)));
    assert.ok(safe.right-safe.left>=width*.25&&safe.bottom-safe.top>=height*.12);
  }
  assert.equal(regionHudFrame({width,height,occluders:[{left:0,top:0,right:width,bottom:height}],projected}),null);
});
