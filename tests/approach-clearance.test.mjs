import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { WORLD_CONNECTIONS, stripSections } from '../src/world-geography.js';
import { createWorldRelief } from '../src/world-relief.js';
import { createRoyalExpansionEnvironments } from '../src/royal-expansion-environments.js';
import { ROYAL_EXPANSION_VIEWS } from '../src/royal-expansion-cameras.js';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { createMemoryEnvironments } from '../src/memory-environments.js';
import { createBoundaryEnvironments } from '../src/boundary-environments.js';

test('approach decks remain above the actual regional floors across their full width',()=>{
  const scene=new THREE.Scene();
  const environments=[createRoyalExpansionEnvironments,createStoryExpansionEnvironments,createMemoryEnvironments,createBoundaryEnvironments].map(create=>create({parent:scene,webgl:false}));
  scene.updateMatrixWorld(true);
  // These are the native stage surfaces, not a second approximate polygon
  // model. Props and deliberate local paving sit above their supporting floor.
  const floors=[];
  scene.traverse(object=>{if(object.isMesh&&[-3.4,-3.2].includes(object.renderOrder))floors.push(object);});
  const down=new THREE.Vector3(0,-1,0),ray=new THREE.Raycaster(),buried=[];
  try{
    for(const route of WORLD_CONNECTIONS.filter(r=>!r.bridge)){
      for(const section of stripSections(route.points,route.width,.5)){
        for(const [x,y,z] of [section.left,section.center,section.right]){
          ray.set(new THREE.Vector3(x,110,z),down);
          const hit=ray.intersectObjects(floors,false).find(h=>h.face.normal.y>.99);
          if(hit&&hit.point.y>y+.025){buried.push({route:route.id,x,z,deck:y,floor:hit.point.y});break;}
        }
        if(buried.at(-1)?.route===route.id)break;
      }
    }
    assert.deepEqual(buried,[],'road enters a native raised floor before reaching its height: '+JSON.stringify(buried));
  }finally{environments.forEach(environment=>environment.dispose());}
});

test('SVG raised floors conceal the buried faces of their approach shoulders',()=>{
  const scene=new THREE.Scene(),roads=new THREE.Group();scene.add(roads);
  const mat=(color,options={})=>new THREE.MeshBasicMaterial({color,...options});
  const mesh=(parent,geometry,material,x=0,y=0,z=0)=>{
    const object=new THREE.Mesh(geometry,material);object.position.set(x,y,z);parent.add(object);return object;
  };
  const box=(parent,w,h,d,material,x=0,y=0,z=0)=>mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
  const stone=(parent,radius,material,x,y,z,scale=[1,1,1])=>{
    const object=mesh(parent,new THREE.IcosahedronGeometry(radius,0),material,x,y,z);object.scale.set(...scale);return object;
  };
  createWorldRelief({world:scene,roads,mesh,box,stone,mat,M:{rock:mat('#333333'),stone:mat('#888888')},occluders:[]});
  const environment=createRoyalExpansionEnvironments({parent:scene,webgl:false});
  environment.motionRoots.forEach(root=>root.removeFromParent());
  const view=ROYAL_EXPANSION_VIEWS['menoetes-pasture'].overview,camera=new THREE.PerspectiveCamera(43,1280/800,.2,2800);
  camera.position.set(...view.position);camera.lookAt(...view.target);camera.updateMatrixWorld(true);
  const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  const covers=(face,point)=>{
    if(!face.v1)return false;const v=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen];
    const sides=v.map((a,i)=>cross(a,v[(i+1)%3],point));return sides.every(n=>n>=-1e-8)||sides.every(n=>n<=1e-8);
  };
  try{
    const faces=new Projector().projectScene(scene,camera,true,true).elements;
    for(const x of[-195,-190]){
      const point=new THREE.Vector3(x,7.05,-376.5),ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize());
      const actual=ray.intersectObject(scene,true)[0],painted=faces.filter(face=>covers(face,point.clone().project(camera))).at(-1);
      assert.equal(actual.object.renderOrder,-3.4,'the native regional floor must be physically visible');
      assert.equal(painted?.id,actual.object.id,'buried approach shoulder paints over visible regional floor');
    }
  }finally{
    environment.dispose();
    const geometry=new Set(),materials=new Set();scene.traverse(object=>{if(object.geometry)geometry.add(object.geometry);if(object.material)materials.add(object.material);});
    geometry.forEach(resource=>resource.dispose());materials.forEach(resource=>resource.dispose());
  }
});
