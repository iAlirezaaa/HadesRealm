import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { PHASE_FOUR_EXPLORATIONS, MEMORY_ROUTE } from '../src/phase-four-explorations.js';
import { PHASE_FOUR_REGIONS, PHASE_FOUR_LANDFORMS, ACHEROUSIA_LAKE, TAENARUM_COAST_WATERLINE } from '../src/phase-four-layout.js';
import { REGION_EXPLORATIONS, EXPLORATION_CHAPTERS, regionExploration, regionView, regionChapter, nextRegionPlace } from '../src/region-explorations.js';
import { MEMORY_VIEWS, createMemoryEnvironments } from '../src/memory-environments.js';
import { BOUNDARY_VIEWS, createBoundaryEnvironments } from '../src/boundary-environments.js';
import { MEMORY_VIEWS as MEMORY_CAMERA_DATA } from '../src/memory-cameras.js';
import { BOUNDARY_VIEWS as BOUNDARY_CAMERA_DATA } from '../src/boundary-cameras.js';
import { WORLD_PLACES, REGION_GROUPS, isDetailedRegion, mapPlaceForRegion, regionPhase } from '../src/world-plan.js';
import { REGIONS, WORLD_BOUNDS, RIVER, riverCenterZ } from '../src/world-layout.js';
import { worldCameraFov } from '../src/world-camera.js';
import { createPlaceExperience } from '../src/place-experience.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
import { createMythScenes } from '../src/myth-scenes.js';
import { createBlessedEnvironments, BLESSED_VIEWS } from '../src/blessed-environments.js';
import { createShadesLandscape } from '../src/shades-landscape.js';
import { createShadesWaters } from '../src/shades-waters.js';

const knowledge = JSON.parse(await readFile(new URL('../src/mythology/knowledge.json', import.meta.url), 'utf8'));
const sources = new Map(knowledge.sources.map(entry => [entry.id, entry]));
const characters = new Map(knowledge.characters.map(entry => [entry.id, entry]));
const regions = new Map(knowledge.regions.map(entry => [entry.id, entry]));
const expectedRoute = ['night-house','dream-gates','mnemosyne','lethe','acherousia','taenarum','oceanus','avernus','mourning-fields'];
const cameraData = {...MEMORY_VIEWS,...BOUNDARY_VIEWS};
const corners = bounds => Array.from({length:8}, (_, i) => new THREE.Vector3(...[0,1,2].map(axis => bounds[(i >> axis) & 1][axis])));
const bilingual = (value, label) => {
  for (const language of ['fa','en']) {
    assert.equal(typeof value?.[language], 'string', `${label}.${language} must be text`);
    assert.ok(value[language].trim(), `${label}.${language} must be readable`);
    assert.doesNotMatch(value[language], /\\u[0-9a-f]{4}/i, `${label}.${language} contains a displayed escape`);
  }
};

test('nine independent phase-four places provide twenty-seven sourced bilingual compositions', () => {
  assert.deepEqual(MEMORY_ROUTE, expectedRoute);
  assert.deepEqual(Object.keys(PHASE_FOUR_EXPLORATIONS).sort(), [...expectedRoute].sort());
  assert.deepEqual(WORLD_PLACES.filter(place => place.phase === 4).map(place => place.id).sort(), [...expectedRoute].sort());
  assert.equal(Object.values(PHASE_FOUR_EXPLORATIONS).flatMap(entry => entry.views).length, 27);
  assert.equal(Object.values(REGION_EXPLORATIONS).flatMap(entry => entry.views).length, 111, 'all sixty-six earlier views remain alongside forty-five new views');
  assert.equal(new Set(expectedRoute.map(id => `${REGIONS[id].x}/${REGIONS[id].z}`)).size, 9, 'the traditions must not share one relabelled camera location');
  for (const [id, entry] of Object.entries(PHASE_FOUR_EXPLORATIONS)) {
    const place = mapPlaceForRegion(id), record = regions.get(id);
    assert.equal(regionExploration(id), entry); assert.equal(entry.chapter, 'memory');
    assert.equal(place.id, id); assert.equal(place.status, 'ready'); assert.equal(place.icon, entry.icon);
    assert.equal(regionPhase(id), 4); assert.equal(isDetailedRegion(id), true); assert.equal(REGION_GROUPS[id], undefined);
    assert.equal(REGIONS[id], PHASE_FOUR_REGIONS[id], `${id}: rendering and navigation must use the same anchor`);
    bilingual(entry.tradition, `${id}.tradition`);
    for (const [kind, ids, index] of [['source',entry.sourceIds,sources],['character',entry.characterIds,characters]]) {
      assert.ok(ids.length); assert.equal(new Set(ids).size, ids.length);
      for (const token of ids) assert.ok(index.has(token), `${id}: missing ${kind} ${token}`);
    }
    for (const sourceId of entry.sourceIds) assert.ok(record.sources.some(ref => ref.id === sourceId && ref.passage.trim()), `${id}: a camera source must also be inspectable in this place's passage-level research`);
    assert.deepEqual(entry.views.map(view => view.id), ['overview','action','detail']);
    for (const language of ['fa','en']) assert.equal(new Set(entry.views.map(view => view.title[language])).size, 3, `${id}: views need distinct names`);
    for (const [index, view] of entry.views.entries()) {
      assert.equal(regionView(id,index), view);
      bilingual(view.title, `${id}/${view.id}.title`); bilingual(view.caption, `${id}/${view.id}.caption`);
      for (const value of [view.camera.position,view.camera.target,...view.bounds,view.portraitOffset]) assert.ok(value.length === 3 && value.every(Number.isFinite), `${id}/${view.id}: finite camera vectors`);
      assert.notDeepEqual(view.camera.position, view.camera.target);
      for (let axis=0; axis<3; axis++) {
        assert.ok(view.bounds[0][axis] < view.bounds[1][axis]);
        assert.ok(view.camera.target[axis] >= view.bounds[0][axis] && view.camera.target[axis] <= view.bounds[1][axis], `${id}/${view.id}: camera target belongs to its subject bounds`);
      }
      for (const point of view.bounds) for (const [axis,key] of [[0,'X'],[1,'Y'],[2,'Z']]) assert.ok(point[axis] >= WORLD_BOUNDS['min'+key] && point[axis] <= WORLD_BOUNDS['max'+key], `${id}/${view.id}: the expanded world must contain its subject`);
    }
  }
});

