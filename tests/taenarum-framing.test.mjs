import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { BOUNDARY_VIEWS } from '../src/boundary-cameras.js';
import { PHASE_FOUR_REGIONS } from '../src/phase-four-layout.js';

async function nativeWorld() {
  // Use the real native builders, without a renderer, DOM or animation loop.
  const url=new URL('../src/underworld-scene.js',import.meta.url),source=readFileSync(url,'utf8');
  const scope={THREE},require=createRequire(import.meta.url);
  for(const match of source.matchAll(/^import \{([^}]+)\} from '([^']+)';/gm)){
    const module=await import(match[2].startsWith('.')?new URL(match[2],url):pathToFileURL(require.resolve(match[2])));
    for(const name of match[1].split(',').map(name=>name.trim()))scope[name]=module[name];
  }
  const scene=new THREE.Scene();
  Object.assign(scope,{livingStamp:Date.UTC(2026,11,3,0,1,40),scene,webgl:true,materials:new Set(),motionRoots:[],occluders:[],hitTargets:[],animations:[]});
  const start=source.indexOf('  function mat('),end=source.indexOf('  const legacyWorldRoots=');
  assert.ok(start>0&&end>start);
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const {updateAmbientWorld}=new Function('scope',`const {${Object.keys(scope).join(',')}}=scope;\n${palette}\n${source.slice(start,end)}\nreturn {updateAmbientWorld};`)(scope);
  return {scene,minDistance:Number(source.match(/controls\.minDistance = ([\d.]+)/)[1]),
    update(time){updateAmbientWorld(scope.livingStamp+time*1000);scene.updateMatrixWorld(true);},
    dispose(){const resources=new Set();scene.traverse(object=>{
      if(object.geometry)resources.add(object.geometry);
      for(const material of Array.isArray(object.material)?object.material:[object.material])if(material)resources.add(material);
    });resources.forEach(resource=>resource.dispose());}};
}

const descendant=(object,ancestor)=>{for(;object;object=object.parent)if(object===ancestor)return true;return false;};
const visible=object=>{for(;object;object=object.parent)if(!object.visible)return false;return true;};
const pixel=(point,camera)=>{const p=point.clone().project(camera);return {x:(p.x+1)*640,y:(1-p.y)*400,z:p.z};};

function foregroundTriangles(root,camera) {
  // Clip complete native triangles, including edges crossing the rectangle;
  // checking vertices alone would miss near-plane and wide stage-rim crossings.
  const nx=x=>x/640-1,ny=y=>1-y/400;
  const planes=[p=>p.x-nx(257)*p.w,p=>nx(899)*p.w-p.x,
    p=>p.y-ny(700)*p.w,p=>ny(158)*p.w-p.y,p=>p.z+p.w,p=>p.w-p.z];
  const projection=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  let count=0;
  root.traverse(object=>{
    if(!object.isMesh||!visible(object))return;
    const geometry=object.geometry,vertices=geometry.attributes.position,index=geometry.index;
    const matrix=new THREE.Matrix4().multiplyMatrices(projection,object.matrixWorld);
    for(let i=0;i<(index?.count||vertices.count);i+=3){
      let polygon=[0,1,2].map(j=>{const k=index?index.getX(i+j):i+j;
        return new THREE.Vector4(vertices.getX(k),vertices.getY(k),vertices.getZ(k),1).applyMatrix4(matrix);});
      for(const plane of planes){
        const next=[];
        for(let j=0;j<polygon.length;j++){
          const a=polygon[j],b=polygon[(j+1)%polygon.length],da=plane(a),db=plane(b);
          if(da>=0)next.push(a);
          if((da>=0)!==(db>=0))next.push(a.clone().lerp(b,da/(da-db)));
        }
        polygon=next;if(!polygon.length)break;
      }
      if(polygon.length>=3)count++;
    }
  });
  return count;
}

test('Taenarum regional close-up clears the nearby labour stage and retains Heracles and the cave threshold',async()=>{
  const env=await nativeWorld(),{scene}=env;
  const r=PHASE_FOUR_REGIONS.taenarum,origin=new THREE.Vector3(r.x,r.y,r.z);
  const world=point=>new THREE.Vector3(...point).add(origin),view=BOUNDARY_VIEWS.taenarum.action;
  const camera=new THREE.PerspectiveCamera(43,1280/800,.2,2800);
  camera.position.set(...view.position);camera.lookAt(...view.target);camera.updateMatrixWorld(true);
  const oldCamera=camera.clone();oldCamera.position.copy(world([7,8.5,22]));oldCamera.lookAt(...view.target);oldCamera.updateMatrixWorld(true);
  const actor=scene.getObjectByName('Heracles-at-Taenarum');assert.ok(actor);
  const neighbours=['Labour-Heracles','Labour-Cerberus','hero-stage-heracles-cerberus'].map(name=>{
    const object=scene.getObjectByName(name);assert.ok(object);return object;
  });
  const meshes=[];scene.traverse(object=>{if(object.isMesh)meshes.push(object);});
  try{
    assert.ok(camera.position.distanceTo(new THREE.Vector3(...view.target))>=env.minDistance,
      'OrbitControls must not silently retreat from the authored eye');
    env.update(0);
    assert.ok(neighbours.every(object=>foregroundTriangles(object,oldCamera)>0),
      'the former real camera reproduces neighbouring actor, dog and stage-rim intrusion');
    for(let time=0;time<28;time+=.5){
      env.update(time);
      for(const object of neighbours)assert.equal(foregroundTriangles(object,camera),0,`${object.name} at ${time}: foreground intrusion`);
      for(const local of [[0,1.46,0],[0,.93,.1]]){
        const point=actor.localToWorld(new THREE.Vector3(...local)),p=pixel(point,camera);
        assert.ok(p.x>380&&p.x<900&&p.y>158&&p.y<700&&Math.abs(p.z)<1,'regional head/body remain outside both side panels');
        const ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize(),.01,camera.position.distanceTo(point)+.5);
        const hit=ray.intersectObjects(meshes,false).find(hit=>visible(hit.object)&&hit.object.material.opacity>.001);
        assert.ok(descendant(hit?.object,actor),`regional actor blocked at ${time}`);
      }
    }
    for(const local of [[-9,.3,-6],[-9,.3,-9.5],[-9,1.2,-9.5]]){
      const point=world(local),p=pixel(point,camera);
      assert.ok(p.x>380&&p.x<900&&p.y>158&&p.y<700&&Math.abs(p.z)<1,'core cave threshold remains clear of either desktop side panel');
      const ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize(),.01,camera.position.distanceTo(point)-.1);
      const hit=ray.intersectObjects(meshes,false).find(hit=>visible(hit.object)&&hit.object.material.opacity>.001);
      assert.equal(hit,undefined,'native foreground must not obstruct the cave threshold');
    }
  }finally{env.dispose();}
});
