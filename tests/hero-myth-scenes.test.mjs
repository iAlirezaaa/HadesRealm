import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {HERO_MYTH_EPISODES,HERO_MYTH_LAYOUTS} from '../src/hero-myth-episodes.js';
import {createHeroMythScenes} from '../src/hero-myth-scenes.js';
import {REGIONS} from '../src/world-layout.js';
import {STORY_EXPANSION_FOOTPRINTS} from '../src/story-expansion-cameras.js';

const knowledge=JSON.parse(readFileSync(new URL('../src/mythology/knowledge.json',import.meta.url)));
const snapshot=root=>{
  const states=[];root.traverse(o=>states.push([o.name,o.visible,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),o.material?.opacity??1]));return states;
};
const contains=(outline,x,z)=>{
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const a=outline[i],b=outline[j];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
};

test('four researched hero episodes link to the existing catalogue, with readable bilingual camera beats',()=>{
  const storyIds=new Set(knowledge.stories.map(x=>x.id)),sourceIds=new Set(knowledge.sources.map(x=>x.id)),characterIds=new Set(knowledge.characters.map(x=>x.id));
  assert.deepEqual(HERO_MYTH_EPISODES.map(x=>x.id),['odysseus-nekyia','hermes-procession','heracles-cerberus','chair-forgetfulness']);
  for(const episode of HERO_MYTH_EPISODES){
    assert.equal(episode.storyId,episode.id);assert.ok(storyIds.has(episode.storyId));assert.ok(REGIONS[episode.regionId]);
    assert.ok(episode.sourceIds.every(id=>sourceIds.has(id)));assert.ok(episode.characterIds.every(id=>characterIds.has(id)));
    assert.equal(episode.shots.length,3);assert.equal(new Set(episode.shots.map(x=>x.id)).size,3);
    for(const field of['title','subtitle','tradition','interpretation'])assert.ok(episode[field].fa&&episode[field].en);
    for(const shot of episode.shots){
      assert.ok(shot.title.fa&&shot.title.en&&shot.text.fa&&shot.text.en);assert.ok(shot.text.fa.length<=190);
      assert.ok(shot.subjectNames.length>1);assert.equal(shot.bounds.length,2);
      assert.ok(new THREE.Vector3(...shot.camera.position).distanceTo(new THREE.Vector3(...shot.camera.target))>10);
      for(const v of[shot.camera.position,shot.camera.target,...shot.bounds])assert.ok(v.length===3&&v.every(Number.isFinite));
      for(let axis=0;axis<3;axis++)assert.ok(shot.bounds[0][axis]<shot.bounds[1][axis]);
    }
  }
});

test('all new story slabs sit on actual existing regional ground and stay within its outline',()=>{
  const outlines={
    'tiresias-precinct':STORY_EXPANSION_FOOTPRINTS['tiresias-precinct'].outline,
    'forgetfulness-seats':STORY_EXPANSION_FOOTPRINTS['forgetfulness-seats'].outline,
    'dream-gates':[[-35,21],[-32,-28],[-10,-39],[18,-35],[34,-21],[35,17],[13,29],[-14,28]],
    taenarum:[[-32,-9],[-24,-28],[6,-30],[28,-15],[30,10],[15,24],[-8,24],[-30,14]],
  };
  const tops={'tiresias-precinct':.05,'forgetfulness-seats':.05,'dream-gates':.04,taenarum:0};
  const scene=createHeroMythScenes({parent:new THREE.Group()});scene.root.updateMatrixWorld(true);
  for(const episode of HERO_MYTH_EPISODES){
    const layout=HERO_MYTH_LAYOUTS[episode.id],region=REGIONS[episode.regionId],record=scene.supportRecords.find(x=>x.id===episode.id);
    assert.equal(record.bottom,region.y+tops[episode.regionId]);
    const [w,d]=layout.footprint;
    for(const dx of[-w/2,w/2])for(const dz of[-d/2,d/2])assert.ok(contains(outlines[episode.regionId],layout.position[0]-region.x+dx,layout.position[2]-region.z+dz),episode.id+' must not overhang its host landform.');
    const ray=new THREE.Raycaster(new THREE.Vector3(layout.position[0],record.top+2,layout.position[2]),new THREE.Vector3(0,-1,0));
    const hits=ray.intersectObject(scene.staticRoot.getObjectByName('hero-stage-'+episode.id),true);
    assert.ok(hits.some(hit=>Math.abs(hit.point.y-record.top)<.001),episode.id+' needs a real, upward-facing support surface.');
  }
  scene.dispose();
});

