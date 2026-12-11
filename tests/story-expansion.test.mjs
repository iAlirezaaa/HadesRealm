import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';
import { createBlessedEnvironments } from '../src/blessed-environments.js';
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

const world=(id,[x,y,z])=>{const p=PHASE_FIVE_REGIONS[id];return new THREE.Vector3(p.x+x,p.y+y,p.z+z);};
const descendant=(object,ancestor)=>{for(let o=object;o;o=o.parent)if(o===ancestor)return true;return false;};
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function covers(face,point){
  if(!face.v1)return false;
  const vertices=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen];
  const signs=vertices.map((a,i)=>cross(a,vertices[(i+1)%3],point));
  return signs.every(n=>n>=-1e-8)||signs.every(n=>n<=1e-8);
}
function surfaceSample(camera,point,faces,physicalRoot){
  const ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize());
  const actual=ray.intersectObject(physicalRoot,true)[0],projected=point.clone().project(camera);
  const painted=faces.filter(face=>covers(face,projected)).at(-1);
  const paintedPoint=painted&&ray.ray.intersectTriangle(painted.v1.positionWorld,painted.v2.positionWorld,painted.v3.positionWorld,false,new THREE.Vector3());
  return {actual,projected,painted,paintedPoint};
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
  for(const side of[-1,1]){
    const foot=e.root.getObjectByName('Pirithous-still-bound-foot-'+side),bounds=new THREE.Box3().setFromObject(foot);
    const probe=bounds.getCenter(new THREE.Vector3());probe.y=bounds.min.y+.05;
    const support=new THREE.Raycaster(probe,new THREE.Vector3(0,-1,0)).intersectObject(e.staticRoot,true)[0];
    assert.ok(support&&support.normal.y>.99&&Math.abs(bounds.min.y-support.point.y)<.005,'both seated feet must rest on the visible chair plinth');
  }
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

test('Seats chairs, bindings and full figures remain visible in the two SVG passes',()=>{
  const scene=new THREE.Scene(),e=createStoryExpansionEnvironments({parent:scene,webgl:false});
  for(const key of['action','detail'])for(const[width,height]of[[1363,936],[390,844],[320,568]]){
    const camera=cameraFor(STORY_EXPANSION_VIEWS['forgetfulness-seats'][key],width,height);
    // Match the host: static furniture first, then the native moving models.
    // Raycaster ignores visibility, so each physical root is explicit below.
    e.motionRoots.forEach(root=>{root.visible=false;});
    const staticFaces=new Projector().projectScene(scene,camera,true,true).elements;
    e.motionRoots.forEach(root=>{root.visible=true;});e.staticRoot.visible=false;
    const movingFaces=new Projector().projectScene(scene,camera,true,true).elements;
    e.staticRoot.visible=true;
    const x=key==='action'?7:-7,probes=[];
    for(const dx of[-1.1,.8])for(const y of[1.05,2.1,3.4,4.4])probes.push(['chair back',[x+dx,y,-4.775]]);
    for(const dx of[-1.45,1.45])for(const y of[1.2,2.4])probes.push(['chair arm',[x+dx,y,-2.65]]);
    for(const dx of[-.8,.8])probes.push(['seat front',[x+dx,1.45,-2.65]]);
    // The occupied plinth now extends .36 units forward to support both soles.
    // Sample its actual front face, not the former face buried inside the stone.
    const plinthFront=key==='action'?-1.94:-2.3;
    for(const dx of[-1,1])probes.push(['chair plinth',[x+dx,.625,plinthFront]]);
    for(const floorX of[-8,-2,4,10])for(const z of[-10,-2,6])probes.push(['court',[floorX,.4,z]]);
    const checked={chair:0,court:0,plinth:0};
    for(const[name,local]of probes){
      const point=world('forgetfulness-seats',local),s=surfaceSample(camera,point,staticFaces,e.staticRoot);
      if(Math.abs(s.projected.x)>.98||Math.abs(s.projected.y)>.98||!s.actual||s.actual.point.distanceTo(point)>.4)continue;
      checked[name==='court'?'court':'chair']++;
      if(name==='chair plinth')checked.plinth++;
      assert.ok(s.paintedPoint&&s.actual.point.distanceTo(s.paintedPoint)<.03,`${key}/${width}px: SVG paints across the ${name}`);
      assert.ok(s.painted.normalModel.dot(s.actual.normal)>.99,`${key}/${width}px: a hidden reverse face paints across the ${name}`);
    }
    assert.equal(checked.plinth,2,`${key}/${width}px: both plinth front probes must be visible`);
    assert.ok(checked.chair>=12&&checked.court>=4,`${key}/${width}px: furniture or its supporting court left the view`);

    if(key==='action')for(let j=0;j<3;j++){
      const binding=e.root.getObjectByName('Pirithous-serpent-binding-'+j);
      const s=surfaceSample(camera,world('forgetfulness-seats',[7,2+j*.4,-2.35]),movingFaces,e.root);
      assert.equal(s.actual?.object,binding,`binding ${j} must physically cross in front of Pirithous`);
      assert.equal(scene.getObjectById(s.painted?.id),binding,`binding ${j} is overpainted by the SVG actor at ${width}px`);
    }

    const names=key==='action'?['Pirithous-still-bound']:['Theseus-rising-from-the-seat','Heracles-helping-Theseus'];
    for(const name of names){
      const actor=e.root.getObjectByName(name),seated=name==='Pirithous-still-bound';
      const bodyPoints=seated?[[0,1.52,0],[0,1.1,.1],[0,.95,.1],[-.18,.37,.9],[.18,.37,.9],[-.18,.054,.94],[.18,.054,.94]]:
        [[0,1.46,0],[0,1.1,.1],[0,.3,.1],[.14,.06,.08]];
      for(const local of bodyPoints){
        const point=actor.localToWorld(new THREE.Vector3(...local)),s=surfaceSample(camera,point,movingFaces,e.root);
        assert.ok(descendant(s.actual?.object,actor),`${name}/${width}px: the chair or court cuts into the body`);
        assert.ok(descendant(scene.getObjectById(s.painted?.id),actor),`${name}/${width}px: SVG hides part of the figure`);
        assert.ok(Math.abs(s.projected.x)<.98&&Math.abs(s.projected.y)<.98,`${name}/${width}px: the full figure is cropped`);
        if(width<height){const y=(1-s.projected.y)*height/2;assert.ok(y>=Math.min(190,height*.34)&&y<=height*.5,`${name}: the full figure overlaps the mobile guide`);}
      }
    }
  }
  e.dispose();
});


