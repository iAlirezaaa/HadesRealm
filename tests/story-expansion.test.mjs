import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments, STORY_EXPANSION_VIEWS } from '../src/story-expansion-environments.js';
import { STORY_EXPANSION_FOOTPRINTS, STORY_EXPANSION_VIEWS as CAMERA_VIEWS } from '../src/story-expansion-cameras.js';
import { STORY_EXPANSION_EXPLORATIONS } from '../src/story-expansion-explorations.js';
import { PHASE_FIVE_REGIONS, PHASE_FIVE_BOUNDS } from '../src/phase-five-layout.js';

const transforms=root=>{const out=[];root.traverse(o=>out.push(o.name,...o.matrixWorld.elements));return out;};
const corners=b=>Array.from({length:8},(_,i)=>new THREE.Vector3(...[0,1,2].map(n=>b[i>>n&1][n])));
// Match the host's reserved mobile scene area. Sightline tests below then
// evaluate actual geometry, not merely the declared camera boxes.
function cameraFor(view,width=1363,height=936){
  const camera=new THREE.PerspectiveCamera(width<height?60:43,width/height,.2,2800);
  if(width>=height){camera.position.set(...view.position);camera.lookAt(...view.target);}
  else{
    const b=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
    const target=b.getCenter(new THREE.Vector3()),back=new THREE.Vector3(...view.portraitOffset).normalize();
    const s=new THREE.Spherical().setFromVector3(back);s.phi=THREE.MathUtils.clamp(s.phi,Math.PI*.13,Math.PI*.43);back.setFromSpherical(s);
    const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
    const top=Math.min(190,height*.34),bottom=height*.5,horizontal=Math.max(.45,(width-48)/width),vertical=(bottom-top)/height,tan=Math.tan(Math.PI/6);
    let distance=14;for(const p of corners(view.bounds)){const v=p.sub(target);distance=Math.max(distance,v.dot(back)+Math.abs(v.dot(right))/(tan*camera.aspect*horizontal),v.dot(back)+Math.abs(v.dot(up))/(tan*vertical));}
    camera.position.copy(target).addScaledVector(back,distance*1.045);camera.lookAt(target);camera.setViewOffset(width,height,0,height/2-(top+bottom)/2,width,height);
  }
  camera.updateMatrixWorld(true);return camera;
}

const subjects={
  'orpheus-ascent':['Orpheus-on-the-ascent','Eurydice-following-the-ascent'],
  'forgetfulness-seats':['Pirithous-still-bound'],
  'danaid-court':Array.from({length:5},(_,i)=>'Danaid-water-bearer-'+i),
  'tiresias-precinct':['Tiresias-with-golden-staff','Odysseus-at-the-recess'],
  'erinyes-sanctuary':['Alecto-at-the-sanctuary','Megaera-at-the-sanctuary','Tisiphone-at-the-sanctuary'],
  'warriors-meadow':['Aeneas-among-the-warriors'],
  'psyche-descent':['Psyche-carrying-the-closed-box'],
};

test('eight story settings have bounded, batched and identical native geometry in both renderers',()=>{
  const a=createStoryExpansionEnvironments({parent:new THREE.Group(),webgl:true});
  const b=createStoryExpansionEnvironments({parent:new THREE.Group(),webgl:false});
  assert.equal(STORY_EXPANSION_VIEWS,CAMERA_VIEWS);
  assert.deepEqual(a.getInfo(),b.getInfo());assert.deepEqual(a.anchors,b.anchors);assert.deepEqual(transforms(a.root),transforms(b.root));
  for(const e of[a,b]){
    const stats=e.getInfo();assert.equal(stats.regions.length,8);assert.equal(stats.landforms,8);assert.equal(stats.vultures,2);assert.equal(stats.representativeDanaids,5);
    assert.ok(stats.triangles<40000);assert.ok(stats.staticMeshes<100);assert.ok(stats.movingMeshes<400);assert.equal(stats.movingRoots,8);
    const bounds=new THREE.Box3().setFromObject(e.root);
    assert.ok(bounds.min.x>PHASE_FIVE_BOUNDS.minX&&bounds.max.x<PHASE_FIVE_BOUNDS.maxX);
    assert.ok(bounds.min.z>PHASE_FIVE_BOUNDS.minZ&&bounds.max.z<PHASE_FIVE_BOUNDS.maxZ);
    assert.ok(bounds.min.y>PHASE_FIVE_BOUNDS.minY&&bounds.max.y<PHASE_FIVE_BOUNDS.maxY);
    e.root.traverse(o=>{if(o.isMesh){assert.ok(!o.isInstancedMesh);assert.ok([...o.geometry.getAttribute('position').array].every(Number.isFinite));}});
    for(const anchor of Object.values(e.anchors)){assert.ok(anchor.position.every(Number.isFinite));assert.ok(anchor.bounds.flat().every(Number.isFinite));}
    e.dispose();
  }
});

