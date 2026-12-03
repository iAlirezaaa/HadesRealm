import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MYTH_EPISODES, MYTH_LAYOUTS, mythEpisode, mythShot } from '../src/myth-episodes.js';
import { MYTH_BRIDGES } from '../src/myth-bridges.js';
import { createMythScenes } from '../src/myth-scenes.js';

const knowledge=JSON.parse(readFileSync(new URL('../src/mythology/knowledge.json',import.meta.url)));
const sourceIDs=new Set(knowledge.sources.map(entry=>entry.id));
const characterIDs=new Set(knowledge.characters.map(entry=>entry.id));
const regionIDs=new Set(knowledge.regions.map(entry=>entry.id));
const storyIDs=new Set(knowledge.stories.map(entry=>entry.id));
const atlas=JSON.parse(readFileSync(new URL('../src/atlas.json',import.meta.url)));

test('fourteen staged myths resolve to sourcebook records and carry three bilingual, finite camera beats',()=>{
  assert.equal(MYTH_EPISODES.length,14);
  assert.equal(new Set(MYTH_EPISODES.map(episode=>episode.id)).size,14);
  assert.deepEqual(MYTH_EPISODES.filter(episode=>episode.storyId).map(episode=>episode.storyId).sort(),[...storyIDs].sort(),'Every researched story must have exactly one independently reachable episode');
  for(const episode of MYTH_EPISODES){
    assert.ok(regionIDs.has(episode.regionId));
    if(episode.storyId)assert.ok(storyIDs.has(episode.storyId));
    assert.ok(episode.characterIds.length&&episode.characterIds.every(id=>characterIDs.has(id)));
    assert.ok(episode.sourceIds.length&&episode.sourceIds.every(id=>sourceIDs.has(id)));
    assert.equal(episode.shots.length,3);assert.equal(new Set(episode.shots.map(shot=>shot.id)).size,3);
    for(const label of [episode.title,episode.subtitle,episode.interpretation,episode.tradition])assert.ok(label.fa&&label.en);
    for(const shot of episode.shots){
      assert.ok(shot.title.fa&&shot.title.en&&shot.text.fa&&shot.text.en);
      assert.ok(shot.text.fa.length<=190,'The camera player should keep concise Persian captions.');
      for(const vector of [shot.camera.target,shot.camera.position])assert.ok(vector.length===3&&vector.every(Number.isFinite));
      assert.ok(new THREE.Vector3(...shot.camera.position).distanceTo(new THREE.Vector3(...shot.camera.target))>10);
    }
    assert.ok(MYTH_LAYOUTS[episode.id].footprint.every(value=>value>0));
  }
  assert.equal(mythEpisode('unknown'),null);assert.equal(mythShot('unknown',1),null);
  assert.equal(mythShot('orpheus',99),mythEpisode('orpheus').shots[2]);
  assert.equal(mythShot('orpheus',NaN),mythEpisode('orpheus').shots[0]);
});

test('every myth bridge resolves to the existing destination catalogue and usable outbound URLs',()=>{
  const destinationById=new Map(atlas.destinations.map(destination=>[destination.id,destination]));
  assert.deepEqual(Object.keys(MYTH_BRIDGES).sort(),MYTH_EPISODES.map(episode=>episode.id).sort());
  for(const [id,bridge] of Object.entries(MYTH_BRIDGES)){
    assert.ok(bridge.icon&&bridge.title.fa&&bridge.title.en&&bridge.text.fa&&bridge.text.en,id+' needs its bilingual bridge identity.');
    assert.ok(bridge.destinations.length>0,id+' must lead to actual work.');
    assert.equal(new Set(bridge.destinations).size,bridge.destinations.length,id+' repeats a destination.');
    for(const destinationId of bridge.destinations){
      const destination=destinationById.get(destinationId);
      assert.ok(destination,id+' references missing catalogue destination '+destinationId);
      const url=new URL(destination.url);
      assert.equal(url.protocol,'https:',destinationId+' must resolve to an HTTPS destination.');
      assert.ok(url.hostname);assert.equal(url.username,'');assert.equal(url.password,'');
    }
  }
});

function snapshot(root){
  const records=[];root.traverse(object=>{records.push([object.name,object.visible,...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray(),object.material?.opacity??1]);});return records;
}

