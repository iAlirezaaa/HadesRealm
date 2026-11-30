import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WORLD_PLACES, mapPlaceForRegion, regionPhase } from '../src/world-plan.js';
import { REGIONS, WORLD_BOUNDS, WORLD_METRICS, riverCenterZ } from '../src/world-layout.js';
import { PHASE_FIVE_REGIONS, REMAINING_ROUTE } from '../src/phase-five-layout.js';
import { EXPANSION_FOOTPRINTS, EXPANSION_CONNECTIONS, EXPANSION_APRONS, expansionEntry } from '../src/phase-five-geography.js';
import { WORLD_LANDFORMS, WORLD_CONNECTIONS, ATLAS_WATER_REACHES, nearestOnPath, acheronHalfWidth, stripSections, atlasProjection } from '../src/world-geography.js';
import { REGION_EXPLORATIONS, regionExploration, regionChapter } from '../src/region-explorations.js';
import { CHAPTER_BOOKMARK_KEY, createChapterBookmarks } from '../src/chapter-bookmarks.js';
import { normalizeAtlasQuery, searchAtlasPlaces } from '../src/atlas-search.js';

const expected = ['hades-treasury','palace-halls','charon-dock','orpheus-ascent','forgetfulness-seats','danaid-court','tityos-rock','tiresias-precinct','erinyes-sanctuary','ascalaphus-orchard','menoetes-pasture','horn-ivory-gates','warriors-meadow','psyche-descent','waystation'];
const knowledge=JSON.parse(await readFile(new URL('../src/mythology/knowledge.json',import.meta.url),'utf8'));
const sourceIds=new Set(knowledge.sources.map(s=>s.id)), characterIds=new Set(knowledge.characters.map(c=>c.id));
const inside=(point,polygon)=>{
  let hit=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];
    if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
  }
  return hit;
};
const groundAt=(x,z)=>WORLD_LANDFORMS.find(f=>inside([x,z],f.outline)&&!f.holes.some(h=>inside([x,z],h)));

test('all fifteen requested locations have actual independent anchors and forty-five sourced views',()=>{
  assert.deepEqual(Object.keys(PHASE_FIVE_REGIONS).sort(),[...expected].sort());
  assert.deepEqual(WORLD_PLACES.filter(p=>p.phase===5).map(p=>p.id).sort(),[...expected].sort());
  assert.deepEqual([...REMAINING_ROUTE].sort(),[...expected].sort());
  assert.equal(WORLD_PLACES.length,42);
  assert.equal(knowledge.regions.length,42);
  assert.deepEqual(knowledge.regions.map(r=>r.id).sort(),WORLD_PLACES.map(p=>p.id).sort(),'no catalogue-only location or hidden camera proxy remains');
  assert.equal(Object.values(REGION_EXPLORATIONS).flatMap(e=>e.views).length,111);
  for(const id of expected){
    const entry=regionExploration(id),record=knowledge.regions.find(r=>r.id===id);
    assert.equal(mapPlaceForRegion(id).id,id);assert.equal(regionPhase(id),5);
    assert.equal(REGIONS[id],PHASE_FIVE_REGIONS[id]);assert.equal(entry.chapter,'remaining');
    assert.equal(regionChapter(id).route,REMAINING_ROUTE);assert.equal(entry.views.length,3);
    assert.equal(new Set(entry.views.map(v=>v.id)).size,3);
    assert.equal(entry.icon,mapPlaceForRegion(id).icon,id+' map/view icon mismatch');
    for(const source of entry.sourceIds){assert.ok(sourceIds.has(source),id+' source '+source);assert.ok(record.sources.some(ref=>ref.id===source&&ref.passage.trim()),id+' passage '+source);}
    for(const character of entry.characterIds)assert.ok(characterIds.has(character),id+' character '+character);
    for(const language of ['fa','en']){
      assert.ok(entry.tradition[language].trim());
      assert.equal(new Set(entry.views.map(v=>v.title[language])).size,3);
      for(const v of entry.views)assert.ok(v.title[language].trim()&&v.caption[language].trim());
    }
    for(const v of entry.views){
      for(const vector of [v.camera.position,v.camera.target,...v.bounds,v.portraitOffset])assert.ok(vector.length===3&&vector.every(Number.isFinite),id+'/'+v.id);
      for(const b of v.bounds)for(const [axis,key] of [[0,'X'],[1,'Y'],[2,'Z']])assert.ok(b[axis]>=WORLD_BOUNDS['min'+key]&&b[axis]<=WORLD_BOUNDS['max'+key],id+' outside expanded world');
    }
  }
});

