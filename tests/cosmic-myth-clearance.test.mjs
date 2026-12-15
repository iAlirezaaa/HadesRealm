import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import * as THREE from 'three';
import {Projector} from 'three/addons/renderers/Projector.js';
import {COSMIC_MYTH_EPISODES} from '../src/cosmic-myth-episodes.js';
import {fitAuthoredMythShot} from '../src/myth-framing.js';
import {worldCameraFov} from '../src/world-camera.js';
import {mythHudRects} from './fixtures/myth-hud-rects.mjs';

const viewports=[[1280,800],[390,844],[320,568]],languages=['fa','en'];
const cues={'alcestis-return':[3,12,24],'psyche-descent':[3,15,26],'titan-war':[3,15,25],'plato-judgment':[3,10,18]};
const actorNames={
  'alcestis-return':['Alcestis-Heracles','Alcestis-Thanatos','Alcestis-returning'],
  'psyche-descent':['Psyche-narrative-traveller','Psyche-Cupid-rescuer'],
  'titan-war':['Titan-war-Hundred-Hander','Titan-war-captive-west','Titan-war-captive-east'],
  'plato-judgment':['Judgment-Aeacus','Judgment-Minos','Judgment-Rhadamanthys','Judgment-arriving-soul','Judgment-second-soul'],
};
const descendant=(object,ancestor)=>{for(let node=object;node;node=node.parent)if(node===ancestor)return true;return false;};
const rendered=material=>material&&material.visible!==false&&material.colorWrite!==false&&material.opacity>.04;
const visible=object=>{for(let node=object;node;node=node.parent)if(!node.visible)return false;return !object.material||[].concat(object.material).some(rendered);};
const label=object=>{const names=[];for(let node=object;node;node=node.parent)if(node.name)names.push(node.name);return names.join(' < ')||'unnamed geometry';};

// The first-generation country, roofed court and pit walls live inline in the
// production factory. Execute that exact construction section with its actual
// imported factories: an empty stage or a handful of regional substitutes
// cannot reproduce a camera retreating inside the court roof or Tartarus wall.
async function actualWorld(webgl){
  const url=new URL('../src/underworld-scene.js',import.meta.url),source=readFileSync(url,'utf8');
  const scope={THREE},require=createRequire(import.meta.url);
  for(const match of source.matchAll(/^import \{([^}]+)\} from '([^']+)';/gm)){
    const module=await import(match[2].startsWith('.')?new URL(match[2],url):pathToFileURL(require.resolve(match[2])));
    for(const name of match[1].split(',').map(name=>name.trim()))scope[name]=module[name];
  }
  const scene=new THREE.Scene();Object.assign(scope,{livingStamp:Date.UTC(2026,11,3,0,1,40),scene,webgl,materials:new Set(),motionRoots:[],occluders:[],hitTargets:[],animations:[]});
  const start=source.indexOf('  function mat('),end=source.indexOf('  const selectMaterial =');
  assert.ok(start>0&&end>start,'the native scene construction boundary must remain explicit');
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const build=new Function('scope',`const {${Object.keys(scope).join(',')}}=scope;\n${palette}\n${source.slice(start,end)}\nreturn {myths,regionalEnvironments,population,updateWorldFrame};`);
  const native=build(scope);assert.equal(native.regionalEnvironments.length,9);assert.equal(native.population.getInfo().total,4800);
  const meshes=[];scene.traverse(object=>{if(object.isMesh)meshes.push(object);});
  assert.ok(meshes.length>2300,'retain all regional, land, relief, roof, gate, population and depth meshes');
  return {scene,...native,meshes,update(time,stamp=scope.livingStamp+time*1000){native.updateWorldFrame(stamp,time);scene.updateMatrixWorld(true);},dispose(){
    const resources=new Set();scene.traverse(object=>{if(object.geometry)resources.add(object.geometry);for(const material of[].concat(object.material||[]))resources.add(material);});
    resources.forEach(resource=>resource.dispose());scene.clear();
  }};
}
function cameraFor(id,shotIndex,width,height,language){
  const fit=fitAuthoredMythShot({id,shotIndex,width,height,occluders:mythHudRects(width,height,language)});assert.ok(fit);
  const camera=new THREE.PerspectiveCamera(worldCameraFov(width/height),width/height,.2,2800);
  camera.position.copy(fit.position);camera.lookAt(fit.target);camera.setViewOffset(width,height,fit.offsetX,fit.offsetY,width,height);camera.updateMatrixWorld(true);
  return {camera,fit};
}
function probesFor(actor){
  if(actor.name==='Titan-war-Hundred-Hander')return [{part:'body',point:actor.localToWorld(new THREE.Vector3(0,2,.25))},{part:'head',point:actor.localToWorld(new THREE.Vector3(0,3.9,.5))}];
  return ['body','head'].map(part=>({part,point:actor.getObjectByName(actor.name+'-'+part).localToWorld(new THREE.Vector3(0,part==='body'?-.20:0,0))}));
}
function physicalHit(camera,point,meshes){
  const ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize(),.01,camera.position.distanceTo(point)+.1);
  return ray.intersectObjects(meshes,false).find(hit=>visible(hit.object));
}
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function covers(face,point){
  if(!face.v1)return false;
  const vertices=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen],sides=vertices.map((vertex,i)=>cross(vertex,vertices[(i+1)%3],point));
  return sides.every(value=>value>=-1e-8)||sides.every(value=>value<=1e-8);
}
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
function screenRect(actor,camera,width,height){
  const box=new THREE.Box3().setFromObject(actor,true),points=Array.from({length:8},(_,i)=>new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).project(camera));
  return {left:Math.min(...points.map(p=>(p.x+1)*width/2)),right:Math.max(...points.map(p=>(p.x+1)*width/2)),
    top:Math.min(...points.map(p=>(1-p.y)*height/2)),bottom:Math.max(...points.map(p=>(1-p.y)*height/2)),depth:points.map(p=>p.z)};
}