test('UI and native environments share the exact immutable camera arrays', () => {
  assert.equal(MEMORY_VIEWS, MEMORY_CAMERA_DATA); assert.equal(BOUNDARY_VIEWS, BOUNDARY_CAMERA_DATA);
  for (const [id, views] of Object.entries(cameraData)) for (const [key, authored] of Object.entries(views)) {
    const actual = PHASE_FOUR_EXPLORATIONS[id].views.find(view => view.id === key);
    assert.ok(Object.isFrozen(authored));
    assert.equal(actual.camera.target, authored.target, `${id}/${key}: target reference`);
    assert.equal(actual.camera.position, authored.position, `${id}/${key}: position reference`);
    assert.equal(actual.bounds, authored.bounds, `${id}/${key}: portrait subject reference`);
    assert.equal(actual.portraitOffset, authored.portraitOffset, `${id}/${key}: portrait direction reference`);
  }
});

test('Hesiodic, Homeric, Platonic, initiatory and Roman labels keep the accounts distinct', () => {
  const labels = {
    'night-house':[/هزیود/,/Hesiod/], 'dream-gates':[/هومر/,/Homer.*Odyssey 24/],
    mnemosyne:[/لوح.*زرین.*تشرف/,/Gold tablets.*initiatory/], lethe:[/افلاطون.*ویرژیل.*جدا/,/Plato and Virgil.*distinct/],
    acherousia:[/افلاطون.*فایدون/,/Plato.*Phaedo/], taenarum:[/یونانی/,/Greek entrance/],
    oceanus:[/هومر.*کیهانی/,/Homer.*cosmic/], avernus:[/رومی.*ویرژیل/,/Roman.*Virgil/], 'mourning-fields':[/رومی.*ویرژیل/,/Roman.*Virgil/],
  };
  for (const [id, [fa,en]] of Object.entries(labels)) {
    assert.match(PHASE_FOUR_EXPLORATIONS[id].tradition.fa, fa, id);
    assert.match(PHASE_FOUR_EXPLORATIONS[id].tradition.en, en, id);
  }
  const detail = id => PHASE_FOUR_EXPLORATIONS[id].views.find(view => view.id === 'detail').caption.en;
  assert.match(detail('dream-gates'), /horn and ivory.*Odyssey 19.*different/i);
  assert.match(detail('lethe'), /Lethe is the plain and Ameles the river/);
  assert.match(detail('mnemosyne'), /Petelia and the Getty tablet differ/);
  assert.match(detail('mourning-fields'), /distinct from Homeric Asphodel/);
  assert.match(detail('oceanus'), /distinct from the local Acheron, Cocytus and Phlegethon/);
  for (const [id,expected] of [['aeneas',['avernus','mourning-fields']],['cumaean-sibyl',['avernus']],['dido',['mourning-fields']]]) {
    assert.deepEqual(characters.get(id).regionIds.filter(place=>expectedRoute.includes(place)), expected);
    for (const place of expected) assert.ok(PHASE_FOUR_EXPLORATIONS[place].characterIds.includes(id));
  }
});

