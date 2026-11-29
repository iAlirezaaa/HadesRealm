import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { BLESSED_VIEWS, createBlessedEnvironments } from '../src/blessed-environments.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';
import { ISLAND_LANDFORMS, WORLD_BOUNDS } from '../src/world-layout.js';

const transforms = root => {
  const result=[];
  root.traverse(o=>result.push(o.name,...o.matrixWorld.elements));
  return result;
};

test('Elysium and the separate archipelago retain bounded native geometry in both render paths',()=>{
  const native=createBlessedEnvironments({parent:new THREE.Group(),webgl:true});
  const vector=createBlessedEnvironments({parent:new THREE.Group(),webgl:false});
  assert.deepEqual(native.getInfo(),vector.getInfo());
  for(const scene of[native,vector]){
    const info=scene.getInfo();
    assert.deepEqual(info.regions,['elysium','isles-blessed']);
    assert.equal(info.islands,3);assert.equal(info.authoredResidents,24);
    assert.ok(info.grainStalks>=400&&info.triangles<25000&&info.staticMeshes<=35&&info.movingRoots<=8);
    assert.ok(scene.root.getObjectByName('Rhadamanthys-in-Elysium'));
    scene.root.traverse(o=>{if(o.isMesh){assert.ok(!o.isInstancedMesh);assert.ok(Array.from(o.geometry.getAttribute('position').array).every(Number.isFinite));}});
    const b=new THREE.Box3().setFromObject(scene.root);
    assert.ok(b.min.x>=-340&&b.max.x<=-115&&b.min.z>=-235&&b.max.z<=-87);
    assert.ok(b.max.y<45);
    const ocean=scene.root.getObjectByName('blessed-islands-ocean');
    const waterBounds=new THREE.Box3().setFromObject(ocean);
    assert.ok(waterBounds.max.x<=-232,'The ocean must not cover the existing mainland.');
    scene.dispose();
  }
});

test('the three island grounds are separated by real open water',()=>{
  const scene=createBlessedEnvironments({parent:new THREE.Group(),webgl:false});
  const land=scene.root.getObjectByName('blessed-islands-land');
  const down=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,50,z),new THREE.Vector3(0,-1,0),0,60).intersectObject(land,true);
  for(const[x,z,height]of[[-279,-130,9.2],[-310,-186,6.1],[-256,-195,11.4]]){
    const hits=down(x,z);assert.ok(hits.length>0);assert.ok(Math.abs(hits[0].point.y-height)<.01);
  }
  for(const[x,z]of[[-294,-168],[-283,-191],[-256,-174]])assert.equal(down(x,z).length,0,'Island channels must remain open.');
  scene.dispose();
});

test('the atlas shoreline data matches the actual top of every island',()=>{
  const scene=createBlessedEnvironments({parent:new THREE.Group(),webgl:false});
  const land=scene.root.getObjectByName('blessed-islands-land');
  // Test both sides of every edge. The short ray sees only the walkable top;
  // lower cliff strata must not count as a continuation of the island ground.
  for(const island of ISLAND_LANDFORMS){
    const {x,z,top,outline}=island;
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length];
      assert.ok(a[0]>=WORLD_BOUNDS.minX&&a[0]<=WORLD_BOUNDS.maxX);
      assert.ok(a[1]>=WORLD_BOUNDS.minZ&&a[1]<=WORLD_BOUNDS.maxZ);
      const middle=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      for(const [scale,expected]of[[.98,true],[1.02,false]]){
        const point=new THREE.Vector3(x+(middle[0]-x)*scale,top+1,z+(middle[1]-z)*scale);
        const hits=new THREE.Raycaster(point,new THREE.Vector3(0,-1,0),0,1.01).intersectObject(land,true);
        assert.equal(hits.length>0,expected,`${island.id} edge ${i}: map and walkable coast differ`);
      }
    }
  }
  scene.dispose();
});

test('each wind, water and resident animation follows shared time and respects explicit pause',()=>{
  const scene=createBlessedEnvironments({parent:new THREE.Group(),webgl:false});
  scene.update(2);const start=scene.motionRoots.map(transforms);
  scene.update(14);scene.motionRoots.forEach((root,i)=>assert.notDeepEqual(transforms(root),start[i],root.name+' must visibly move'));
  const paused=scene.motionRoots.map(transforms);
  scene.update(14);assert.deepEqual(scene.motionRoots.map(transforms),paused);
  scene.update(99,1,false);scene.update(NaN);assert.deepEqual(scene.motionRoots.map(transforms),paused);
  scene.update(30000);scene.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  scene.dispose();
});

