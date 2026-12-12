import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { createMythScenes } from '../src/myth-scenes.js';
import { MYTH_LAYOUTS, mythShot } from '../src/myth-episodes.js';
import { MYTH_NARRATIVES } from '../src/myth-narrative.js';
import { fitOrpheusShot, fitSisyphusShot } from '../src/myth-framing.js';

const rect=(left,top,right,bottom)=>({left,top,right,bottom});
function hud(width,height,language) {
  // Measured v4.8 WebGL desktop and 320px Persian HUD; the other phone
  // layouts stress the responsive player-height cap, as in myth-framing.test.
  if(width===1280)return [rect(30.71875,22,1249.28125,87.046875),
    language==='fa'?rect(986.28125,111,1249.28125,155.5):rect(30.71875,111,280.71875,155.5),
    language==='fa'?rect(30.71875,123,256.71875,683):rect(1023.28125,123,1249.28125,683),
    language==='fa'?rect(869.28125,321.3125,1249.28125,683):rect(30.71875,290.53125,410.71875,683),
    rect(30.71875,700,1249.28125,780)];
  if(width===320&&language==='fa')return [rect(10,12,310,60),rect(135,80,306,122),rect(14,221.09375,306,471),rect(10,482,310,558)];
  const bottom=height-97,playerHeight=Math.min(height*.44,language==='en'?330:310);
  return [rect(10,12,width-10,60),language==='fa'?rect(width-185,80,width-14,122):rect(14,80,185,122),
    rect(14,bottom-playerHeight,width-14,bottom),rect(10,height-86,width-10,height-10)];
}

function disposeScene(scene) {
  const resources=new Set();scene.traverse(object=>{
    if(object.geometry)resources.add(object.geometry);
    for(const material of Array.isArray(object.material)?object.material:[object.material])if(material)resources.add(material);
  });resources.forEach(resource=>resource.dispose());
}

async function actualWorld() {
  // The inline first-phase land, stair and gate builders have no standalone
  // export. Execute their exact construction block alongside the real imported
  // regional factories. This avoids a second, incomplete copy of the world
  // while instantiating no renderer, DOM, controls, animation loop or browser.
  const url=new URL('../src/underworld-scene.js',import.meta.url),source=readFileSync(url,'utf8');
  const scope={THREE},require=createRequire(import.meta.url);
  for(const match of source.matchAll(/^import \{([^}]+)\} from '([^']+)';/gm)){
    const module=await import(match[2].startsWith('.')?new URL(match[2],url):pathToFileURL(require.resolve(match[2])));
    for(const name of match[1].split(',').map(name=>name.trim()))scope[name]=module[name];
  }
  const scene=new THREE.Scene();Object.assign(scope,{livingStamp:Date.UTC(2026,11,3,0,1,40),scene,webgl:true,materials:new Set(),motionRoots:[],occluders:[],hitTargets:[],animations:[]});
  const start=source.indexOf('  function mat('),end=source.indexOf('  const legacyWorldRoots=');
  assert.ok(start>0&&end>start,'the native scene construction boundary must remain explicit');
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const build=new Function('scope',`const {${Object.keys(scope).join(',')}}=scope;\n${palette}\n${source.slice(start,end)}\nreturn {myths,regionalEnvironments,population,updateAmbientWorld};`);
  const native=build(scope);
  assert.equal(native.regionalEnvironments.length,9);
  assert.equal(native.population.getInfo().total,4800);
  return {scene,...native,update(time,stamp=scope.livingStamp+time*1000){native.updateAmbientWorld(stamp);native.myths.update(time);scene.updateMatrixWorld(true);},dispose(){disposeScene(scene);}};
}

const descendant=(object,ancestor)=>{for(let current=object;current;current=current.parent)if(current===ancestor)return true;return false;};
const label=object=>{const names=[];for(let current=object;current;current=current.parent)if(current.name)names.push(current.name);return names.join(' < ');};
const rendered=material=>material&&material.visible!==false&&material.colorWrite!==false&&material.opacity>.001;
function firstBlock(position,target,meshes) {
  const distance=position.distanceTo(target),ray=new THREE.Raycaster(position,target.clone().sub(position).normalize(),.01,distance-.1);
  return ray.intersectObjects(meshes,false).find(hit=>{
    for(let current=hit.object;current;current=current.parent)if(!current.visible)return false;
    return rendered(Array.isArray(hit.object.material)?hit.object.material[hit.face.materialIndex]:hit.object.material);
  });
}

