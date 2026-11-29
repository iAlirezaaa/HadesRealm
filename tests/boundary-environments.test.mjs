import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBoundaryEnvironments, BOUNDARY_VIEWS as exportedViews } from '../src/boundary-environments.js';
import { BOUNDARY_VIEWS } from '../src/boundary-cameras.js';
import { PHASE_FOUR_REGIONS, PHASE_FOUR_BOUNDS } from '../src/phase-four-layout.js';

const ids=['taenarum','oceanus','avernus','mourning-fields'];
const expectedActors={
  'Heracles-at-Taenarum':{identity:'heracles',region:'taenarum'},
  'Odysseus-at-Oceanus':{identity:'odysseus',region:'oceanus'},
  'Sibyl-at-Avernus':{identity:'cumaean-sibyl',region:'avernus'},
  'Aeneas-at-Avernus':{identity:'aeneas',region:'avernus'},
  'Dido-turning-away':{identity:'dido',region:'mourning-fields'},
  'Aeneas-in-Mourning':{identity:'aeneas',region:'mourning-fields'},
};
const pointInPolygon=([x,z],outline)=>{
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [xi,zi]=outline[i],[xj,zj]=outline[j];
    if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))inside=!inside;
  }
  return inside;
};
const snapshot=root=>{const records=[];root.traverse(o=>{if(o.isMesh||o.name)records.push([o.name,...o.position,...o.quaternion,...o.scale,o.visible]);});return JSON.stringify(records);};

for(const webgl of [false,true])test(`four distinct boundary environments build native geometry in ${webgl?'WebGL':'SVG'} mode`,()=>{
  const parent=new THREE.Group(),module=createBoundaryEnvironments({parent,webgl}),info=module.getInfo();
  assert.deepEqual(info.regions,ids);assert.equal(parent.children[0],module.root);assert.ok(module.staticRoot.children.length===4);
  assert.equal(info.namedActorAppearances,6);assert.equal(info.actors.length,6);assert.equal(new Set(info.actors.map(a=>a.identity)).size,5);
  assert.equal(info.crewFigures,3);assert.equal(info.distantShades,9);assert.equal(info.columns,4);
  assert.equal(info.waterSurfaces,3,'one coastal sea, the open cosmic expanse and the closed Roman lake remain distinct surfaces');
  assert.ok(info.triangles<18000);assert.ok(info.movingTriangles<3500);assert.ok(info.staticMeshes<60);assert.equal(info.movingRoots,9);
  assert.equal(module.motionRoots.length,9);assert.ok(info.actors.every(a=>a.height>=1.7&&a.height<2.5));
  for(const [id,expected]of Object.entries(expectedActors)){
    const actor=info.actors.find(a=>a.id===id);assert.equal(actor.identity,expected.identity);assert.equal(actor.region,expected.region);
    assert.ok(module.root.getObjectByName(id)?.isGroup,`${id} has a native model`);
    const position=new THREE.Vector3();module.root.getObjectByName(id).getWorldPosition(position);assert.deepEqual(position.toArray(),actor.position);
  }
  for(const actor of info.actors.filter(a=>['avernus','mourning-fields'].includes(a.region)))assert.equal(actor.tradition,'Roman literary');
  module.root.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.isBufferGeometry);assert.ok(o.material.isMaterial);assert.equal(o.castShadow,webgl);}});
  module.dispose();
});

test('the ocean has a broad open western expanse while each story actor has supported ground',()=>{
  const module=createBoundaryEnvironments({parent:new THREE.Group(),webgl:false}),info=module.getInfo();
  const ocean=module.staticRoot.getObjectByName('oceanus-cosmic-water-edge'),box=new THREE.Box3();
  const surfaces=[];
  ocean.updateWorldMatrix(true,true);ocean.traverse(o=>{if(o.isMesh&&o.material.color.getHexString()==='253531'){surfaces.push(o);box.union(new THREE.Box3().setFromObject(o));}});
  assert.ok(surfaces.length<=8,'a bounded set of fading tile batches avoids one large opaque rectangle');
  assert.equal(new Set(surfaces.map(surface=>surface.material.color.getHexString())).size,1,'one water colour avoids dark diagonal overlap between differently coloured layers');
  assert.ok(surfaces.some(surface=>surface.material.opacity===1)&&surfaces.some(surface=>surface.material.opacity<=.125),'near water is opaque and the far edge fades into the backdrop');
  assert.ok(box.max.x-box.min.x>500);assert.ok(box.max.z-box.min.z>800);
  assert.ok(box.min.x<PHASE_FOUR_BOUNDS.minX-400&&box.max.x<PHASE_FOUR_REGIONS.oceanus.x+45,'distant water extends beyond the navigable western boundary while retaining the eastern shore');
  assert.ok(surfaces.reduce((count,surface)=>count+surface.geometry.getAttribute('position').count/3,0)<2200,'the far expanse has a bounded tessellation cost');
  const seenTriangles=new Set();
  for(const surface of surfaces){
    const vertices=surface.geometry.getAttribute('position');
    for(let i=0;i<vertices.count;i+=3){
      const triangle=[0,1,2].map(offset=>new THREE.Vector3().fromBufferAttribute(vertices,i+offset)),[a,b,c]=triangle;
      assert.ok(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))<65,'short, same-colour surface triangles keep SVG clipping local');
      assert.ok(triangle.every(point=>point.y===0),'fading tiles share one plane instead of overlapping vertical layers');
      const key=triangle.map(point=>point.toArray().join('/')).sort().join('|');
      assert.ok(!seenTriangles.has(key),'transparent tile batches must not overlap');seenTriangles.add(key);
    }
  }
  const shore=info.supports.find(s=>s.id==='oceanus-eastern-shore');
  assert.ok(shore.outline.every(([x])=>x>PHASE_FOUR_REGIONS.oceanus.x+35),'no opposite western coast turns Oceanus into a channel');
  for(const actor of info.actors)assert.ok(info.supports.some(s=>pointInPolygon([actor.position[0],actor.position[2]],s.outline)&&actor.position[1]>=s.top&&actor.position[1]>s.bottom),`${actor.id} has a supporting landform`);
  const endpoints=[[-307,.78,143],[-326,2.65,-91],[-280,6.45,-267],[-63,10.15,-265]];
  for(const [x,y,z]of endpoints)assert.ok(info.supports.some(s=>pointInPolygon([x,z-.03],s.outline)&&y>s.top),`supported approach ${x},${z}`);
  module.dispose();
});