test('all nine stops render named previous/next travel and a direct optional itinerary in both languages', () => {
  assert.equal(EXPLORATION_CHAPTERS.memory.route, MEMORY_ROUTE);
  const priorDocument = globalThis.document, classes = () => ({toggle(){},remove(){}});
  globalThis.document = {body:{classList:classes()},documentElement:{dir:'rtl'}};
  const element = {innerHTML:'',classList:classes(),addEventListener(){},removeEventListener(){},setAttribute(){},replaceChildren(){this.innerHTML='';}};
  let language = 'fa';
  const esc = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const ui = createPlaceExperience({element,local:value=>value?.[language] || '',tr:(fa,en)=>language==='fa'?fa:en,esc,number:String,icon:()=>'',onView:()=>true});
  try {
    for (language of ['fa','en']) for (const [index,id] of MEMORY_ROUTE.entries()) {
      assert.equal(regionChapter(id).id,'memory'); assert.equal(nextRegionPlace(id), MEMORY_ROUTE[index+1] || null);
      ui.update(id,1);
      const html=element.innerHTML;
      for (const [direction,destination] of [['previous',MEMORY_ROUTE[index-1]],['next',MEMORY_ROUTE[index+1]]]) {
        const match=html.match(new RegExp(`<button([^>]*class="place-step place-step-${direction}"[^>]*)>([\\s\\S]*?)<\\/button>`));
        assert.ok(match, `${id}: ${direction} must be present`);
        if (destination) {
          assert.match(match[1],new RegExp(`data-region="${destination}"`));
          assert.match(match[1],/data-action="world-start"/);
          assert.ok(match[2].includes(esc(WORLD_PLACES.find(place=>place.id===destination).title[language])), `${id}: ${direction} destination must be named`);
        } else {
          assert.match(match[1],/data-action="world-overview"/); assert.doesNotMatch(match[1],/data-region=/);
        }
      }
      const itinerary=html.match(/<div class="place-itinerary"[^>]*>([\s\S]*?)<\/ol>/)?.[1];
      assert.ok(itinerary); assert.match(html, /id="place-itinerary" hidden/);
      assert.deepEqual([...itinerary.matchAll(/data-region="([^"]+)"/g)].map(match=>match[1]), expectedRoute);
      assert.doesNotMatch(itinerary,/\bdisabled\b|aria-disabled="true"/,'every stop is available from a fresh visit');
      assert.equal((itinerary.match(/aria-current="location"/g)||[]).length,1);
      assert.ok(html.includes(`data-kind="regions" data-id="${id}"`),'the current place opens its own sourced record');
      assert.ok(html.includes(esc(PHASE_FOUR_EXPLORATIONS[id].tradition[language])));
      for(const view of PHASE_FOUR_EXPLORATIONS[id].views)assert.ok(html.includes(esc(view.title[language])),'all view choices remain named');
    }
    for(const id of [null,undefined,'unknown','__proto__'])assert.equal(nextRegionPlace(id),null);
  } finally {ui.destroy();if(priorDocument===undefined)delete globalThis.document;else globalThis.document=priorDocument;}
});

// This follows the host's reserved portrait rectangle; assertions below probe
// actual scene actors and projected triangles, not just the camera's target.
function cameraFor(view,width,height,regional=true) {
  const camera=new THREE.PerspectiveCamera(worldCameraFov(width/height),width/height,.2,4000);
  if(width/height>=.85){camera.position.set(...view.position);camera.lookAt(...view.target);}
  else {
    const box=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
    const target=box.getCenter(new THREE.Vector3()),spherical=new THREE.Spherical().setFromVector3(new THREE.Vector3(...view.portraitOffset));
    spherical.phi=THREE.MathUtils.clamp(spherical.phi,Math.PI*.13,Math.PI*.43);
    const back=new THREE.Vector3().setFromSpherical(spherical).normalize(),right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
    const top=regional?Math.min(190,height*.34):Math.min(140,height*.175),bottom=height*(regional?.5:.48);
    const horizontal=Math.max(.45,(width-48)/width),vertical=(bottom-top)/height,tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    let distance=14;
    for(const point of corners(view.bounds)){
      const offset=point.sub(target);
      distance=Math.max(distance,offset.dot(back)+Math.abs(offset.dot(right))/(tangent*camera.aspect*horizontal),offset.dot(back)+Math.abs(offset.dot(up))/(tangent*vertical));
    }
    camera.position.copy(target).addScaledVector(back,distance*1.045);camera.lookAt(target);
    camera.setViewOffset(width,height,0,height/2-(top+bottom)/2,width,height);
  }
  camera.updateMatrixWorld(true);return camera;
}

test('all twenty-seven targets fit desktop and complete subject boxes stay in the reserved mobile scene area',()=>{
  for(const [id,views]of Object.entries(cameraData))for(const [key,view]of Object.entries(views))for(const [width,height]of [[1363,936],[390,844],[320,568]]){
    const camera=cameraFor(view,width,height);
    // Desktop shots may deliberately crop surrounding scenery. Portrait uses
    // the complete authored subject envelope between the header and guide.
    const points=width/height<.85?corners(view.bounds):[new THREE.Vector3(...view.target)];
    for(const point of points){
      const projected=point.project(camera),label=`${id}/${key} ${width}×${height}`;
      assert.ok(Math.abs(projected.x)<1&&Math.abs(projected.y)<1&&projected.z>-1&&projected.z<1,`${label}: subject clipping`);
      if(width/height<.85){const pixelY=(1-projected.y)*height/2;assert.ok(pixelY>=Math.min(190,height*.34)&&pixelY<=height*.5,`${label}: subject overlaps header or guide`);}
    }
  }
});

const descendant=(object,ancestor)=>{for(let current=object;current;current=current.parent)if(current===ancestor)return true;return false;};
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function covers(face,point){
  if(!face.v1)return false;
  const vertices=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen];
  const sides=vertices.map((vertex,i)=>cross(vertex,vertices[(i+1)%3],point));
  return sides.every(value=>value>=-1e-8)||sides.every(value=>value<=1e-8);
}
function integratedScene({retainedTerrain=false}={}){
  const scene=new THREE.Scene(),architecture=createSovereignArchitecture({parent:scene,webgl:false});
  // Build the host's shared country footprints as actual surfaces. Module-only
  // checks miss water hidden underneath a larger mainland top or SVG layer.
  const country=new THREE.Group();country.name='phase-four-country-tops';scene.add(country);
  const ground=new THREE.MeshBasicMaterial({color:'#6e6655',side:THREE.DoubleSide});
  const landforms=[...PHASE_FOUR_LANDFORMS];
  if(retainedTerrain){
    const main=[[-230,-81],[-216,-145],[-179,-185],[-101,-200],[-19,-194],[75,-196],[160,-184],[224,-151],[239,-88],[234,-23],[230,riverCenterZ(230)-15.4]];
    for(let x=210;x>=-230;x-=20)main.push([x,riverCenterZ(x)-15.4]);
    const near=[];for(let x=-240;x<=-40;x+=20)near.push([x,riverCenterZ(x)+15.8]);
    near.push([-32,109],[-52,144],[-126,158],[-208,150],[-244,124]);
    landforms.unshift({id:'retained-mainland',top:3.4,bottom:-94,outline:main},{id:'retained-near-bank',top:.6,bottom:-30,outline:near},
      {id:'retained-palace-terrace',top:25,bottom:3.4,outline:[[-35,-96],[-34,-147],[-12,-171],[43,-169],[72,-145],[68,-103],[42,-91],[-12,-90]]},
      {id:'retained-blessed-terrace',top:16,bottom:3.4,outline:[[-211,-106],[-205,-157],[-173,-176],[-127,-172],[-109,-143],[-116,-94],[-158,-83],[-191,-91]]});
  }
  for(const landform of landforms){
    const shape=new THREE.Shape();landform.outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
    for(const outline of landform.holes||[]){const hole=new THREE.Path();outline.forEach(([x,z],i)=>i?hole.lineTo(x,-z):hole.moveTo(x,-z));hole.closePath();shape.holes.push(hole);}
    const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);
    const surface=new THREE.Mesh(geometry,ground);surface.name=landform.id;surface.position.y=landform.top;surface.renderOrder=-4;country.add(surface);
    const sideBand=(top,bottom,topScale,bottomScale,order,name)=>{
      const positions=[];
      landform.outline.forEach(([x,z],i)=>{
        const [nx,nz]=landform.outline[(i+1)%landform.outline.length];
        const a=[x*topScale,top,z*topScale],b=[nx*topScale,top,nz*topScale],c=[x*bottomScale,bottom,z*bottomScale],d=[nx*bottomScale,bottom,nz*bottomScale];
        positions.push(...a,...b,...c,...b,...d,...c);
      });
      const sides=new THREE.BufferGeometry();sides.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));sides.computeVertexNormals();
      const wall=new THREE.Mesh(sides,ground);wall.name=landform.id+'-'+name;wall.renderOrder=order;country.add(wall);
    };
    if(landform.waterline){
      const {y,upperOrder,lowerOrder}=landform.waterline,splitScale=1-.01*(landform.top-y)/(landform.top-landform.bottom);
      sideBand(landform.top,y,1,splitScale,upperOrder,'wall-upper');sideBand(y,landform.bottom,splitScale,.99,lowerOrder,'wall-underwater');
    }else sideBand(landform.top,landform.bottom,1,.99,-5,'wall');
  }
  const memory=createMemoryEnvironments({parent:scene,webgl:false}),boundary=createBoundaryEnvironments({parent:scene,webgl:false});
  scene.updateMatrixWorld(true);
  return {scene,architecture,country,memory,boundary,dispose(){
    memory.dispose();boundary.dispose();const resources=new Set();
    for(const root of [architecture.root,country])root.traverse(object=>{if(object.geometry)resources.add(object.geometry);if(object.material)resources.add(object.material);});
    resources.forEach(resource=>resource.dispose());architecture.root.removeFromParent();country.removeFromParent();
  }};
}

