import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_PLACES } from '../src/world-plan.js';
import { REGIONS } from '../src/world-layout.js';
import { WORLD_PASSAGES, WORLD_PORTALS, getPassagePath } from '../src/world-passages.js';
import { atlasPlacesForLevel, atlasPassagesForLevel, passageProfile } from '../src/atlas-passages.js';

const places=WORLD_PLACES.map(place=>({...place,...REGIONS[place.id]}));
test('level filters retain all42 IDs and place the two surface mouths at actual portal coordinates',()=>{
  assert.equal(atlasPlacesForLevel(places).length,42);
  const surface=atlasPlacesForLevel(places,'surface');assert.equal(surface.length,2);
  for(const place of surface){const p=WORLD_PORTALS.find(p=>p.id===place.portalId);assert.deepEqual([place.x,place.y,place.z],p.position);}
  const lower=atlasPlacesForLevel(places,'underworld'),depth=atlasPlacesForLevel(places,'tartarus');
  assert.equal(lower.length,40);assert.deepEqual(depth.map(p=>p.id),['tartarus','titan-prison']);
  assert.equal(new Set([...lower,...depth].map(p=>p.id)).size,42,'no floor switch invents or loses a canonical place');
  assert.deepEqual(atlasPassagesForLevel('tartarus').map(p=>p.id),['tartarus-descent']);
});
test('every elevation profile uses the same arc-length route as the rendered passage',()=>{
  for(const passage of WORLD_PASSAGES){
    const profile=passageProfile(passage.id),path=getPassagePath(passage.id);
    assert.equal(profile.length,path.length);assert.equal(profile.points.length,path.points.length);
    assert.equal(profile.points[0][0],20);assert.equal(profile.points.at(-1)[0],260);
    assert.ok(profile.points.every(p=>p.every(Number.isFinite)));
    assert.equal(profile.minY,Math.min(...path.points.map(p=>p[1])));assert.equal(profile.maxY,Math.max(...path.points.map(p=>p[1])));
    if(passage.id==='orpheus-return')assert.ok(profile.points.at(-1)[1]<profile.points[0][1],'return is shown ascending');
    else assert.ok(profile.points.at(-1)[1]>profile.points[0][1],'descent is shown descending');
  }
});
