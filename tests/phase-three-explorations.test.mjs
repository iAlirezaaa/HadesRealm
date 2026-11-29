import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { PHASE_THREE_EXPLORATIONS, DEPTHS_ROUTE } from '../src/phase-three-explorations.js';
import { regionView,nextRegionPlace,regionChapter,SHADES_ROUTE } from '../src/region-explorations.js';
import { DEPTHS_VIEWS } from '../src/depths-environments.js';
import { BLESSED_VIEWS } from '../src/blessed-environments.js';
import { isDetailedRegion,WORLD_PLACES } from '../src/world-plan.js';
import { REGIONS } from '../src/world-layout.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
import { createPunishmentLandscapes } from '../src/punishment-landscapes.js';
const knowledge=JSON.parse(await readFile(new URL('../src/mythology/knowledge.json',import.meta.url),'utf8'));

test('phase three has eight independent sourced places and twenty-four usable views',()=>{
  assert.equal(DEPTHS_ROUTE.length,8);assert.equal(new Set(DEPTHS_ROUTE).size,8);
  assert.deepEqual(Object.keys(PHASE_THREE_EXPLORATIONS).sort(),[...DEPTHS_ROUTE].sort());
  assert.deepEqual(WORLD_PLACES.filter(p=>p.phase===3).map(p=>p.id).sort(),[...DEPTHS_ROUTE].sort());
  const sources=new Set(knowledge.sources.map(s=>s.id)),people=new Set(knowledge.characters.map(s=>s.id));
  for(const [id,entry]of Object.entries(PHASE_THREE_EXPLORATIONS)){
    assert.ok(REGIONS[id]);assert.equal(isDetailedRegion(id),true);assert.equal(entry.views.length,3);
    entry.sourceIds.forEach(s=>assert.ok(sources.has(s),`${id}: source ${s}`));entry.characterIds.forEach(s=>assert.ok(people.has(s),`${id}: character ${s}`));
    for(const [i,v]of entry.views.entries()){
      assert.equal(regionView(id,i),v);
      for(const field of ['title','caption'])for(const lang of ['fa','en'])assert.ok(v[field][lang]?.trim());
      for(const a of [v.camera.target,v.camera.position,...v.bounds,v.portraitOffset])assert.ok(a.length===3&&a.every(Number.isFinite));
      for(let axis=0;axis<3;axis++){assert.ok(v.bounds[0][axis]<v.bounds[1][axis]);assert.ok(v.camera.target[axis]>=v.bounds[0][axis]&&v.camera.target[axis]<=v.bounds[1][axis],`${id}/${v.id} bounds`);}
      if(v.mythId)assert.ok(MYTH_EPISODES.find(e=>e.id===v.mythId)?.shots[v.mythShot]);
    }
  }
});

test('lightweight UI camera data matches the geometry authors and chapter endpoints stay separate',()=>{
  for(const [id,views]of Object.entries({...DEPTHS_VIEWS,...BLESSED_VIEWS}))for(const [key,expected]of Object.entries(views)){
    const actual=PHASE_THREE_EXPLORATIONS[id].views.find(v=>v.id===key);
    assert.deepEqual(actual.camera,{target:expected.target,position:expected.position},`${id}/${key}`);
    assert.deepEqual(actual.bounds,expected.bounds);assert.deepEqual(actual.portraitOffset,expected.portraitOffset);
  }
  for(const route of [SHADES_ROUTE,DEPTHS_ROUTE])for(const [i,id]of route.entries())assert.equal(nextRegionPlace(id),route[i+1]||null);
  assert.equal(regionChapter('tartarus').id,'depths');assert.equal(regionChapter('styx').id,'shades');
  for(const id of ['__proto__','missing',null])assert.equal(nextRegionPlace(id),null);
});

test('new punishment approaches leave existing myth cameras and named actions clear',()=>{
  const parent=new THREE.Group(),m=createPunishmentLandscapes({parent,webgl:false});parent.updateMatrixWorld(true);
  assert.ok(m.getInfo().triangles<3500);assert.equal(m.motionRoots.length,0);
  const probes=MYTH_EPISODES.flatMap(e=>e.shots.map(s=>({id:e.id,...s.camera})));
  for(const id of ['punishments','sisyphus-slope','tantalus-pool'])for(const v of PHASE_THREE_EXPLORATIONS[id].views)if(v.id!=='boundary')probes.push({id:`${id}/${v.id}`,...v.camera});
  for(const probe of probes){
    const from=new THREE.Vector3(...probe.position),to=new THREE.Vector3(...probe.target),ray=new THREE.Raycaster(from,to.clone().sub(from).normalize(),.1,from.distanceTo(to)-.4);
    assert.equal(ray.intersectObjects(m.occluders,true).length,0,`${probe.id} is blocked by the promenade`);
  }
  let releases=0;m.root.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>releases++);});
  m.dispose();const once=releases;m.dispose();assert.ok(once>0);assert.equal(releases,once);assert.equal(parent.children.length,0);
});