test('the shared Acherusian opening and elevated Avernus water remain visible above host-country surfaces',()=>{
  const southern=PHASE_FOUR_LANDFORMS.find(land=>land.id==='southern-lake-country');
  assert.equal(southern.holes[0],ACHEROUSIA_LAKE.outline,'the host soil must use the exact same lake opening as its regional scene');
  const environment=integratedScene(),{scene}=environment;
  try{
    for(const [x,z]of [[32,151],[6,151],[58,151]]){
      const ray=new THREE.Raycaster(new THREE.Vector3(x,20,z),new THREE.Vector3(0,-1,0));
      const hit=ray.intersectObject(scene,true)[0];
      assert.ok(hit&&Math.abs(hit.point.y-ACHEROUSIA_LAKE.waterY)<1e-6,`${x},${z}: host mainland must not bury the Acherusian water`);
    }
    for(const [id,key,coordinates]of [['acherousia','overview',[32,ACHEROUSIA_LAKE.waterY,151]],['acherousia','detail',[27,ACHEROUSIA_LAKE.waterY,151]],['avernus','overview',[-303,6.1,-293]],['oceanus','overview',[-415,-1.5,-115]],['oceanus','detail',[-410,-1.5,-160]]]){
      for(const [width,height]of [[1363,936],[390,844],[320,568]]){
        const camera=cameraFor(cameraData[id][key],width,height),point=new THREE.Vector3(...coordinates);
        const actual=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(scene,true)[0];
        assert.ok(actual&&actual.point.distanceTo(point)<.01,`${id}/${key} ${width}: water is physically buried or obstructed`);
        const faces=new Projector().projectScene(scene,camera,true,true).elements,projected=point.clone().project(camera);
        const painted=scene.getObjectById(faces.filter(face=>covers(face,projected)).at(-1)?.id);
        assert.ok(painted===actual.object,`${id}/${key} ${width}: the country painter layer covers physically visible water`);
      }
    }
  }finally{environment.dispose();}
});