test('expanded country supports all new dry floors without filling the earlier seas and lakes',()=>{
  assert.equal(WORLD_METRICS.width,1060);assert.equal(WORLD_METRICS.depth,870);assert.equal(WORLD_METRICS.ordinarySoulHeight,1.7);
  assert.deepEqual(Object.keys(EXPANSION_FOOTPRINTS).sort(),[...expected].sort());
  for(const id of expected){
    const r=REGIONS[id],f=EXPANSION_FOOTPRINTS[id];
    assert.ok(Number.isFinite(f.base));
    for(const [x,z] of [[0,0],...f.outline]){
      const floor=groundAt(r.x+x,r.z+z);
      assert.ok(floor,id+' floor unsupported at '+[r.x+x,r.z+z]);
      assert.ok(floor.top<=r.y+f.top+.001,id+' country covers regional floor');
    }
    if(r.y+f.top>f.base+.1){
      const apron=EXPANSION_APRONS.find(a=>a.id===id+'-foothills');assert.ok(apron,id+' lacks joined slopes');
      assert.deepEqual(apron.outline,f.outline.map(([x,z])=>[r.x+x,r.z+z]));
      assert.equal(apron.top,r.y+f.top);
    }
  }
  for(const [x,z] of [[-415,-115],[-410,-160],[-294,-168],[-283,-191],[-330,158],[32,151]])assert.equal(groundAt(x,z),undefined,'retained water covered at '+[x,z]);
  for(let x=-225;x<365;x+=5)assert.equal(groundAt(x,riverCenterZ(x)),undefined,'Acheron covered at '+x);
  for(const river of ATLAS_WATER_REACHES)for(const section of stripSections(river.points,river.width,2)){
    for(const [x,,z] of [section.center,section.left,section.right])for(const id of expected){
      const r=REGIONS[id],floor=EXPANSION_FOOTPRINTS[id];
      assert.equal(inside([x-r.x,z-r.z],floor.outline),false,id+' foundation covers '+river.id+' at '+[x,z]);
    }
  }
});

test('every new approach reaches its exact stage entrance over supported country or an explicit bridge',()=>{
  for(const id of expected){
    const route=EXPANSION_CONNECTIONS.find(r=>r.regionId===id);assert.ok(route,id+' missing road');
    assert.deepEqual(route.points.at(-1),expansionEntry(id));
    const origin=route.points[0];
    assert.ok(id==='palace-halls'||WORLD_CONNECTIONS.some(other=>other!==route&&nearestOnPath(origin[0],origin[2],other.points).distance<.01),id+' isolated route');
  }
  for(const route of EXPANSION_CONNECTIONS){
    for(const section of stripSections(route.points,route.width,3)){
      const [x,y,z]=section.center;
      assert.ok([x,y,z].every(Number.isFinite));
      assert.ok(x>=WORLD_BOUNDS.minX&&x<=WORLD_BOUNDS.maxX&&z>=WORLD_BOUNDS.minZ&&z<=WORLD_BOUNDS.maxZ);
      if(!route.bridge)for(const [px,,pz] of [section.center,section.left,section.right])assert.ok(groundAt(px,pz),route.id+' unsupported road edge at '+[px,pz]);
      if(Math.abs(z-riverCenterZ(x))<acheronHalfWidth(x)&&x>=-410&&x<=368)assert.ok(route.bridge,'new road lies in Acheron: '+route.id);
    }
  }
});

test('all forty-two map positions fit the same-axis atlas projection',()=>{
  const p=atlasProjection(WORLD_BOUNDS,240,210,12);
  assert.ok(Math.abs((p.x(20)-p.x(0))-(p.y(20)-p.y(0)))<1e-10);
  for(const place of WORLD_PLACES){const r=REGIONS[place.id];assert.ok(p.x(r.x)>=12&&p.x(r.x)<=228&&p.y(r.z)>=12&&p.y(r.z)<=198,place.id);}
});

test('atlas lookup finds Persian Arabic letter variants and either language without hiding destinations',()=>{
  assert.equal(searchAtlasPlaces(WORLD_PLACES,'').length,42);
  assert.equal(searchAtlasPlaces(WORLD_PLACES,'تيرسياس')[0].id,'tiresias-precinct');
  assert.equal(searchAtlasPlaces(WORLD_PLACES,'شاخ عاج')[0].id,'horn-ivory-gates');
  assert.equal(searchAtlasPlaces(WORLD_PLACES,'Psyche')[0].id,'psyche-descent');
  assert.equal(searchAtlasPlaces(WORLD_PLACES,'charon dock')[0].id,'charon-dock');
  assert.equal(searchAtlasPlaces(WORLD_PLACES,'no such location').length,0);
  assert.equal(normalizeAtlasQuery('  كاخِ هادس  '),'کاخ هادس');
});

test('the new chapter preserves all older bookmarks and restores every new view after reload',()=>{
  const older={version:1,bookmarks:{depths:{regionId:'tartarus',viewId:'descent'},shades:{regionId:'palace',viewId:null},memory:{regionId:'mnemosyne',viewId:'detail'}}};
  const values=new Map([[CHAPTER_BOOKMARK_KEY,JSON.stringify(older)],['hadesrealm.world.v1','retained visits']]);
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  const store=createChapterBookmarks({storage});
  for(const id of expected)for(const [index,view] of regionExploration(id).views.entries()){
    assert.ok(store.remember(id,index));const reloaded=createChapterBookmarks({storage});
    assert.deepEqual(reloaded.get('remaining'),{regionId:id,viewId:view.id,index});
    for(const [chapter,bookmark] of Object.entries(older.bookmarks))assert.deepEqual(reloaded.getState().bookmarks[chapter],bookmark);
    assert.equal(values.get('hadesrealm.world.v1'),'retained visits');
  }
});