test('authored near views show their named subjects and wide views fit the full compositions',()=>{
  const scene=createBlessedEnvironments({parent:new THREE.Group(),webgl:false});
  for(const[id,name,key]of[
    ['elysium','Rhadamanthys-in-Elysium','rhadamanthys'],
    ['isles-blessed','Blessed-hero-listening','heroes'],
    ['isles-blessed','Blessed-hero-speaking','heroes'],
  ]){
    const actor=scene.root.getObjectByName(name),face=actor.localToWorld(new THREE.Vector3(0,1.47,0));
    const from=new THREE.Vector3(...BLESSED_VIEWS[id][key].position);
    const ray=new THREE.Raycaster(from,face.clone().sub(from).normalize(),0,from.distanceTo(face)-.25);
    assert.equal(ray.intersectObject(scene.staticRoot,true).length,0,name+' is obscured by local architecture');
  }
  for(const views of Object.values(BLESSED_VIEWS))for(const view of Object.values(views)){
    const camera=new THREE.PerspectiveCamera(43,16/9,.2,1900);camera.position.set(...view.position);camera.lookAt(new THREE.Vector3(...view.target));camera.updateMatrixWorld();
    for(let i=0;i<8;i++){
      const point=new THREE.Vector3(...[0,1,2].map(n=>view.bounds[(i>>n)&1][n])).project(camera);
      assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1.05&&point.z>-1&&point.z<1,'Authored composition leaves its camera frustum');
    }
  }
  scene.dispose();
});

test('SVG keeps all three islands and the close Elysian ground in front of distant cavern faces',t=>{
  const parent=new THREE.Scene(),architecture=createSovereignArchitecture({parent,webgl:false});
  const blessed=createBlessedEnvironments({parent,webgl:false});
  blessed.motionRoots.forEach(root=>{root.visible=false;});
  parent.updateMatrixWorld(true);
  t.after(()=>{
    blessed.dispose();
    const geometries=new Set(),materials=new Set();
    architecture.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());architecture.root.removeFromParent();
  });
  const withinBlessed=object=>{
    for(let current=object;current;current=current.parent)if(current===blessed.root)return true;
    return false;
  };
  const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  const contains=(face,p)=>{
    const vertices=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen];
    const signs=vertices.map((a,i)=>cross(a,vertices[(i+1)%3],p));
    return signs.every(n=>n>=-1e-8)||signs.every(n=>n<=1e-8);
  };
  const probes=[
    ['isles-blessed','overview',[-279,9.2,-130]],
    ['isles-blessed','overview',[-309,6.1,-190]],
    ['isles-blessed','overview',[-252,11.4,-188]],
    ['isles-blessed','overview',[-258,11.4,-203]],
    ['isles-blessed','harvest',[-309,6.1,-190]],
    ['elysium','rhadamanthys',[-190,16.07,-149]],
    ['elysium','breeze',[-190,16.07,-146]],
  ];
  for(const [id,key,point]of probes){
    const view=BLESSED_VIEWS[id][key],camera=new THREE.PerspectiveCamera(43,1363/936,.2,1900);
    camera.position.set(...view.position);camera.lookAt(new THREE.Vector3(...view.target));camera.updateMatrixWorld();
    const ground=new THREE.Vector3(...point),screen=ground.clone().project(camera);
    const ray=new THREE.Raycaster(camera.position,ground.clone().sub(camera.position).normalize());
    const actual=ray.intersectObjects([architecture.root,blessed.staticRoot],true)[0];
    assert.ok(withinBlessed(actual?.object),`${id}/${key}: actual ground is blocked by the cavern`);
    // Use the same native face projection/painter sort as SVGRenderer. A
    // geometric sightline alone misses the former forced-order regression.
    const faces=new Projector().projectScene(parent,camera,true,true).elements;
    const painted=faces.filter(face=>face.v1&&contains(face,screen)).at(-1);
    assert.ok(withinBlessed(parent.getObjectById(painted?.id)),`${id}/${key}: SVG paints a distant cliff across the ground`);
  }
});

test('blessed landscape cleanup is idempotent and preserves caller-owned resources',()=>{
  const parent=new THREE.Group(),retained=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());parent.add(retained);
  let externalDisposals=0,ownedDisposals=0;
  retained.geometry.addEventListener('dispose',()=>externalDisposals++);
  const scene=createBlessedEnvironments({parent});
  const owned=new Set();scene.root.traverse(o=>{if(o.geometry)owned.add(o.geometry);});owned.forEach(g=>g.addEventListener('dispose',()=>ownedDisposals++));
  scene.dispose();const first=ownedDisposals;scene.dispose();scene.update(12);
  assert.ok(first>0);assert.equal(ownedDisposals,first);assert.equal(externalDisposals,0);assert.deepEqual(parent.children,[retained]);
  assert.equal(scene.getInfo().disposed,true);
  retained.geometry.dispose();retained.material.dispose();
  assert.throws(()=>createBlessedEnvironments({parent:{}}),TypeError);
});