test('Taenarum sea and its exposed host coast both survive SVG side-wall sorting',()=>{
  const environment=integratedScene(),{scene}=environment;
  assert.equal(PHASE_FOUR_LANDFORMS.find(land=>land.id==='taenarum-coastal-approach').waterline,TAENARUM_COAST_WATERLINE);
  assert.ok(TAENARUM_COAST_WATERLINE.lowerOrder<TAENARUM_COAST_WATERLINE.waterOrder&&TAENARUM_COAST_WATERLINE.waterOrder<TAENARUM_COAST_WATERLINE.upperOrder,'submerged wall, sea and exposed wall need distinct painter layers');
  const upperY=0,scale=1-.01*(.6-upperY)/(.6+30);
  const probes=[new THREE.Vector3(-292,-1.2,157),new THREE.Vector3(-292,-1.2,164),new THREE.Vector3(-298.5*scale,upperY,151*scale)];
  try{
    for(const [width,height]of [[1363,936],[390,844],[320,568]]){
      const camera=cameraFor(cameraData.taenarum.overview,width,height),faces=new Projector().projectScene(scene,camera,true,true).elements;
      for(const point of probes){
        const actual=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(scene,true)[0];
        assert.ok(actual&&actual.point.distanceTo(point)<.01,`${width}: the coast probe must match physical geometry`);
        const painted=scene.getObjectById(faces.filter(face=>covers(face,point.clone().project(camera))).at(-1)?.id);
        assert.ok(painted===actual.object,`${width}: ${point.toArray()} is painted by ${painted?.name||painted?.parent?.name}, expected ${actual.object.name||actual.object.parent?.name}`);
      }
    }
  }finally{environment.dispose();}
});