test('chapter selection changes the action: seer speaks, shades travel, guardian returns, one prisoner rises',()=>{
  const scene=createHeroMythScenes({parent:new THREE.Group(),webgl:false}),get=name=>scene.root.getObjectByName(name);
  scene.update(100);
  scene.seek('odysseus-nekyia',0);const earlyDistance=get('Nekyia-Odysseus').position.distanceTo(get('Nekyia-Tiresias').position);
  scene.seek('odysseus-nekyia',1);assert.ok(get('Nekyia-Odysseus').position.distanceTo(get('Nekyia-Tiresias').position)<earlyDistance-3);
  assert.ok(get('Nekyia-Tiresias-arm--1').rotation.x<-.8,'The prophecy beat includes a deliberate speaking gesture.');
  scene.seek('hermes-procession',0);const start=get('Procession-Hermes').position.x;
  scene.seek('hermes-procession',2);assert.ok(get('Procession-Hermes').position.x>start+9);
  const shadeX=Array.from({length:6},(_,i)=>get('Procession-shade-'+i).position.x);
  assert.ok(shadeX.every(x=>x<get('Procession-Hermes').position.x));assert.equal(new Set(shadeX).size,3);
  scene.seek('heracles-cerberus',1);assert.ok(get('Labour-Heracles-torso').rotation.x>.2,'The capture uses a deliberate bodily hold.');
  scene.update(108.5);const outward=get('Labour-Cerberus').position.x;
  scene.seek('heracles-cerberus',2);assert.ok(get('Labour-Cerberus').position.x>outward+.6,'The dog is visibly brought back.');
  for(let i=0;i<3;i++)assert.ok(get('Cerberus-story-head-'+i));assert.ok(get('Cerberus-story-serpent-tail'));
  const names=[];get('Labour-Heracles').traverse(o=>names.push(o.name));assert.ok(names.every(name=>!/sword|club|weapon/.test(name)));
  scene.seek('chair-forgetfulness',0);assert.equal(get('Seats-Theseus').userData.seated,1);assert.equal(get('Seats-Pirithous').userData.seated,1);
  scene.seek('chair-forgetfulness',2);assert.equal(get('Seats-Theseus').userData.seated,0);assert.equal(get('Seats-Pirithous').userData.seated,1);
  assert.equal(get('Theseus-story-bindings').visible,false);assert.equal(get('Pirithous-story-bindings').visible,true);
  scene.dispose();
});

test('shared-time pause, seeking isolation, finite geometry and a bounded native/SVG scene budget',()=>{
  for(const webgl of[true,false]){
    const scene=createHeroMythScenes({parent:new THREE.Group(),webgl});
    assert.equal(scene.motionRoots.length,4);assert.equal(scene.staticRoot.children.length,4);
    assert.ok(scene.getInfo().triangles<7500);assert.ok(scene.getInfo().meshes<300);
    for(const episode of HERO_MYTH_EPISODES)for(const shot of episode.shots)for(const name of shot.subjectNames)assert.ok(scene.root.getObjectByName(name),name);
    scene.update(5);const held=snapshot(scene.root);scene.update(5);assert.deepEqual(snapshot(scene.root),held);
    const other=snapshot(scene.motionRoots[0]);scene.seek('chair-forgetfulness',2);assert.deepEqual(snapshot(scene.motionRoots[0]),other);
    const seekPose=snapshot(scene.root);scene.update(5);assert.deepEqual(snapshot(scene.root),seekPose);scene.update(5.5);assert.notDeepEqual(snapshot(scene.root),seekPose);
    for(const elapsed of[0,1,7,10,13,18,22,25.999,26,27.999,28,10000,NaN]){
      scene.update(elapsed);scene.root.updateMatrixWorld(true);
      scene.root.traverse(o=>{
        assert.ok([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()].every(Number.isFinite));
        if(o.isMesh){assert.ok(!o.isInstancedMesh);assert.ok([...o.geometry.getAttribute('position').array].every(Number.isFinite));}
      });
    }
    assert.equal(scene.seek('absent-story',0),false);scene.dispose();
  }
});

test('teardown disposes owned geometry once without touching a caller-owned scene',()=>{
  const parent=new THREE.Group(),external=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());parent.add(external);
  const scene=createHeroMythScenes({parent});let owned=0,externalCount=0;
  external.geometry.addEventListener('dispose',()=>externalCount++);
  const geos=new Set();scene.root.traverse(o=>{if(o.geometry)geos.add(o.geometry);});
  geos.forEach(g=>g.addEventListener('dispose',()=>owned++));
  scene.dispose();const first=owned;scene.dispose();scene.update(30);
  assert.ok(first>0);assert.equal(first,owned);assert.equal(externalCount,0);assert.deepEqual(parent.children,[external]);assert.equal(scene.seek('odysseus-nekyia',1),false);
  external.geometry.dispose();external.material.dispose();assert.throws(()=>createHeroMythScenes({parent:{}}),TypeError);
});
