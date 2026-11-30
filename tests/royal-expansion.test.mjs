import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createRoyalExpansionEnvironments } from '../src/royal-expansion-environments.js';
import { ROYAL_EXPANSION_VIEWS, ROYAL_EXPANSION_FOOTPRINTS } from '../src/royal-expansion-cameras.js';
import { ROYAL_EXPANSION_EXPLORATIONS } from '../src/royal-expansion-explorations.js';
import { PHASE_FIVE_REGIONS, PHASE_FIVE_BOUNDS } from '../src/phase-five-layout.js';

const transforms=root=>{const out=[];root.traverse(o=>out.push(o.name,...o.matrixWorld.elements));return out;};
const corners=b=>Array.from({length:8},(_,i)=>new THREE.Vector3(...[0,1,2].map(n=>b[(i>>n)&1][n])));
const world=(id,p)=>{const r=PHASE_FIVE_REGIONS[id];return new THREE.Vector3(r.x+p[0],r.y+p[1],r.z+p[2]);};
function cameraFor(view,width=1363,height=936){
  const camera=new THREE.PerspectiveCamera(width<height?60:43,width/height,.2,2800);
  if(width>=height){camera.position.set(...view.position);camera.lookAt(...view.target);}
  else{
    const b=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
    const target=b.getCenter(new THREE.Vector3()),back=new THREE.Vector3(...view.portraitOffset).normalize();
    const sphere=new THREE.Spherical().setFromVector3(back);sphere.phi=THREE.MathUtils.clamp(sphere.phi,Math.PI*.13,Math.PI*.43);back.setFromSpherical(sphere);
    const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
    const top=Math.min(190,height*.34),bottom=height*.5,horizontal=Math.max(.45,(width-48)/width),vertical=(bottom-top)/height,tan=Math.tan(Math.PI/6);
    let distance=14;
    for(const p of corners(view.bounds)){const v=p.sub(target);distance=Math.max(distance,v.dot(back)+Math.abs(v.dot(right))/(tan*camera.aspect*horizontal),v.dot(back)+Math.abs(v.dot(up))/(tan*vertical));}
    camera.position.copy(target).addScaledVector(back,distance*1.045);camera.lookAt(target);
    camera.setViewOffset(width,height,0,height/2-(top+bottom)/2,width,height);
  }
  camera.updateMatrixWorld(true);return camera;
}
const descendant=(object,ancestor)=>{for(let p=object;p;p=p.parent)if(p===ancestor)return true;return false;};
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function covers(face,p){
  if(!face.v1)return false;const v=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen];
  const s=v.map((a,i)=>cross(a,v[(i+1)%3],p));return s.every(x=>x>=-1e-8)||s.every(x=>x<=1e-8);
}

test('seven royal expansion environments have matching native WebGL/SVG placement and bounded geometry',()=>{
  const a=createRoyalExpansionEnvironments({parent:new THREE.Group()}),b=createRoyalExpansionEnvironments({parent:new THREE.Group(),webgl:false});
  assert.deepEqual(a.getInfo(),b.getInfo());assert.deepEqual(a.anchors,b.anchors);assert.deepEqual(transforms(a.root),transforms(b.root));
  for(const env of[a,b]){
    const info=env.getInfo();assert.deepEqual(info.regions,Object.keys(ROYAL_EXPANSION_FOOTPRINTS));
    assert.equal(info.landforms,7);assert.equal(info.namedCharacters,2);assert.equal(info.cattle,9);assert.equal(info.boats,1);
    // Closed-box face culling uses separate cached material batches from the
    // deliberately two-sided open surfaces; triangle and motion budgets hold.
    assert.ok(info.triangles<40000&&info.movingTriangles<4000&&info.staticMeshes<150&&info.movingRoots<=10);
    const bounds=new THREE.Box3().setFromObject(env.root);
    assert.ok(bounds.min.x>PHASE_FIVE_BOUNDS.minX&&bounds.max.x<PHASE_FIVE_BOUNDS.maxX);
    assert.ok(bounds.min.z>PHASE_FIVE_BOUNDS.minZ&&bounds.max.z<PHASE_FIVE_BOUNDS.maxZ);
    assert.ok(bounds.max.y<PHASE_FIVE_BOUNDS.maxY);
    env.root.traverse(o=>{if(o.isMesh){assert.ok(!o.isInstancedMesh);assert.ok([...o.geometry.getAttribute('position').array].every(Number.isFinite));}});
    for(const anchor of Object.values(env.anchors)){assert.ok(info.regions.includes(anchor.regionId));assert.ok(anchor.position.every(Number.isFinite));assert.ok(anchor.bounds.flat().every(Number.isFinite));}
    env.dispose();
  }
});