test('Avernus portrait keeps both actors and the golden bough readable inside the mobile scene area',()=>{
  const environment=integratedScene(),{scene,boundary}=environment;
  try{
    for(const time of [0,17]){
      boundary.update(time);scene.updateMatrixWorld(true);
      for(const [width,height]of [[390,844],[320,568]]){
        const camera=cameraFor(cameraData.avernus.action,width,height),faces=new Projector().projectScene(scene,camera,true,true).elements;
        for(const name of ['Sibyl-at-Avernus','Aeneas-at-Avernus']){
          const actor=scene.getObjectByName(name),box=new THREE.Box3().setFromObject(actor,true),points=corners([box.min.toArray(),box.max.toArray()]).map(point=>point.project(camera));
          const pixelHeight=(Math.max(...points.map(point=>point.y))-Math.min(...points.map(point=>point.y)))*height/2;
          assert.ok(pixelHeight>=(width===320?24:55),`${name} ${width}: the portrait must make the people readable, rather than reserve most space for an empty cave`);
          for(const point of points){const y=(1-point.y)*height/2;assert.ok(Math.abs(point.x)<.9&&y>=Math.min(190,height*.34)&&y<=height*.5,`${name}: model and held branch must stay above the guide`);}
        }
        const bough=scene.getObjectByName('Aeneas-golden-bough');
        const leaves=bough.children.filter(object=>object.isMesh&&object.geometry.type==='IcosahedronGeometry');
        assert.equal(leaves.length,5);
        let visibleLeaves=0;
        for(const leaf of leaves){
          const point=leaf.getWorldPosition(new THREE.Vector3()),actual=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(scene,true)[0];
          const painted=scene.getObjectById(faces.filter(face=>covers(face,point.clone().project(camera))).at(-1)?.id);
          if(descendant(actual?.object,bough)&&descendant(painted,bough))visibleLeaves++;
        }
        assert.ok(visibleLeaves>=2,`${width}: the golden leaves must remain physically and SVG-visible beside Aeneas`);
      }
    }
  }finally{environment.dispose();}
});

function retainedRegionView(id,key){
  const view=regionExploration(id).views.find(item=>item.id===key);
  const offset=view.portraitOffset||(id==='cocytus'?[0,1.05,1]:new THREE.Vector3(...view.camera.position).sub(new THREE.Vector3(...view.camera.target)).toArray());
  return {...view.camera,bounds:view.bounds,portraitOffset:offset};
}
function acheronCamera(width,height){
  const region=REGIONS.acheron,aspect=width/height,camera=new THREE.PerspectiveCamera(worldCameraFov(aspect),aspect,.2,4000);
  const target=new THREE.Vector3(region.x,region.y+2,region.z),tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),span=region.span*(aspect<.85?.8:1);
  const distance=Math.max(span/(2*tan*Math.max(.35,aspect)),span*.72/(2*tan))*1.06;
  camera.position.copy(target).addScaledVector(new THREE.Vector3(.64,.69,1).normalize(),distance);camera.lookAt(target);camera.updateMatrixWorld(true);return camera;
}
function riverSurface(scene){
  const positions=[],indices=[];
  for(let i=0;i<=144;i++){
    const x=RIVER.minX+i/144*(RIVER.maxX-RIVER.minX),z=riverCenterZ(x);
    positions.push(x,RIVER.waterY,z-15.3,x,RIVER.waterY,z+15.3);
    if(i<144){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const water=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:'#1d1b18',side:THREE.DoubleSide}));water.name='retained-Acheron-water';water.renderOrder=-6;scene.add(water);return water;
}
function visibleWaterSamples(scene,camera,accept,points=[]){
  const faces=new Projector().projectScene(scene,camera,true,true).elements,failures=[];let count=0;
  const pixels=points.map(point=>new THREE.Vector3(...point).project(camera)).filter(point=>Math.abs(point.x)<.95&&Math.abs(point.y)<.95&&point.z>-1&&point.z<1);
  for(let row=0;row<11;row++)for(let column=0;column<11;column++){
    pixels.push(new THREE.Vector2(-.85+column*.17,-.85+row*.17));
  }
  for(const pixel of pixels){
    const ray=new THREE.Raycaster();ray.setFromCamera(pixel,camera);
    const actual=ray.intersectObject(scene,true)[0];if(!actual||!accept(actual.object))continue;count++;
    const painted=scene.getObjectById(faces.filter(face=>covers(face,pixel)).at(-1)?.id);
    if(painted!==actual.object)failures.push({point:actual.point.toArray().map(n=>Math.round(n*100)/100),painted:painted?.name||painted?.parent?.name,order:painted?.renderOrder,color:painted?.material?.color?.getHexString(),object:painted});
  }
  return {count,failures};
}