test('Seats overview clears the retained palace pylons in landscape and both portrait sizes',()=>{
  const parent=new THREE.Group(),architecture=createSovereignArchitecture({parent,webgl:true});
  const stories=createStoryExpansionEnvironments({parent,webgl:true}),blessed=createBlessedEnvironments({parent,webgl:true});
  parent.updateMatrixWorld(true);
  const p=PHASE_FIVE_REGIONS['forgetfulness-seats'];
  const points=[[-20,.6,-14],[20,.6,-14],[-20,.6,16],[20,.6,16],[0,.2,25],[-22,13,-18],[0,17,-18],[22,13,-18]].map(([x,y,z])=>new THREE.Vector3(p.x+x,p.y+y,p.z+z));
  for(const name of['Pirithous-still-bound','Theseus-rising-from-the-seat','Heracles-helping-Theseus'])points.push(stories.root.getObjectByName(name+'-head').getWorldPosition(new THREE.Vector3()));
  for(const size of[[1363,936],[390,844],[320,568]]){
    const camera=cameraFor(STORY_EXPANSION_VIEWS['forgetfulness-seats'].overview,...size);
    for(const point of points){
      const distance=camera.position.distanceTo(point),hit=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObjects([architecture.root,blessed.root],true).find(h=>h.distance<distance-.12);
      assert.ok(!hit,`retained ${hit?.object.parent.name} hides Seats overview at ${size[0]}px`);
    }
  }
  stories.dispose();blessed.dispose();
  const geometries=new Set(),materials=new Set();architecture.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  architecture.root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
});