// Use the production frame dispatcher, not just its ambient callback array.
// A wall-clock jump must not advance the authored story; relative time must.
test('the native world advances Psyche on its own timeline even when UTC jumps',async()=>{
  const env=await actualWorld(true),id='psyche-descent',stamp=Date.UTC(2026,11,3,0,1,40);
  try{
    env.update(0,stamp);assert.equal(env.myths.replay(id),true);
    env.update(15,stamp+15000);assert.equal(env.myths.getNarrativeState(id).time,15);
    const traveller=env.scene.getObjectByName('Psyche-narrative-traveller');
    const held=traveller.matrixWorld.elements.slice();
    env.update(15,stamp+86400000);assert.equal(env.myths.getNarrativeState(id).time,15);
    assert.deepEqual(traveller.matrixWorld.elements,held);
    env.update(26,stamp+86411000);assert.equal(env.myths.getNarrativeState(id).time,26);
    assert.notDeepEqual(traveller.matrixWorld.elements,held);
    assert.equal(env.myths.replay(id),true);env.update(26,stamp+86411000);
    assert.equal(env.myths.getNarrativeState(id).time,0);
  }finally{env.dispose();}
});

test('all twelve cosmic shots retain physical actor heads and bodies in the complete native world',async()=>{
  const env=await actualWorld(true),failures=[];let probes=0;
  try{
    for(const episode of COSMIC_MYTH_EPISODES)for(const[shotIndex,shot]of episode.shots.entries())for(const[width,height]of viewports)for(const language of languages){
      const {camera}=cameraFor(episode.id,shotIndex,width,height,language),hud=mythHudRects(width,height,language);
      for(const time of[cues[episode.id][shotIndex],cues[episode.id][shotIndex]+2]){
        env.update(0);env.myths.replay(episode.id);env.update(time);
        for(const name of actorNames[episode.id]){
          const actor=env.scene.getObjectByName(name);assert.ok(actor);if(!visible(actor))continue;
          const rect=screenRect(actor,camera,width,height);
          if(rect.depth.some(z=>z<=-1||z>=1)||rect.left<=0||rect.right>=width||rect.top<=0||rect.bottom>=height||hud.some(obstacle=>overlaps(rect,obstacle)))failures.push(`${episode.id}/${shot.id} ${width}x${height}/${language} t=${time} ${name}: visible silhouette overlaps the measured HUD or frame`);
          for(const{part,point}of probesFor(actor)){
            const hit=physicalHit(camera,point,env.meshes);probes++;
            if(!descendant(hit?.object,actor))failures.push(`${episode.id}/${shot.id} ${width}x${height}/${language} t=${time} ${name}/${part}: ${label(hit?.object)}`);
          }
        }
      }
    }
    assert.ok(probes>700);assert.equal(failures.length,0,failures.slice(0,24).join('\n')+`\n${failures.length} total native visibility failures`);
  }finally{env.dispose();}
});

