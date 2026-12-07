import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShadesLandscape } from '../src/shades-landscape.js';
import { SHADES_WATERS_VIEWS } from '../src/shades-waters.js';

function transforms(root) {
  const values = [];
  root.traverse(object => values.push([object.name,...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray()]));
  return values;
}

test('the meadow and independent grove keep the same bounded native geometry in both render paths', () => {
  const native = createShadesLandscape({parent:new THREE.Group(),webgl:true});
  const vector = createShadesLandscape({parent:new THREE.Group(),webgl:false});
  assert.deepEqual(native.getInfo(),vector.getInfo());
  for (const scene of [native,vector]) {
    const info = scene.getInfo();
    assert.equal(info.regions,2);
    assert.ok(info.triangles<30000 && info.staticMeshes<=25);
    assert.ok(info.poplars>10 && info.willows>=4);
    assert.ok(info.flowers>400 && info.authoredShades<20);
    assert.ok(info.movingRoots<=10);
    assert.ok(scene.root.getObjectByName('Hermes-Psychopompos'));
    assert.ok(scene.root.getObjectByName('asphodel-native-meadow'));
    assert.ok(scene.root.getObjectByName('persephone-grove-native-trees'));
    scene.root.traverse(object=>assert.ok(!object.isInstancedMesh,'The vector renderer must receive the same real figures and trees.'));
    const bounds = new THREE.Box3().setFromObject(scene.root);
    assert.ok(bounds.min.x>=-234 && bounds.max.x<=-30);
    assert.ok(bounds.min.z>=-112 && bounds.max.z<=24);
    assert.ok(bounds.max.y>30 && bounds.max.y<45);
    scene.dispose();
  }
});

test('Hermes, nearby shades, willow boughs and water share caller time and freeze deterministically', () => {
  const scene = createShadesLandscape({parent:new THREE.Group(),webgl:false});
  scene.update(3);
  const held=scene.motionRoots.map(transforms);
  scene.update(3);
  assert.deepEqual(scene.motionRoots.map(transforms),held);
  scene.update(12);
  scene.motionRoots.forEach((root,i)=>assert.notDeepEqual(transforms(root),held[i],root.name+' must contain visible movement.'));
  for(const time of [0,40,50000,NaN,-3]) {
    scene.update(time);
    scene.root.traverse(object=>assert.ok([...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray()].every(Number.isFinite)));
  }
  scene.dispose();
});

test('the northern grove leaves the three Cocytus camera sightlines open', () => {
  const scene=createShadesLandscape({parent:new THREE.Group(),webgl:false});
  scene.root.updateMatrixWorld(true);
  for (const [id,view] of Object.entries(SHADES_WATERS_VIEWS.cocytus)) {
    const from=new THREE.Vector3(...view.position),target=new THREE.Vector3(...view.target);
    const direction=target.clone().sub(from);
    const ray=new THREE.Raycaster(from,direction.clone().normalize(),0,direction.length());
    assert.deepEqual(ray.intersectObject(scene.root,true),[],`${id}: a grove tree blocks the Cocytus subject`);
  }
  scene.dispose();
});

test('landscape teardown is idempotent and leaves caller geometry intact', () => {
  const parent=new THREE.Group();
  const external=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  parent.add(external);
  let externalDisposals=0,ownedDisposals=0;
  external.geometry.addEventListener('dispose',()=>externalDisposals++);
  const scene=createShadesLandscape({parent});
  const geometry=new Set();scene.root.traverse(object=>{if(object.geometry)geometry.add(object.geometry);});
  geometry.forEach(item=>item.addEventListener('dispose',()=>ownedDisposals++));
  scene.dispose();const first=ownedDisposals;
  scene.dispose();scene.update(8);
  assert.ok(first>0);assert.equal(first,ownedDisposals);assert.equal(externalDisposals,0);
  assert.deepEqual(parent.children,[external]);
  external.geometry.dispose();external.material.dispose();
  assert.throws(()=>createShadesLandscape({parent:{}}),TypeError);
});