test('every story approach lands on the exact shared floor and the models retain distinct semantic landmarks',()=>{
  const e=createStoryExpansionEnvironments({parent:new THREE.Group(),webgl:false});
  const floors=[];e.staticRoot.traverse(o=>{if(o.isMesh&&o.renderOrder===-3.4)floors.push(o);});
  for(const[id,f]of Object.entries(STORY_EXPANSION_FOOTPRINTS)){
    const p=PHASE_FIVE_REGIONS[id];
    for(const offset of[-2,0,2]){
      const point=new THREE.Vector3(p.x+f.approach[0]+offset,p.y+4,p.z+f.approach[2]);
      const hit=new THREE.Raycaster(point,new THREE.Vector3(0,-1,0)).intersectObjects(floors,false)[0];
      assert.ok(hit,`${id} approach has no supporting land`);assert.ok(Math.abs(hit.point.y-(p.y+f.top))<.001);
    }
  }
  for(const name of['Orpheus-continuous-ascent','Theseus-vacated-seat','Pirithous-bound-seat','Danaids-perforated-vessel','Tityos-recumbent','Tityos-vulture-1','Tityos-vulture-2','Tiresias-ritual-recess','Alecto-at-the-sanctuary','Megaera-at-the-sanctuary','Tisiphone-at-the-sanctuary','Warriors-uninscribed-memorials','Psyche-advising-tower','Psyche-two-barley-cakes'])assert.ok(e.anchors[name],name);
  const seatedBody=new THREE.Box3().setFromObject(e.root.getObjectByName('Pirithous-still-bound-body'));
  const seatProbe=new THREE.Vector3(PHASE_FIVE_REGIONS['forgetfulness-seats'].x+7,PHASE_FIVE_REGIONS['forgetfulness-seats'].y+2.5,PHASE_FIVE_REGIONS['forgetfulness-seats'].z-4);
  const seatHit=new THREE.Raycaster(seatProbe,new THREE.Vector3(0,-1,0)).intersectObject(e.staticRoot,true)[0];
  assert.ok(seatHit&&Math.abs(seatedBody.min.y-seatHit.point.y)<.03,'Pirithous must sit on the seat, not hover above it');
  const pit=e.anchors['Tiresias-ritual-recess'];assert.ok(pit.bounds[1][1]-pit.bounds[0][1]>.8);
  assert.ok(e.anchors['Tityos-recumbent'].bounds[1][0]-e.anchors['Tityos-recumbent'].bounds[0][0]>30);
  e.dispose();
});