test('all dry approaches have supporting ground and harbour water remains open between the piers',()=>{
  const env=createRoyalExpansionEnvironments({parent:new THREE.Group(),webgl:false}),floors=[];
  env.staticRoot.traverse(o=>{if(o.isMesh&&o.renderOrder===-3.4)floors.push(o);});
  for(const[id,f]of Object.entries(ROYAL_EXPANSION_FOOTPRINTS))for(const offset of[-2.3,0,2.3]){
    const p=world(id,[f.approach[0]+offset,1,f.approach[2]]);
    const hit=new THREE.Raycaster(p,new THREE.Vector3(0,-1,0),0,1.1).intersectObjects(floors)[0];
    assert.ok(hit,`${id}: approach edge needs supporting ground`);assert.ok(Math.abs(hit.point.y-PHASE_FIVE_REGIONS[id].y-f.top)<.001);
  }
  for(const x of[-23,-10,-3,13,22])for(const z of[-20,-27,-32]){
    const hits=new THREE.Raycaster(world('charon-dock',[x,2,z]),new THREE.Vector3(0,-1,0),0,6).intersectObjects(floors);
    assert.equal(hits.length,0,'the harbour must not add dry land over Acheron');
  }
  assert.equal(ROYAL_EXPANSION_FOOTPRINTS['charon-dock'].base,.6);
  assert.equal(ROYAL_EXPANSION_FOOTPRINTS.waystation.base,.6);
  const boat=env.root.getObjectByName('Harbour-empty-moored-boat');
  for(const time of[0,3,9,18]){
    env.update(time);const keel=boat.localToWorld(new THREE.Vector3(0,0,0)),rim=boat.localToWorld(new THREE.Vector3(0,.9,0));
    assert.ok(keel.y<-1.2&&rim.y>-1.2,'the moored hull must intersect Acheron’s actual waterline');
  }
  env.dispose();
});

test('halls keep two equal seats and the authored harbour keeps the existing ferry identity separate',()=>{
  const env=createRoyalExpansionEnvironments({parent:new THREE.Group(),webgl:false});
  const left=env.root.getObjectByName('Hades-empty-inner-seat'),right=env.root.getObjectByName('Persephone-empty-inner-seat');
  assert.equal(left.position.y,right.position.y);assert.equal(left.position.x,-right.position.x);
  assert.deepEqual(left.scale.toArray(),right.scale.toArray());
  assert.ok(env.anchors['Treasury-grain-and-mineral-store']);assert.ok(env.anchors['Treasury-rock-cut-mine']);
  assert.equal(env.anchors['Ascalaphus-as-owl'].kind,'named-character');assert.equal(env.anchors['Menoetes-herdsman'].height,1.9);
  assert.ok(env.anchors['Harbour-empty-moored-boat']);assert.ok(!Object.keys(env.anchors).some(name=>/Charon.*(actor|ferry)|Menoetius/i.test(name)));
  assert.notDeepEqual(env.anchors['Gate-of-horn'].bounds,env.anchors['Gate-of-ivory'].bounds);env.dispose();
});

test('tools, rope hoist, boat, owl, cattle and passing dreams obey only caller time and pause',()=>{
  const env=createRoyalExpansionEnvironments({parent:new THREE.Group(),webgl:false});env.update(2);
  const before=env.motionRoots.map(transforms);env.update(17);
  env.motionRoots.forEach((r,i)=>assert.notDeepEqual(transforms(r),before[i],r.name));
  const held=env.motionRoots.map(transforms);env.update(17);env.update(500,0,false);env.update(NaN);
  assert.deepEqual(env.motionRoots.map(transforms),held);
  for(const time of[-9,0,100000]){env.update(time);env.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));}
  env.dispose();
});

test('all twenty-one named views fit desktop and the reserved portrait scene area',()=>{
  for(const[id,views]of Object.entries(ROYAL_EXPANSION_VIEWS)){
    assert.deepEqual(Object.keys(views),['overview','action','detail']);
    const exploration=ROYAL_EXPANSION_EXPLORATIONS[id];assert.equal(exploration.chapter,'remaining');
    assert.deepEqual(exploration.views.map(v=>v.id),Object.keys(views));assert.ok(exploration.tradition.fa&&exploration.tradition.en);
    for(const[key,v]of Object.entries(views))for(const[w,h]of[[1363,936],[1440,810],[390,844],[320,568]]){
      const camera=cameraFor(v,w,h);
      for(const point of corners(v.bounds)){
        const p=point.project(camera),y=(1-p.y)*h/2;
        assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z>-1&&p.z<1,`${id}/${key} ${w}: subject crop`);
        if(w<h)assert.ok(y>=Math.min(190,h*.34)&&y<=h*.5,`${id}/${key} ${w}: behind mobile chrome`);
      }
    }
  }
});

