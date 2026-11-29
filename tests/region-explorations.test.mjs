import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SHADES_EXPLORATIONS, SHADES_ROUTE, regionExploration, regionView, nextShadePlace } from '../src/region-explorations.js';
import { SHADES_WATERS_VIEWS } from '../src/shades-waters.js';
import { WORLD_PLACES, isDetailedRegion, regionPhase } from '../src/world-plan.js';
import { REGIONS, WORLD_BOUNDS } from '../src/world-layout.js';

const knowledge = JSON.parse(await readFile(new URL('../src/mythology/knowledge.json', import.meta.url), 'utf8'));
const regionIds = ['asphodel','persephone-garden','styx','cocytus','unburied-shore'];
const sourceIds = new Set(knowledge.sources.map(entry => entry.id));
const characterIds = new Set(knowledge.characters.map(entry => entry.id));
const bilingual = value => {
  for (const language of ['fa','en']) {
    assert.equal(typeof value?.[language],'string');
    assert.ok(value[language].trim());
    assert.doesNotMatch(value[language],/\\u[0-9a-f]{4}/i);
  }
};
const vector = value => {
  assert.ok(Array.isArray(value) && value.length === 3);
  assert.ok(value.every(Number.isFinite));
};

test('five phase-two environments provide fifteen sourced bilingual compositions', () => {
  assert.deepEqual(Object.keys(SHADES_EXPLORATIONS),regionIds);
  assert.equal(Object.values(SHADES_EXPLORATIONS).flatMap(entry => entry.views).length,15);
  for (const [id,entry] of Object.entries(SHADES_EXPLORATIONS)) {
    assert.equal(isDetailedRegion(id),true);
    assert.equal(regionPhase(id),2);
    assert.ok(REGIONS[id]);
    assert.equal(WORLD_PLACES.find(place => place.id === id)?.icon,entry.icon);
    assert.ok(entry.sourceIds.length && entry.characterIds.length);
    entry.sourceIds.forEach(sourceId => assert.ok(sourceIds.has(sourceId),`${id}: missing source ${sourceId}`));
    entry.characterIds.forEach(characterId => assert.ok(characterIds.has(characterId),`${id}: missing character ${characterId}`));
    assert.equal(entry.views.length,3);
    assert.equal(new Set(entry.views.map(view => view.id)).size,3);
    for (const [index,view] of entry.views.entries()) {
      assert.equal(regionView(id,index),view);
      assert.match(view.id,/^[a-z]+(?:-[a-z]+)*$/);
      bilingual(view.title);bilingual(view.caption);
      vector(view.camera.target);vector(view.camera.position);
      assert.notDeepEqual(view.camera.target,view.camera.position);
      assert.equal(view.bounds.length,2);
      view.bounds.forEach(vector);
      for (let axis=0;axis<3;axis++) {
        assert.ok(view.bounds[0][axis] < view.bounds[1][axis]);
        assert.ok(view.camera.target[axis] >= view.bounds[0][axis] && view.camera.target[axis] <= view.bounds[1][axis],`${id}/${view.id}: target must remain inside its portrait subject bounds`);
      }
      assert.ok(view.camera.target[0] >= WORLD_BOUNDS.minX && view.camera.target[0] <= WORLD_BOUNDS.maxX);
      assert.ok(view.camera.target[2] >= WORLD_BOUNDS.minZ && view.camera.target[2] <= WORLD_BOUNDS.maxZ);
    }
  }
});

test('water and shore camera records agree with the actual geometry module', () => {
  for (const id of ['styx','cocytus','unburied-shore']) {
    const entry=regionExploration(id);
    assert.deepEqual(entry.views.map(view => view.id).sort(),Object.keys(SHADES_WATERS_VIEWS[id]).sort());
    for (const view of entry.views) {
      const authored=SHADES_WATERS_VIEWS[id][view.id];
      assert.deepEqual(view.camera,{target:authored.target,position:authored.position},`${id}/${view.id}`);
      assert.deepEqual(view.bounds,authored.bounds,`${id}/${view.id} portrait composition`);
    }
  }
});

test('optional chapter navigation covers phase two and stops cleanly at the palace', () => {
  assert.deepEqual(SHADES_ROUTE,['asphodel','persephone-garden','cocytus','styx','unburied-shore','palace']);
  assert.deepEqual([...SHADES_ROUTE].sort(),WORLD_PLACES.filter(place => place.phase === 2).map(place => place.id).sort());
  for (const [index,id] of SHADES_ROUTE.entries()) {
    assert.equal(isDetailedRegion(id),true);
    assert.equal(nextShadePlace(id),SHADES_ROUTE[index+1] || null);
  }
  for (const missing of ['missing','toString','__proto__',undefined,null]) {
    assert.equal(regionExploration(missing),null);
    assert.equal(regionView(missing),null);
    assert.equal(nextShadePlace(missing),null);
  }
  for (const invalid of [-1,3,NaN,Infinity,.5,'0',null]) assert.equal(regionView('asphodel',invalid),null);
  assert.equal(regionView('asphodel'),regionExploration('asphodel').views[0]);
});