test('all twenty-four story views frame their subjects and close character faces stay clear on desktop and mobile',()=>{
  const e=createStoryExpansionEnvironments({parent:new THREE.Group(),webgl:false});
  for(const[id,views]of Object.entries(STORY_EXPANSION_VIEWS)){
    assert.equal(Object.keys(views).length,3);
    for(const view of Object.values(views))for(const[width,height]of[[1363,936],[390,844],[320,568]]){
      const camera=cameraFor(view,width,height);
      for(const point of corners(view.bounds)){
        const p=point.project(camera);assert.ok(p.z>-1&&p.z<1,`${id}: subject outside depth range`);
        // Authored desktop overview is intentionally close; mobile must fit
        // the entire declared subject in its actual unobstructed scene area.
        if(width<height)assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,`${id}: mobile subject outside viewport`);
      }
    }
    for(const name of subjects[id]||[])for(const[width,height]of[[1363,936],[390,844],[320,568]]){
      const camera=cameraFor(views.action,width,height),head=e.root.getObjectByName(name+'-head');
      const point=head.getWorldPosition(new THREE.Vector3()),distance=camera.position.distanceTo(point);
      const hit=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(e.staticRoot,true).find(h=>h.distance<distance-.12);
      assert.ok(!hit,`${id}/${name}: a static surface hides the face at ${width}px`);
      const projected=point.clone().project(camera);assert.ok(Math.abs(projected.x)<.98&&Math.abs(projected.y)<.98,`${id}: face outside viewport`);
    }
  }
  const p=PHASE_FIVE_REGIONS['tityos-rock'],point=new THREE.Vector3(p.x-12,p.y+5.7,p.z-1);
  for(const size of[[1363,936],[390,844]]){const c=cameraFor(STORY_EXPANSION_VIEWS['tityos-rock'].action,...size);const q=point.clone().project(c);assert.ok(Math.abs(q.x)<.98&&Math.abs(q.y)<.98);}
  e.dispose();
});

test('story motion uses only the supplied clock, pauses without drift and teardown releases owned resources once',()=>{
  const parent=new THREE.Group(),retained=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());parent.add(retained);
  const e=createStoryExpansionEnvironments({parent}),before=transforms(e.root);
  e.update(17,.016,true);const moved=transforms(e.root);assert.notDeepEqual(before,moved);
  e.update(1000,100,false);assert.deepEqual(transforms(e.root),moved);assert.equal(e.getInfo().clock,17);
  e.update(Number.NaN);assert.deepEqual(transforms(e.root),moved);e.update(17);assert.deepEqual(transforms(e.root),moved);
  e.update(0);assert.deepEqual(transforms(e.root),before);
  let disposed=0,external=0;const resources=new Set();e.root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);});resources.forEach(r=>r.addEventListener('dispose',()=>disposed++));retained.geometry.addEventListener('dispose',()=>external++);
  e.dispose();assert.equal(disposed,resources.size);e.dispose();e.update(88);assert.equal(disposed,resources.size);assert.equal(external,0);assert.deepEqual(parent.children,[retained]);assert.equal(e.getInfo().disposed,true);
  retained.geometry.dispose();retained.material.dispose();assert.throws(()=>createStoryExpansionEnvironments({parent:{}}),TypeError);
});

test('every new story view carries its own tradition and passage-source links',()=>{
  assert.deepEqual(Object.keys(STORY_EXPANSION_EXPLORATIONS),Object.keys(STORY_EXPANSION_VIEWS));
  for(const[id,setting]of Object.entries(STORY_EXPANSION_EXPLORATIONS)){
    assert.equal(setting.chapter,'remaining');assert.ok(setting.tradition.fa&&setting.tradition.en);assert.ok(setting.sourceIds.length>0&&setting.characterIds.length>0);
    assert.equal(setting.views.length,3);for(const v of setting.views){assert.ok(v.title.fa&&v.title.en&&v.caption.fa&&v.caption.en);assert.deepEqual(v.camera.target,STORY_EXPANSION_VIEWS[id][v.id].target);}
  }
  assert.deepEqual(STORY_EXPANSION_EXPLORATIONS['tityos-rock'].characterIds,['tityus']);
  assert.ok(STORY_EXPANSION_EXPLORATIONS['erinyes-sanctuary'].sourceIds.includes('ovid-met4'));
  assert.ok(STORY_EXPANSION_EXPLORATIONS['warriors-meadow'].sourceIds.includes('geo-aeneid-warriors'));
});