test('near-view workers, owl, keeper and traveller stay visible in physical and SVG projection',()=>{
  const scene=new THREE.Scene(),env=createRoyalExpansionEnvironments({parent:scene,webgl:false});
  const subjects=[
    ['hades-treasury','Treasury-ore-worker',[0,1.46,.1]],
    ['charon-dock','Harbour-rope-worker',[0,1.46,.1]],
    ['ascalaphus-orchard','Ascalaphus-as-owl',[0,1.22,.18]],
    ['menoetes-pasture','Menoetes-herdsman',[0,1.46,.1]],
    ['waystation','Waystation-water-traveller',[0,1.46,.1]],
  ];
  for(const[id,name,local]of subjects)for(const[w,h]of[[1363,936],[390,844],[320,568]]){
    const camera=cameraFor(ROYAL_EXPANSION_VIEWS[id].action,w,h),actor=env.root.getObjectByName(name),point=actor.localToWorld(new THREE.Vector3(...local));
    const physical=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(scene,true)[0];
    assert.ok(descendant(physical?.object,actor),`${name} ${w}: actor physically hidden`);
    const faces=new Projector().projectScene(scene,camera,true,true).elements,screen=point.project(camera),face=faces.filter(f=>covers(f,screen)).at(-1);
    assert.ok(descendant(scene.getObjectById(face?.id),actor),`${name} ${w}: actor painted over`);
  }
  env.dispose();
});

test('waystation crossing courses have distinct physical upper planes',()=>{
  for(const webgl of[true,false]){
    const env=createRoyalExpansionEnvironments({parent:new THREE.Group(),webgl}),paving=[];
    env.staticRoot.getObjectByName('royal-region-waystation').traverse(o=>{if(o.isMesh&&o.renderOrder===-3.1)paving.push(o);});
    try{
      // Both courses occupy these points. A real two-centimetre difference
      // prevents competing coplanar faces without a renderer-only overlay.
      for(const x of[-1.25,1.25])for(const z of[8,8.6,9.2]){
        const hits=new THREE.Raycaster(world('waystation',[x,.5,z]),new THREE.Vector3(0,-1,0),0,1).intersectObjects(paving);
        const tops=hits.filter(hit=>hit.face.normal.y>.99).map(hit=>hit.point.y-PHASE_FIVE_REGIONS.waystation.y);
        const planes=[...new Set(tops.map(y=>Math.round(y*1e5)/1e5))].sort((a,b)=>b-a);
        assert.equal(planes.length,2,`waystation ${webgl?'WebGL':'SVG'} at ${x}/${z}: crossing courses need separate top planes`);
        assert.ok(Math.abs(planes[0]-.23)<.0001&&Math.abs(planes[1]-.21)<.0001);
        assert.ok(planes[0]-planes[1]>.015&&planes[0]-planes[1]<.025);
      }
    }finally{env.dispose();}
  }
});

test('SVG water and paving show their actual upper surfaces without closed-box undersides',()=>{
  const scene=new THREE.Scene(),env=createRoyalExpansionEnvironments({parent:scene,webgl:false});
  // The host renders its static pass separately. Remove moving actors from
  // these surface probes, so a traveller legitimately in front is not a failure.
  env.motionRoots.forEach(root=>{root.visible=false;});
  const probes=[
    ['waystation','action',[9,.895,10],1,1,'667c72'],
    ['waystation','overview',[-18.75,.23,9],.6,1,'8e8370'],
    ['charon-dock','overview',[0,.21,19],1.5,.6,'8e8370'],
    ['palace-halls','overview',[8,.29,1],.35,.35,'8e8370'],
  ];
  try{
    for(const[id,key,center,dx,dz,color]of probes)for(const[w,h]of[[1280,800],[390,844],[320,568]]){
      const camera=cameraFor(ROYAL_EXPANSION_VIEWS[id][key],w,h),faces=new Projector().projectScene(scene,camera,true,true).elements;
      for(const ox of[-dx,0,dx])for(const oz of[-dz,0,dz]){
        const point=world(id,[center[0]+ox,center[1],center[2]+oz]);
        const physical=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(env.staticRoot,true)[0];
        assert.ok(physical&&physical.point.distanceTo(point)<.002,`${id}/${key} ${w} at ${ox}/${oz}: intended top must be physically visible (distance ${physical?.point.distanceTo(point)}, material ${physical?.object.material.color.getHexString()})`);
        assert.equal(physical.object.material.color.getHexString(),color);
        const screen=point.project(camera),painted=faces.filter(face=>covers(face,screen)).at(-1);
        assert.equal(painted?.id,physical.object.id,`${id}/${key} ${w}: unrelated face paints over the surface`);
        assert.ok(painted.normalModel.y>.99,`${id}/${key} ${w}: downward-facing box underside paints over its top`);
      }
    }
  }finally{env.dispose();}
});

test('teardown releases every owned live resource once without touching the caller',()=>{
  const parent=new THREE.Group(),retained=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());parent.add(retained);
  const env=createRoyalExpansionEnvironments({parent}),owned=new Set();let external=0,count=0;
  retained.geometry.addEventListener('dispose',()=>external++);
  env.root.traverse(o=>{if(o.geometry)owned.add(o.geometry);if(o.material)owned.add(o.material);});owned.forEach(r=>r.addEventListener('dispose',()=>count++));
  env.dispose();const first=count;env.dispose();env.update(99);
  assert.equal(first,owned.size);assert.equal(count,first);assert.equal(external,0);assert.deepEqual(parent.children,[retained]);assert.equal(env.getInfo().disposed,true);
  retained.geometry.dispose();retained.material.dispose();assert.throws(()=>createRoyalExpansionEnvironments({parent:{}}),TypeError);
});
