import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';
import { ROYAL_EXPANSION_VIEWS } from '../src/royal-expansion-cameras.js';
import { STORY_EXPANSION_VIEWS } from '../src/story-expansion-cameras.js';
import { WORLD_BOUNDS } from '../src/world-layout.js';
import { worldCameraFov } from '../src/world-camera.js';

const views={...ROYAL_EXPANSION_VIEWS,...STORY_EXPANSION_VIEWS};
const backgroundNames=['cavern-royal-backwall','cavern-west-escarpment','cavern-east-escarpment','hanging-vault-and-distant-depth'];
const corners=b=>Array.from({length:8},(_,i)=>new THREE.Vector3(...[0,1,2].map(n=>b[(i>>n)&1][n])));
function cameraFor(view,width,height){
  const aspect=width/height,camera=new THREE.PerspectiveCamera(worldCameraFov(aspect),aspect,.2,2800);
  if(aspect>=.85){camera.position.set(...view.position);camera.lookAt(...view.target);}
  else{
    // Match the actual host's reserved portrait scene and clamped direction.
    const box=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
    const target=box.getCenter(new THREE.Vector3()),back=new THREE.Vector3(...view.portraitOffset).normalize();
    const s=new THREE.Spherical().setFromVector3(back);s.phi=THREE.MathUtils.clamp(s.phi,Math.PI*.13,Math.PI*.43);back.setFromSpherical(s);
    const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
    const top=Math.min(190,height*.34),bottom=height*.5,horizontal=Math.max(.45,(width-48)/width),vertical=(bottom-top)/height,tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    let distance=14;
    for(const p of corners(view.bounds)){const d=p.sub(target);distance=Math.max(distance,d.dot(back)+Math.abs(d.dot(right))/(tan*aspect*horizontal),d.dot(back)+Math.abs(d.dot(up))/(tan*vertical));}
    camera.position.copy(target).addScaledVector(back,distance*1.045);camera.lookAt(target);
    camera.setViewOffset(width,height,0,height/2-(top+bottom)/2,width,height);
  }
  camera.updateMatrixWorld(true);return camera;
}
function environment(webgl){
  const scene=new THREE.Scene(),architecture=createSovereignArchitecture({parent:scene,webgl});
  const background=backgroundNames.map(name=>architecture.root.getObjectByName(name));
  scene.updateMatrixWorld(true);
  const dispose=()=>{const owned=new Set();scene.traverse(o=>{if(o.geometry)owned.add(o.geometry);if(o.material)owned.add(o.material);});owned.forEach(r=>r.dispose());};
  return{scene,architecture,background,dispose};
}

test('the full cavern backdrop lies outside the expanded navigable country with a clear western ocean vista',()=>{
  const e=environment(true);
  try{
    for(const group of e.background){
      const b=new THREE.Box3().setFromObject(group);
      if(group.name.includes('west'))assert.ok(b.max.x<WORLD_BOUNDS.minX-25,`${group.name}: cliff intrudes into the western country`);
      else if(group.name.includes('east'))assert.ok(b.min.x>WORLD_BOUNDS.maxX+25,`${group.name}: cliff intrudes into the eastern country`);
      else assert.ok(b.max.z<WORLD_BOUNDS.minZ-25,`${group.name}: former rear wall intrudes into the northern districts`);
    }
    const west=e.background.find(g=>g.name.includes('west'));
    for(const z of[-220,-150,-80,0,25]){
      const ray=new THREE.Raycaster(new THREE.Vector3(-385,25,z),new THREE.Vector3(-1,0,0),0,500);
      assert.equal(ray.intersectObject(west,true).length,0,`Oceanus open vista blocked at z=${z}`);
    }
  }finally{e.dispose();}
});

test('all forty-five expansion views clear actual backdrop geometry on desktop and portrait',()=>{
  const e=environment(true);let tested=0;
  try{
    for(const[id,record]of Object.entries(views))for(const[key,view]of Object.entries(record))for(const[w,h]of[[1280,800],[390,844],[320,568]]){
      const camera=cameraFor(view,w,h),box=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
      const probes=[box.getCenter(new THREE.Vector3()),...corners(view.bounds)];
      for(const point of probes){
        const direction=point.clone().sub(camera.position),distance=direction.length();
        const hits=new THREE.Raycaster(camera.position,direction.normalize(),.01,distance-.01).intersectObjects(e.background,true);
        assert.equal(hits.length,0,`${id}/${key} ${w}px: blocked by ${hits[0]?.object.parent.name}`);
      }
      tested++;
    }
    assert.equal(tested,45*3);
  }finally{e.dispose();}
});

const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
const covers=(face,p)=>{
  if(!face.v1)return false;const v=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen];
  const s=v.map((a,i)=>cross(a,v[(i+1)%3],p));return s.every(x=>x>=-1e-8)||s.every(x=>x<=1e-8);
};
test('the backdrop keeps its SVG background layer behind every expansion view subject',()=>{
  const e=environment(false),retained=e.architecture.root.children.filter(g=>!e.background.includes(g));
  // Isolate real global backdrop from old palace/scene buildings; those have
  // separate integration tests. Markers stand in for the new subject boxes.
  retained.forEach(g=>g.visible=false);
  const marker=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),new THREE.MeshBasicMaterial({color:'#ef4b32'}));e.scene.add(marker);
  try{
    for(const group of e.background)group.traverse(o=>{if(o.isMesh)assert.equal(o.renderOrder,-8.6);});
    for(const[id,record]of Object.entries(views))for(const[key,view]of Object.entries(record))for(const[w,h]of[[1280,800],[390,844]]){
      const camera=cameraFor(view,w,h),box=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
      marker.position.copy(box.getCenter(new THREE.Vector3()));e.scene.updateMatrixWorld(true);
      const point=marker.position.clone().project(camera),faces=new Projector().projectScene(e.scene,camera,true,true).elements;
      assert.equal(faces.filter(f=>covers(f,point)).at(-1)?.id,marker.id,`${id}/${key} ${w}px: SVG backdrop paints across the subject`);
    }
  }finally{e.dispose();}
});