test('the original native foreground pier reproduces Eurydice’s full head and waist obstruction',()=>{
  const scene=new THREE.Scene(),myths=createMythScenes({parent:scene,webgl:true});
  const stage=myths.staticRoot.getObjectByName('stage-orpheus'),oldPiers=new THREE.Group();
  oldPiers.position.copy(stage.position);scene.add(oldPiers);let triangles=0;
  try{
    // Extract the four actual closed pier/trim boxes from the new material
    // batches and translate only their X coordinates back to the old ±14.
    // The control retains the exact source faces, dimensions and material sides.
    stage.traverse(object=>{
      if(!object.isMesh)return;
      const source=object.geometry.getAttribute('position'),index=object.geometry.index,positions=[];
      for(let i=0;i<(index?.count||source.count);i+=3){
        const points=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(source,index?index.getX(i+j):i+j));
        if(!points.every(p=>Math.abs(p.x)>15.65&&Math.abs(p.x)<16.35&&p.z>1.5&&p.z<3&&p.y>.25&&p.y<7.15))continue;
        triangles++;points.forEach(p=>positions.push(p.x-Math.sign(p.x)*2,p.y,p.z));
      }
      if(positions.length){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();oldPiers.add(new THREE.Mesh(geometry,object.material));}
    });
    assert.equal(triangles,48,'all four original box surfaces remain unchanged');
    assert.ok(16.3<MYTH_LAYOUTS.orpheus.platform[0]/2,'the relocated piers stay on the unchanged platform');
    const fit=fitOrpheusShot({shotIndex:0,width:1280,height:800,occluders:hud(1280,800,'fa')});
    myths.update(6.5);scene.updateMatrixWorld(true);
    for(const part of['waist','head']){
      const target=myths.root.getObjectByName(`Eurydice-${part}`).getWorldPosition(new THREE.Vector3());
      const oldHit=firstBlock(fit.position,target,oldPiers.children);
      assert.ok(oldHit,`${part}: the old real pier must reproduce the physical obstruction`);
      assert.ok(Math.abs(oldHit.point.x+144.3)<1e-5,'the failure must be the identified western pier');
      const actual=[];stage.traverse(object=>{if(object.isMesh)actual.push(object);});
      assert.equal(firstBlock(fit.position,target,actual),undefined,`${part}: the current actual stage must clear Eurydice`);
    }
  }finally{disposeScene(scene);}
});

test('new fitted and retained authored Orpheus/Sisyphus views clear the complete native world throughout their actions',async()=>{
  const env=await actualWorld();let probes=0;
  try{
    const meshes=[];env.scene.traverse(object=>{
      if(object.isMesh&&(Array.isArray(object.material)?object.material:[object.material]).some(rendered))meshes.push(object);
    });assert.ok(meshes.length>2300,'include original regions, every regional module, land shells, roads and population');
    for(const[id,names,fitter]of[['sisyphus',['Sisyphus','sisyphus-boulder'],fitSisyphusShot],['orpheus',['Orpheus','Eurydice'],fitOrpheusShot]]){
      const ownActors=env.myths.motionRoots.filter(root=>root.name.startsWith(`myth-${id}`));
      // Keep their own architectural stage in the world blockers. Only the
      // participants are excluded: a stone hiding its labourer's hand is not a
      // world-geometry failure, whereas a foreground pier hiding a head is.
      const scenery=meshes.filter(object=>!ownActors.some(root=>descendant(object,root)));
      const cameras=new Map();
      for(const[width,height]of[[1280,800],[390,844],[320,568]])for(const language of['fa','en'])for(const shotIndex of[0,1,2]){
        const fit=fitter({shotIndex,width,height,occluders:hud(width,height,language)});
        const key=fit.position.toArray().map(n=>n.toFixed(9)).join(',');
        // A view offset changes the HUD composition, not a physical sightline.
        // Identical eye positions therefore need only one native ray sweep.
        if(!cameras.has(key))cameras.set(key,{position:fit.position,name:`fitted ${width}/${language}/${shotIndex}`});
      }
      for(const index of[0,1,2]){const shot=mythShot(id,index);cameras.set(`authored-${index}`,{position:new THREE.Vector3(...shot.camera.position),name:`authored ${index}`});}
      if(id==='sisyphus')assert.ok([...cameras.values()].some(camera=>camera.name.includes('320/')&&camera.position.z>40),'exercise the real 101-unit short-phone retreat');
      const narrative=MYTH_NARRATIVES[id],times=new Set([0]);
      for(let time=0;time<narrative.duration;time+=.5)times.add(time);
      for(const beat of narrative.beats)for(const time of[beat.start,beat.seekTime,beat.end-.001])times.add(time);
      env.myths.update(0);env.myths.replay(id);
      for(const time of[...times].sort((a,b)=>a-b)){
        env.update(time);
        for(const name of names){
          const actor=env.myths.root.getObjectByName(name);if(!actor.visible)continue;
          const targets=name==='sisyphus-boulder'?[['stone',actor.getWorldPosition(new THREE.Vector3())]]
            :['waist','head'].map(part=>[part,actor.getObjectByName(`${name}-${part}`).getWorldPosition(new THREE.Vector3())]);
          for(const[part,target]of targets)for(const camera of cameras.values()){
            const hit=firstBlock(camera.position,target,scenery);probes++;
            assert.equal(hit,undefined,`${id}/${name}/${part}/${time}/${camera.name}: ${hit?label(hit.object):''} blocks the native subject`);
          }
        }
      }
    }
    assert.ok(probes>4000,'keep complete beat and intermediate-pose coverage after physical camera deduplication');
  }finally{env.dispose();}
});