test('all twelve cosmic shots retain visible SVG actor heads and bodies against the actual native country',async()=>{
  const env=await actualWorld(false),projector=new Projector(),failures=[];let probes=0;
  try{
    for(const episode of COSMIC_MYTH_EPISODES)for(const[shotIndex,shot]of episode.shots.entries())for(const[width,height]of viewports)for(const language of languages){
      const {camera}=cameraFor(episode.id,shotIndex,width,height,language);
      env.update(0);env.myths.replay(episode.id);env.update(cues[episode.id][shotIndex]);
      const faces=projector.projectScene(env.scene,camera,true,true).elements.filter(face=>rendered(face.material));
      for(const name of actorNames[episode.id]){
        const actor=env.scene.getObjectByName(name);if(!visible(actor))continue;
        for(const{part,point}of probesFor(actor)){
          const projected=point.clone().project(camera);let painted;
          for(let i=faces.length-1;i>=0;i--)if(covers(faces[i],projected)){painted=env.scene.getObjectById(faces[i].id);break;}
          probes++;
          if(!descendant(painted,actor))failures.push(`${episode.id}/${shot.id} ${width}x${height}/${language} ${name}/${part}: ${label(painted)}`);
        }
      }
    }
    assert.ok(probes>350);assert.equal(failures.length,0,failures.slice(0,24).join('\n')+`\n${failures.length} total SVG visibility failures`);
  }finally{env.dispose();}
});

test('Psyche: exposed raised path stones retain their top faces in all SVG episode views',async()=>{
  const env=await actualWorld(false),projector=new Projector(),failures=[],seen=new Set();
  const id='psyche-descent',stage=env.scene.getObjectByName('stage-'+id);
  assert.ok(stage,'the actual episode stage must exist');
  const origin=stage.getWorldPosition(new THREE.Vector3());
  let total=0;
  try{
    for(let shot=0;shot<3;shot++)for(const[width,height]of viewports)for(const language of languages){
      const {camera,fit}=cameraFor(id,shot,width,height,language);
      env.update(0);env.myths.replay(id);env.update(cues[id][shot]);
      const faces=projector.projectScene(env.scene,camera,true,true).elements.filter(face=>rendered(face.material));
      let checked=0;
      for(let stone=0;stone<5;stone++)for(const dx of[-.6,0,.6])for(const dz of[-.5,0,.5]){
        const point=origin.clone().add(new THREE.Vector3(-5.2+stone*2+dx,.235,2.4+dz));
        const projected=point.clone().project(camera);
        const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2;
        if(projected.z<=-1||projected.z>=1||x<=fit.frame.left||x>=fit.frame.right||y<=fit.frame.top||y>=fit.frame.bottom)continue;
        const hit=physicalHit(camera,point,env.meshes);
        // An actor or a genuinely nearer object can hide a stone; only
        // compare exposed physical top surfaces, not their entire silhouette.
        if(!hit||hit.point.distanceTo(point)>.001||!descendant(hit.object,stage)||hit.object.material.color.getHexString()!=='aaa998')continue;
        const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        if(normal.y<.999)continue;
        checked++;total++;seen.add(stone);
        let painted;
        for(let i=faces.length-1;i>=0;i--)if(covers(faces[i],projected)){painted=faces[i];break;}
        const plane=painted&&new THREE.Plane().setFromCoplanarPoints(painted.v1.positionWorld,painted.v2.positionWorld,painted.v3.positionWorld);
        const ray=new THREE.Ray(camera.position,point.clone().sub(camera.position).normalize());
        const surface=plane&&ray.intersectPlane(plane,new THREE.Vector3());
        if(!painted||!descendant(env.scene.getObjectById(painted.id),stage)||painted.material.color.getHexString()!=='aaa998'||painted.normalModel.dot(normal)<.999||!surface||surface.distanceTo(point)>.01){
          failures.push(`${shot}/${width}x${height}/${language} stone ${stone} at ${dx},${dz}: ${painted?.material.color.getHexString()} order ${painted?.renderOrder}`);
        }
      }
      assert.ok(checked>0,`Psyche ${shot}/${width}x${height}/${language} must exercise exposed path geometry`);
    }
    assert.equal(seen.size,5,'all five stones must be exercised across the matrix');
    assert.ok(total>=50,`non-vacuous projection coverage: ${total}`);
    assert.equal(failures.length,0,failures.slice(0,24).join('\n')+`\n${failures.length} SVG paving failures`);
  }finally{env.dispose();}
});