test('native and vector routes retain fourteen actual tableaux within a bounded geometry budget',()=>{
  for(const webgl of [true,false]){
    const parent=new THREE.Group(),myths=createMythScenes({parent,webgl});
    assert.equal(parent.children[0],myths.root);assert.equal(myths.staticRoot.children.length,6);
    // Eight new retellings add real actors/props to the original six stages.
    assert.equal(myths.getInfo().tableaux,14);assert.ok(myths.getInfo().triangles<=26000);
    // Articulated hands/feet retained from 4.8 and twelve separate SVG floor layers.
    assert.ok(myths.getInfo().meshes<=960);
    assert.equal(myths.motionRoots.length,17);
    for(const id of MYTH_EPISODES.map(episode=>episode.id))assert.ok(myths.motionRoots.some(root=>root.name.startsWith('myth-'+id+'-')));
    myths.root.traverse(object=>{assert.ok(!object.isInstancedMesh,'The SVG route must not silently drop story actors.');});
    for(const actor of ['Hades-Plouton','Persephone-enthroned','Persephone-returning','Orpheus','Eurydice','Sisyphus','Tantalus','Ixion']){
      const object=myths.root.getObjectByName(actor);assert.ok(object,actor+' must exist in the scene.');assert.ok(object.visible,actor+' must be visible in the initial paused pose.');
    }
    myths.dispose();
  }
});

test('caller time drives every tableau and repeating the same time keeps all transforms frozen',()=>{
  const myths=createMythScenes({parent:new THREE.Group(),webgl:false});
  myths.update(3);const initial=Object.fromEntries(myths.motionRoots.map(root=>[root.name,snapshot(root)]));
  myths.update(3);for(const root of myths.motionRoots)assert.deepEqual(snapshot(root),initial[root.name]);
  // Tantalus drinks in the first half of his loop and reaches for the fruit in
  // the second. Sample both actions rather than the branch's intentional hold.
  myths.update(12);for(const root of myths.motionRoots)assert.ok(JSON.stringify(snapshot(root))!==JSON.stringify(initial[root.name]),root.name+' should contain meaningful motion.');
  for(const time of [0,17.99,18,21.99,22,52,10000]){
    myths.update(time);myths.root.traverse(object=>{assert.ok([...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray()].every(Number.isFinite));});
  }
  myths.dispose();
});

test('story-shot seeking aligns a single myth to its beat without resetting other myths or the shared clock',()=>{
  const myths=createMythScenes({parent:new THREE.Group(),webgl:false});myths.update(100);
  const other= snapshot(myths.motionRoots.find(root=>root.name==='myth-ixion-wheel'));
  const boulder=myths.root.getObjectByName('sisyphus-boulder');
  assert.equal(myths.seek('sisyphus',0),true);const foot=boulder.position.x;
  assert.equal(myths.seek('sisyphus',1),true);assert.ok(boulder.position.x>foot+8,'The summit beat should show a nearly completed ascent.');
  assert.deepEqual(snapshot(myths.motionRoots.find(root=>root.name==='myth-ixion-wheel')),other);
  const held=snapshot(myths.root);myths.update(100);assert.deepEqual(snapshot(myths.root),held);
  myths.update(100.5);assert.notDeepEqual(snapshot(myths.root),held);
  assert.equal(myths.seek('unrecognised',1),false);
  myths.dispose();
});

test('myth scene teardown is idempotent and does not dispose a caller-owned object',()=>{
  const parent=new THREE.Group(),external=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());parent.add(external);
  let externalDisposals=0;external.geometry.addEventListener('dispose',()=>externalDisposals++);
  const myths=createMythScenes({parent});let ownedDisposals=0;
  const geometries=new Set();myths.root.traverse(object=>{if(object.geometry)geometries.add(object.geometry);});
  geometries.forEach(geometry=>geometry.addEventListener('dispose',()=>ownedDisposals++));
  myths.dispose();const first=ownedDisposals;myths.dispose();myths.update(500);
  assert.equal(ownedDisposals,first);assert.ok(first>0);assert.equal(externalDisposals,0);assert.deepEqual(parent.children,[external]);assert.equal(myths.seek('plouton',1),false);
  external.geometry.dispose();external.material.dispose();
  assert.throws(()=>createMythScenes({parent:{}}),TypeError);
});