test('expanded country and Oceanus layers preserve retained island, grove, Styx, Cocytus and Acheron water compositions',()=>{
  const environment=integratedScene({retainedTerrain:true}),{scene}=environment;
  const blessed=createBlessedEnvironments({parent:scene,webgl:false}),grove=createShadesLandscape({parent:scene,webgl:false}),waters=createShadesWaters({parent:scene,webgl:false}),river=riverSurface(scene);
  const islandSea=blessed.root.getObjectByName('blessed-islands-ocean'),failures=[],coverage=[];
  const cases=[
    ...Object.entries(BLESSED_VIEWS['isles-blessed']).map(([key,view])=>({id:'isles-blessed/'+key,view,accept:object=>descendant(object,islandSea)})),
    {id:'persephone-garden/willow-shore',view:retainedRegionView('persephone-garden','willow-shore'),accept:object=>descendant(object,grove.root)&&object.material.color.getHexString()==='293b37',points:[[-220,3.455,-17],[-218,3.455,-9],[-220,3.455,-1],[-217,3.455,7],[-221,3.455,16]]},
    {id:'styx/overview',view:retainedRegionView('styx','overview'),accept:object=>descendant(object,waters.root)&&object.material.color.getHexString()==='344541',points:[[-6,-3],[-6,3],[0,-3],[0,3],[6,-3],[6,3]].map(([x,z])=>[103+x,3.52,-173+z])},
    {id:'cocytus/channel',view:retainedRegionView('cocytus','channel'),accept:object=>descendant(object,waters.root)&&object.material.color.getHexString()==='344541'},
    {id:'unburied-shore/overview',view:retainedRegionView('unburied-shore','overview'),accept:object=>object===river},
    {id:'acheron',accept:object=>object===river,points:[-120,-100,-88,-76,-60].flatMap(x=>[-8,0,8].map(z=>[x,RIVER.waterY,riverCenterZ(x)+z]))},
  ];
  try{
    scene.updateMatrixWorld(true);
    for(const entry of cases)for(const [width,height]of [[1363,936],[390,844],[320,568]]){
      const camera=entry.view?cameraFor(entry.view,width,height):acheronCamera(width,height),result=visibleWaterSamples(scene,camera,entry.accept,entry.points),label=`${entry.id} ${width}×${height}`;
      coverage.push({label,count:result.count});
      // The retained mainland and island skirts already have their own SVG
      // painter approximations. This regression isolates newly added geometry:
      // it must not paint over physically visible retained water.
      failures.push(...result.failures.filter(({object})=>descendant(object,environment.boundary.root)||descendant(object,environment.memory.root)||(descendant(object,environment.country)&&!object.name.startsWith('retained-'))).map(({object,...failure})=>({label,...failure})));
    }
    assert.equal(failures.length,0,'visible retained water painted over by added geometry: '+JSON.stringify(failures.slice(0,12)));
    assert.ok(coverage.every(item=>item.count>0),'every requested water composition needs physical samples: '+JSON.stringify(coverage.filter(item=>!item.count)));
  }finally{river.geometry.dispose();river.material.dispose();river.removeFromParent();blessed.dispose();grove.dispose();waters.dispose();environment.dispose();}
});

test('named phase-four actors retain visible heads and bodies among the full cavern and both new landscape modules',()=>{
  const environment=integratedScene(),{scene,boundary}=environment;
  const subjects=[
    ['night-house','action',['Nyx-at-the-bronze-threshold']],['night-house','detail',['Hypnos-at-rest','Thanatos-keeping-still']],
    ['dream-gates','action',['Hermes-at-the-sun-gates']],['lethe','action',['Ameles-waiting-shade']],
    ['mnemosyne','action',['Memory-spring-guardian-west','Memory-spring-guardian-east']],['acherousia','action',['Acherousia-waiting-shade']],
    ...['taenarum','oceanus','avernus','mourning-fields'].map(id=>[id,'action',boundary.getInfo().actors.filter(actor=>actor.region===id).map(actor=>actor.id)]),
  ];
  try{
    for(const actor of boundary.getInfo().actors){assert.ok(characters.has(actor.identity));assert.ok(PHASE_FOUR_EXPLORATIONS[actor.region].characterIds.includes(actor.identity),`${actor.id}: named appearance must resolve to this tradition's source record`);}
    for(const [id,key,names]of subjects)for(const [width,height]of [[1363,936],[390,844],[320,568]]){
      const camera=cameraFor(cameraData[id][key],width,height),faces=new Projector().projectScene(scene,camera,true,true).elements;
      for(const name of names){
        const actor=scene.getObjectByName(name);assert.ok(actor);
        for(const local of [[0,1.46,0],[0,.93,.1]]){
          const point=actor.localToWorld(new THREE.Vector3(...local)),projected=point.clone().project(camera);
          const actual=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(scene,true)[0];
          const painted=scene.getObjectById(faces.filter(face=>covers(face,projected)).at(-1)?.id);
          const label=`${name} ${width}×${height} at ${local}`;
          assert.ok(descendant(actual?.object,actor),`${label}: blocked by ${actual?.object.parent?.name}`);
          assert.ok(descendant(painted,actor),`${label}: SVG painted over by ${painted?.parent?.name}`);
          assert.ok(Math.abs(projected.x)<.92&&projected.z>-1&&projected.z<1,`${label}: actor outside usable frame`);
          if(width/height<.85){const pixelY=(1-projected.y)*height/2;assert.ok(pixelY>=Math.min(190,height*.34)&&pixelY<=height*.5,`${label}: actor behind guide/header`);}
        }
      }
    }
  }finally{environment.dispose();}
});