test('Tiresias entrance treads, risers and court paint the physically exposed surface in SVG',()=>{
  const scene=new THREE.Scene(),e=createStoryExpansionEnvironments({parent:scene,webgl:false});
  e.motionRoots.forEach(root=>{root.visible=false;});
  const probes=[];
  for(const x of[-4,-3,-2,-1,0,1,2,3,4]){
    for(const z of[7.06,7.14])probes.push(['upper tread',[x,.65,z]]);
    for(const z of[7.5,8,8.5,8.8])probes.push(['lower tread',[x,.35,z]]);
    for(const z of[5.4,6,6.6])probes.push(['court',[x,.95,z]]);
    for(const y of[.43,.57])probes.push(['upper riser',[x,y,7.2]]);
    for(const y of[.13,.27])probes.push(['lower riser',[x,y,9]]);
    for(const y of[.72,.87])probes.push(['court riser',[x,y,7]]);
  }
  const failures=[],coverage=[];
  try{
    for(const key of['overview','action','detail'])for(const[width,height]of[[1280,800],[390,844],[320,568]]){
      const camera=cameraFor(STORY_EXPANSION_VIEWS['tiresias-precinct'][key],width,height);
      const faces=new Projector().projectScene(scene,camera,true,true).elements;
      const checked={tread:0,riser:0,court:0};
      for(const[name,local]of probes){
        const point=world('tiresias-precinct',local),s=surfaceSample(camera,point,faces,e.staticRoot);
        assert.ok(Math.abs(s.projected.x)<.98&&Math.abs(s.projected.y)<.98,`${key}/${width}px: ${name} left the frame`);
        // These are the exposed surfaces of the original closed solids. A
        // painter fix must not erase or move a real tread/riser to pass.
        assert.ok(s.actual&&s.actual.point.distanceTo(point)<.001,`${key}/${width}px: the physical ${name} changed at ${local}`);
        checked[name.includes('tread')?'tread':name==='court'?'court':'riser']++;
        const normal=s.actual.face.normal.clone().transformDirection(s.actual.object.matrixWorld);
        if(!s.paintedPoint||s.actual.point.distanceTo(s.paintedPoint)>.01||s.painted.normalModel.dot(normal)<.999||s.painted.material.color.getHexString()!==s.actual.object.material.color.getHexString()){
          failures.push({view:key,width,surface:name,point:local,actual:s.actual.object.material.color.getHexString(),painted:s.painted?.material.color.getHexString()});
        }
      }
      coverage.push({view:key,width,...checked});
      assert.deepEqual(checked,{tread:54,riser:54,court:27},`${key}/${width}px must retain the complete exposed entrance grid`);
    }
    assert.equal(failures.length,0,`${failures.length} mispainted Tiresias entrance samples; coverage ${JSON.stringify(coverage)}; examples ${JSON.stringify(failures.slice(0,8))}`);
  }finally{e.dispose();}
});


test('Erinyes stacked terrace tops paint in elevation order without moving the court',()=>{
  const scene=new THREE.Scene(),e=createStoryExpansionEnvironments({parent:scene,webgl:false});
  const id='erinyes-sanctuary',origin=PHASE_FIVE_REGIONS[id];
  e.motionRoots.forEach(root=>{root.visible=false;});
  const levels=[.6,1.15,1.7],failures=[];
  try{
    for(const key of['overview','action','detail'])for(const[width,height]of[[1280,800],[390,844],[320,568]]){
      const camera=cameraFor(STORY_EXPANSION_VIEWS[id][key],width,height);
      const faces=new Projector().projectScene(scene,camera,true,true).elements;
      // Isolate the horizontal top triangles of the three original slabs;
      // other objects can legitimately occlude the court in an oblique view.
      const levelOf=face=>{
        if(!face.v1||face.normalModel.y<.999)return -1;
        const vertices=[face.v1.positionWorld,face.v2.positionWorld,face.v3.positionWorld];
        return levels.findIndex((y,i)=>vertices.every(v=>
          Math.abs(v.y-origin.y-y)<.001&&
          Math.abs(v.x-origin.x)<=(50-i*7)/2+.001&&
          Math.abs(v.z-origin.z+4)<=(32-i*5)/2+.001));
      };
      const tops=faces.filter(face=>levelOf(face)>=0);
      assert.ok(tops.some(face=>levelOf(face)===2),key+' upper terrace must remain in the projected scene');
      let checked=0;
      for(const x of[-15,-12,-8,-4,0,4,8,12,15])for(const z of[-12,-9,-6,-3,0,3,5]){
        const point=world(id,[x,1.7,z]),s=surfaceSample(camera,point,tops,e.staticRoot);
        if(Math.abs(s.projected.x)>.98||Math.abs(s.projected.y)>.98)continue;
        // Skip physically occluded probes, not painter failures.
        if(!s.actual||s.actual.point.distanceTo(point)>.002)continue;
        checked++;
        if(!s.paintedPoint||s.actual.point.distanceTo(s.paintedPoint)>.01||levelOf(s.painted)!==2)
          failures.push({key,width,x,z,painted:s.painted?levelOf(s.painted):null});
      }
      assert.ok(checked>=12,key+'/'+width+' must retain exposed upper-court coverage: '+checked);
    }
    assert.equal(failures.length,0,'Lower terrace overpaints the court: '+JSON.stringify(failures.slice(0,12)));
  }finally{e.dispose();}
});