test('twelve immutable authored views frame their subjects and expose clear close sightlines',()=>{
  assert.equal(exportedViews,BOUNDARY_VIEWS);assert.deepEqual(Object.keys(BOUNDARY_VIEWS),ids);
  const module=createBoundaryEnvironments({parent:new THREE.Group(),webgl:false});module.root.updateMatrixWorld(true);
  for(const [id,views]of Object.entries(BOUNDARY_VIEWS)){
    assert.deepEqual(Object.keys(views),['overview','action','detail']);assert.ok(Object.isFrozen(views));
    for(const view of Object.values(views)){
      assert.ok(Object.isFrozen(view));
      for(const point of [view.target,view.position,...view.bounds,view.portraitOffset])assert.ok(point.length===3&&point.every(Number.isFinite));
      for(let axis=0;axis<3;axis++){assert.ok(view.bounds[0][axis]<view.bounds[1][axis]);assert.ok(view.target[axis]>=view.bounds[0][axis]&&view.target[axis]<=view.bounds[1][axis]);}
    }
    const view=views.action,bounds=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
    const camera=new THREE.PerspectiveCamera(43,16/9,.2,2800);camera.position.fromArray(view.position);camera.lookAt(new THREE.Vector3(...view.target));camera.updateMatrixWorld();
    for(const actor of module.getInfo().actors.filter(a=>a.region===id)){
      const feet=new THREE.Vector3(...actor.position),head=feet.clone().add(new THREE.Vector3(0,actor.height,0));
      assert.ok(bounds.containsPoint(feet)&&bounds.containsPoint(head),`${actor.id} fits portrait subject bounds`);
      for(const point of [feet,head]){const projected=point.clone().project(camera);assert.ok(Math.abs(projected.x)<.9&&Math.abs(projected.y)<.9&&projected.z>-1&&projected.z<1,`${actor.id} fits the desktop action view`);}
      const target=feet.clone().add(new THREE.Vector3(0,actor.height*.65,0)),from=new THREE.Vector3(...view.position);
      const ray=new THREE.Raycaster(from,target.clone().sub(from).normalize(),.1,from.distanceTo(target)-.12);
      assert.equal(ray.intersectObjects(module.occluders,true).length,0,`${actor.id} is not hidden by its landscape`);
    }
  }
  module.dispose();
});

test('story gestures, boat, currents and grove move deterministically on the shared clock and respect pause',()=>{
  const first=createBoundaryEnvironments({parent:new THREE.Group(),webgl:false}),second=createBoundaryEnvironments({parent:new THREE.Group(),webgl:false});
  const initial=snapshot(first.root);assert.equal(initial,snapshot(second.root));
  first.update(17,.1,true);second.update(17,.1,true);const moved=snapshot(first.root);
  assert.notEqual(moved,initial);assert.equal(moved,snapshot(second.root));
  const dido=first.root.getObjectByName('Dido-turning-away'),ship=first.root.getObjectByName('oceanus-dark-ship');
  assert.ok(Math.abs(dido.rotation.y-.65)>.2,'Dido visibly turns away');assert.ok(Math.abs(ship.position.y+1.25)<.09,'ship motion remains a bounded small swell');
  first.update(400,.1,false);assert.equal(snapshot(first.root),moved);assert.equal(first.getInfo().elapsed,17);
  first.update(NaN,.1,true);assert.equal(snapshot(first.root),moved);
  first.update(0);assert.equal(snapshot(first.root),initial);
  first.dispose();second.dispose();
});

test('scene ownership releases native resources once and never mutates the caller parent',()=>{
  assert.throws(()=>createBoundaryEnvironments({parent:{}}),TypeError);
  const parent=new THREE.Group(),untouched=new THREE.Group();parent.add(untouched);
  const module=createBoundaryEnvironments({parent,webgl:true}),geometries=new Set(),materials=new Set(),releases=new Map();
  module.root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
  for(const resource of [...geometries,...materials])resource.addEventListener('dispose',()=>releases.set(resource,(releases.get(resource)||0)+1));
  module.dispose();assert.deepEqual(parent.children,[untouched]);assert.equal(module.getInfo().disposed,true);
  for(const resource of [...geometries,...materials])assert.equal(releases.get(resource),1);
  module.dispose();module.update(99);for(const resource of [...geometries,...materials])assert.equal(releases.get(resource),1);
});