function mythComposition(myths,episode,index){
  const shot=episode.shots[index],id=episode.id;
  const names=id==='plouton'?(index===0?['Hades-Plouton','Persephone-enthroned']:index===1?['Hades-Plouton']:['Persephone-enthroned'])
    :id==='persephone'?['Persephone-returning']:id==='orpheus'?['Orpheus','Eurydice']:id==='sisyphus'?['Sisyphus','sisyphus-boulder']:id==='tantalus'?['Tantalus']:['myth-ixion-wheel'];
  const bounds=new THREE.Box3();
  for(const name of names)bounds.union(new THREE.Box3().setFromObject(myths.root.getObjectByName(name),true));
  if(id==='persephone')bounds.set(new THREE.Vector3(86.6,3.6,-118.1),new THREE.Vector3(94.2,9,-109.1));
  else if(id==='orpheus')bounds.set(new THREE.Vector3(-145.1,3.8,-79),new THREE.Vector3(-118.8,6.8,-76.7));
  else if(id==='sisyphus')bounds.set(new THREE.Vector3(91.4,3.8,-55.1),new THREE.Vector3(109.9,13.8,-50.9));
  else if(id==='tantalus')bounds.setFromCenterAndSize(new THREE.Vector3(155,index===1?5.6:7,-52),new THREE.Vector3(...(index===1?[5.5,5,5]:[10.5,8.5,7])));
  bounds.expandByScalar(.35);
  const offset=new THREE.Vector3(...shot.camera.position).sub(new THREE.Vector3(...shot.camera.target));
  if(id==='persephone')offset.set(index===1?-.2:index===2?-.08:.1,.55,1);
  if(id==='orpheus')offset.set(.2,.55,1);
  if(id==='sisyphus')offset.set(index===1?.3:.18,.37,1);
  return {...shot.camera,bounds:[bounds.min.toArray(),bounds.max.toArray()],portraitOffset:offset.toArray()};
}

test('the expanded horizon and outer settings do not paint across retained myth actors in eighteen desktop/mobile shots',()=>{
  const environment=integratedScene(),{scene}=environment,myths=createMythScenes({parent:scene,webgl:false});
  const actorNames={plouton:['Hades-Plouton','Persephone-enthroned'],persephone:['Persephone-returning'],orpheus:['Orpheus','Eurydice'],sisyphus:['Sisyphus'],tantalus:['Tantalus'],ixion:['Ixion']};
  try{
    for(const episode of MYTH_EPISODES.filter(episode=>actorNames[episode.id]))for(const [index,shot]of episode.shots.entries()){
      myths.seek(episode.id,index);scene.updateMatrixWorld(true);
      const view=mythComposition(myths,episode,index);
      const names=episode.id==='plouton'&&index>0?[actorNames.plouton[index-1]]:actorNames[episode.id];
      for(const [width,height]of [[1363,936],[390,844],[320,568]]){
        const camera=cameraFor(view,width,height,false),faces=new Projector().projectScene(scene,camera,true,true).elements;
        for(const name of names){
          const actor=myths.root.getObjectByName(name),waist=actor.children.find(child=>child.isGroup),head=waist.children.find(child=>child.isGroup);
          for(const point of [head.localToWorld(new THREE.Vector3(0,.08,0)),waist.localToWorld(new THREE.Vector3(0,.5,.05))]){
            const projected=point.clone().project(camera),label=`${episode.id}/${shot.id} ${name} ${width}×${height}`;
            const actual=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(scene,true)[0];
            const painted=scene.getObjectById(faces.filter(face=>covers(face,projected)).at(-1)?.id);
            // A myth's own boulder, wheel or mantle may overlap its figure.
            // The regression is an unrelated new landscape/horizon covering it.
            assert.ok(descendant(actual?.object,myths.root),`${label}: new physical obstruction ${actual?.object.parent?.name}`);
            assert.ok(descendant(painted,myths.root),`${label}: unrelated SVG layer ${painted?.parent?.name}`);
            assert.ok(Math.abs(projected.x)<1&&Math.abs(projected.y)<1&&projected.z>-1&&projected.z<1,`${label}: subject left the frame`);
          }
        }
      }
    }
  }finally{myths.dispose();environment.dispose();}
});
