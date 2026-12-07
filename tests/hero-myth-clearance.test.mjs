import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Projector} from 'three/addons/renderers/Projector.js';
import {HERO_MYTH_EPISODES} from '../src/hero-myth-episodes.js';
import {createHeroMythScenes,HERO_MYTH_CUES} from '../src/hero-myth-scenes.js';
import {createMythScenes} from '../src/myth-scenes.js';
import {fitAuthoredMythShot} from '../src/myth-framing.js';
import {worldCameraFov} from '../src/world-camera.js';
import {WORLD_LANDFORMS,PALACE_TERRACE,BLESSED_TERRACE} from '../src/world-geography.js';
import {createWorldRelief} from '../src/world-relief.js';
import {createSovereignArchitecture} from '../src/underworld-architecture.js';
import {createMemoryEnvironments} from '../src/memory-environments.js';
import {createBoundaryEnvironments} from '../src/boundary-environments.js';
import {createRoyalExpansionEnvironments} from '../src/royal-expansion-environments.js';
import {createStoryExpansionEnvironments} from '../src/story-expansion-environments.js';
import {createRegionalDetails} from '../src/regional-detail.js';
import {mythHudRects} from './fixtures/myth-hud-rects.mjs';

const viewports=[[1280,800],[390,844],[320,568]];
const languages=['fa','en'];
const cycle=id=>id==='hermes-procession'?26:28;
const descendant=(object,ancestor)=>{
  for(let current=object;current;current=current.parent)if(current===ancestor)return true;
  return false;
};
const visible=object=>{
  for(let current=object;current;current=current.parent)if(!current.visible)return false;
  return !object.material||[].concat(object.material).some(material=>material.visible!==false&&material.opacity>.04);
};
const corners=box=>Array.from({length:8},(_,i)=>new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z));
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
function projectedRect(box,camera,width,height){
  const points=corners(box).map(point=>point.project(camera));
  return {left:Math.min(...points.map(point=>(point.x+1)*width/2)),right:Math.max(...points.map(point=>(point.x+1)*width/2)),
    top:Math.min(...points.map(point=>(1-point.y)*height/2)),bottom:Math.max(...points.map(point=>(1-point.y)*height/2)),depth:points.map(point=>point.z)};
}
function cameraFor(id,shotIndex,width,height,language){
  const fit=fitAuthoredMythShot({id,shotIndex,width,height,occluders:mythHudRects(width,height,language)});
  assert.ok(fit,`${id}/${shotIndex}: the integrated authored-shot fitter must recognize the episode`);
  const camera=new THREE.PerspectiveCamera(worldCameraFov(width/height),width/height,.2,2800);
  camera.position.copy(fit.position);camera.lookAt(fit.target);
  camera.setViewOffset(width,height,fit.offsetX,fit.offsetY,width,height);camera.updateMatrixWorld(true);
  return {camera,fit};
}

// Match the native country's solid tops, split coastal walls and holes rather
// than testing a tableau in empty space. Local host structures and their other
// actors remain present, including the original court, seats, gates and cave.
function integratedScene(){
  const scene=new THREE.Scene(),country=new THREE.Group();country.name='hero-test-country';scene.add(country);
  const ground=new THREE.MeshBasicMaterial({color:'#6e6655',side:THREE.DoubleSide});
  const landforms=[...WORLD_LANDFORMS,
    {id:'palace-terrace',top:25,bottom:3.4,outline:PALACE_TERRACE},
    {id:'blessed-terrace',top:16,bottom:3.4,outline:BLESSED_TERRACE}];
  const geometry=positions=>{const result=new THREE.BufferGeometry();result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));result.computeVertexNormals();return result;};
  for(const landform of landforms){
    const shape=new THREE.Shape();landform.outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
    for(const outline of landform.holes||[]){const hole=new THREE.Path();outline.forEach(([x,z],i)=>i?hole.lineTo(x,-z):hole.moveTo(x,-z));hole.closePath();shape.holes.push(hole);}
    const surfaceGeometry=new THREE.ShapeGeometry(shape);surfaceGeometry.rotateX(-Math.PI/2);
    const surface=new THREE.Mesh(surfaceGeometry,ground);surface.name=landform.id;surface.position.y=landform.top;surface.renderOrder=-4;country.add(surface);
    const wall=(outline,top,bottom,topScale,bottomScale,order,name,reverse=false)=>{
      const positions=[];
      outline.forEach(([x,z],i)=>{
        const [nx,nz]=outline[(i+1)%outline.length],a=[x*topScale,top,z*topScale],b=[nx*topScale,top,nz*topScale],c=[x*bottomScale,bottom,z*bottomScale],d=[nx*bottomScale,bottom,nz*bottomScale];
        positions.push(...a,...(reverse?c:b),...(reverse?b:c),...b,...(reverse?c:d),...(reverse?d:c));
      });
      const mesh=new THREE.Mesh(geometry(positions),reverse?new THREE.MeshBasicMaterial({color:'#45413b',side:THREE.FrontSide}):ground);
      mesh.name=landform.id+'-'+name;mesh.renderOrder=order;country.add(mesh);
    };
    if(landform.waterline){
      const {y,upperOrder,lowerOrder}=landform.waterline,split=1-.01*(landform.top-y)/(landform.top-landform.bottom);
      wall(landform.outline,landform.top,y,1,split,upperOrder,'upper-wall');wall(landform.outline,y,landform.bottom,split,.99,lowerOrder,'submerged-wall');
    }else wall(landform.outline,landform.top,landform.bottom,1,.99,-5,'wall');
    if(landform.holeBottom!==null)for(const hole of landform.holes||[])wall(hole,landform.top,landform.holeBottom??-68.6,1,.99,-8.2,'inner-wall',true);
  }
  // Use production relief geometry, including approach-road decks. A stage
  // floating above, intersecting or hiding an existing road must be detectable.
  const mat=(color,options={})=>new THREE.MeshBasicMaterial({color,...options});
  const mesh=(parent,geometry,material,x=0,y=0,z=0)=>{const result=new THREE.Mesh(geometry,material);result.position.set(x,y,z);parent.add(result);return result;};
  const box=(parent,w,h,d,material,x=0,y=0,z=0)=>mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
  const stone=(parent,size,material,x=0,y=0,z=0,scale=[1,1,1])=>{const result=mesh(parent,new THREE.IcosahedronGeometry(size,0),material,x,y,z);result.scale.set(...scale);return result;};
  createWorldRelief({world:country,roads:country,mesh,box,stone,mat,M:{rock:ground,stone:ground},occluders:[]});
  const modules=[
    createSovereignArchitecture({parent:scene,webgl:false}),
    createMemoryEnvironments({parent:scene,webgl:false}),
    createBoundaryEnvironments({parent:scene,webgl:false}),
    createRoyalExpansionEnvironments({parent:scene,webgl:false}),
    createStoryExpansionEnvironments({parent:scene,webgl:false}),
    createRegionalDetails({parent:scene,webgl:false}),
  ];
  const heroes=createHeroMythScenes({parent:scene,webgl:false});modules.push(heroes);
  const update=time=>{modules.forEach(module=>module.update?.(time));scene.updateMatrixWorld(true);};update(0);
  return {scene,heroes,update,dispose(){
    // Some retained architecture intentionally exposes no disposal helper.
    const resources=new Set();scene.traverse(object=>{if(object.geometry)resources.add(object.geometry);for(const material of[].concat(object.material||[]))resources.add(material);});
    resources.forEach(resource=>resource.dispose());scene.clear();
  }};
}

const actorNames={
  'odysseus-nekyia':['Nekyia-Odysseus','Nekyia-Tiresias'],
  'hermes-procession':['Procession-Hermes',...Array.from({length:6},(_,i)=>'Procession-shade-'+i)],
  'heracles-cerberus':['Labour-Heracles','Labour-Cerberus'],
  'chair-forgetfulness':['Seats-Theseus','Seats-Pirithous','Seats-Heracles'],
};
function probesFor(actor){
  if(actor.name==='Labour-Cerberus')return [
    ...Array.from({length:3},(_,i)=>({part:'head-'+i,point:actor.getObjectByName('Cerberus-story-head-'+i).localToWorld(new THREE.Vector3(0,0,.12))})),
    {part:'body',point:actor.getObjectByName('Cerberus-story-body').getWorldPosition(new THREE.Vector3())},
  ];
  return [
    {part:'head',point:actor.getObjectByName(actor.name+'-head').getWorldPosition(new THREE.Vector3())},
    {part:'body',point:actor.getObjectByName(actor.name+'-torso').localToWorld(new THREE.Vector3(0,.25,0))},
  ];
}
function belongsToSubject(object,actor,part,scene){
  if(descendant(object,actor))return true;
  // These narrow serpents intentionally cross their own prisoner's torso.
  // They are part of that subject, while heads, other actors and scenery still
  // receive the strict unobstructed check. Never whitelist the entire stage.
  const binding=part==='body'&&({'Seats-Theseus':'Theseus-story-bindings','Seats-Pirithous':'Pirithous-story-bindings'})[actor.name];
  return !!binding&&descendant(object,scene.getObjectByName(binding));
}
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function covers(face,point){
  if(!face.v1)return false;
  const vertices=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen],sides=vertices.map((vertex,i)=>cross(vertex,vertices[(i+1)%3],point));
  return sides.every(value=>value>=-1e-8)||sides.every(value=>value<=1e-8);
}
const objectName=object=>{
  for(let current=object;current;current=current.parent)if(current.name)return current.name;
  return 'unnamed geometry';
};

test('authored hero envelopes contain complete articulated loops and actual figures remain clear of FA/EN HUDs',()=>{
  const scene=new THREE.Scene(),heroes=createHeroMythScenes({parent:scene,webgl:false});
  const failures=[],minimumHeights=new Map();
  try{
    for(const episode of HERO_MYTH_EPISODES){
      const actors=actorNames[episode.id].map(name=>scene.getObjectByName(name));
      for(let time=0;time<cycle(episode.id);time+=.5){
        heroes.seekTime(episode.id,time);scene.updateMatrixWorld(true);
        for(const [shotIndex,shot]of episode.shots.entries()){
          const envelope=new THREE.Box3(new THREE.Vector3(...shot.bounds[0]),new THREE.Vector3(...shot.bounds[1]));
          for(const actor of actors){
            const bounds=new THREE.Box3().setFromObject(actor,true);
            if(!envelope.containsBox(bounds))failures.push(`${episode.id}/${shot.id} t=${time}: envelope excludes ${actor.name}`);
          }
        }
      }
      // Camera/HUD clearance uses real models at the chosen beat and through
      // the rest of the loop, not just the declared framing box.
      for(const [shotIndex,shot]of episode.shots.entries())for(const [width,height]of viewports)for(const language of languages){
        const {camera}=cameraFor(episode.id,shotIndex,width,height,language),hud=mythHudRects(width,height,language);
        for(const time of[1,4,8,12,16,20,24]){
          heroes.seekTime(episode.id,time);scene.updateMatrixWorld(true);
          for(const actor of actors){
            const rect=projectedRect(new THREE.Box3().setFromObject(actor,true),camera,width,height);
            const label=`${episode.id}/${shot.id} ${width}x${height}/${language} t=${time} ${actor.name}`;
            if(rect.depth.some(z=>z<=-1||z>=1)||rect.left<=0||rect.right>=width||rect.top<=0||rect.bottom>=height||hud.some(panel=>overlaps(rect,panel)))failures.push(label+': real actor intersects the HUD or viewport');
            const minimum=actor.name.startsWith('Procession-shade-')?10:18;
            if(rect.bottom-rect.top<minimum)failures.push(label+`: actor height ${(rect.bottom-rect.top).toFixed(1)}px is below ${minimum}px`);
            minimumHeights.set(width,Math.min(minimumHeights.get(width)??Infinity,rect.bottom-rect.top));
          }
        }
      }
    }
    assert.equal(failures.length,0,failures.slice(0,16).join('\n')+`\n${failures.length} total clearance failures`);
    assert.equal(minimumHeights.size,3);
  }finally{heroes.dispose();}
});

test('all twelve hero shots retain physical and SVG visibility inside the complete host environments',()=>{
  const environment=integratedScene(),{scene,heroes}=environment,failures=[];
  try{
    for(const episode of HERO_MYTH_EPISODES)for(const[shotIndex,shot]of episode.shots.entries())for(const [width,height]of viewports)for(const language of languages){
      const {camera}=cameraFor(episode.id,shotIndex,width,height,language);
      for(const time of[HERO_MYTH_CUES[episode.id][shotIndex],HERO_MYTH_CUES[episode.id][shotIndex]+2]){
        environment.update(time);heroes.seekTime(episode.id,time);scene.updateMatrixWorld(true);
        const elements=new Projector().projectScene(scene,camera,true,true).elements;
        for(const actorName of actorNames[episode.id]){
          const actor=scene.getObjectByName(actorName);
          for(const{part,point}of probesFor(actor)){
            const label=`${episode.id}/${shot.id} ${width}x${height}/${language} t=${time} ${actorName}/${part}`;
            const ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize());
            const hit=ray.intersectObject(scene,true).find(hit=>visible(hit.object));
            if(!belongsToSubject(hit?.object,actor,part,scene))failures.push(label+`: physical foreground is ${objectName(hit?.object)}`);
            const projected=point.clone().project(camera),face=elements.filter(face=>covers(face,projected)).at(-1);
            const painted=scene.getObjectById(face?.id);
            if(!belongsToSubject(painted,actor,part,scene))failures.push(label+`: SVG foreground is ${objectName(painted)}`);
          }
        }
      }
    }
    const distinct=[...new Set(failures.map(failure=>failure.replace(/ \d+x\d+\/(fa|en) t=[\d.]+ /,' ')))];
    assert.equal(failures.length,0,distinct.slice(0,28).join('\n')+`\n${failures.length} total visibility failures`);
  }finally{environment.dispose();}
});

test('time scrubbing a hero narrative holds the selected pose without restarting another story',()=>{
  const heroes=createHeroMythScenes({parent:new THREE.Group(),webgl:false});
  const state=root=>{const data=[];root.traverse(object=>data.push([object.name,...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray()]));return data;};
  try{
    heroes.update(100);const other=state(heroes.motionRoots[0]);
    assert.equal(heroes.seekTime('heracles-cerberus',8.5),true);
    const selected=state(heroes.motionRoots[2]);heroes.update(100);
    assert.deepEqual(state(heroes.motionRoots[2]),selected);assert.deepEqual(state(heroes.motionRoots[0]),other);
    for(const invalid of[-1,NaN,Infinity,'8'])assert.equal(heroes.seekTime('heracles-cerberus',invalid),false);
    assert.equal(heroes.seekTime('absent-story',3),false);assert.deepEqual(state(heroes.motionRoots[2]),selected);
    heroes.update(101);assert.notDeepEqual(state(heroes.motionRoots[2]),selected);
  }finally{heroes.dispose();}
  assert.equal(heroes.seekTime('heracles-cerberus',8.5),false);
});

test('public replay paints every opening hero at paused time zero while later loop resets still fade',()=>{
  const myths=createMythScenes({parent:new THREE.Group(),webgl:false});let elapsed=107.25;
  const opacities=name=>{
    const values=[];myths.root.getObjectByName(name).traverse(object=>{if(object.isMesh&&visible(object))values.push(object.material.opacity);});return values;
  };
  try{
    for(const episode of HERO_MYTH_EPISODES){
      myths.update(elapsed);assert.equal(myths.replay(episode.id),true);
      const count=name=>{let count=0;myths.root.getObjectByName(name).traverse(object=>{if(object.isMesh)count++;});return count;};
      for(const heldTime of[elapsed,elapsed,elapsed+.325]){
        myths.update(heldTime);
        for(const name of actorNames[episode.id]){
          const painted=opacities(name);
          assert.equal(painted.length,count(name),`${episode.id}: ${name} must appear when replay is paused, and remain visible when resumed`);
          assert.ok(painted.every(opacity=>opacity>=.5),`${episode.id}: ${name} needs a readable opening opacity`);
        }
      }
      const fadingName=episode.id==='odysseus-nekyia'?'Nekyia-Tiresias':actorNames[episode.id][0];
      for(const offset of[cycle(episode.id)-.01,cycle(episode.id)+.01]){
        myths.update(elapsed+offset);
        const object=myths.root.getObjectByName(fadingName),values=[];object.traverse(child=>{if(child.isMesh)values.push(child.material.opacity);});
        assert.ok(values.every(opacity=>opacity<.04),episode.id+': retain the finite loop fade at the reset');
      }
      elapsed+=cycle(episode.id)+1;
    }
  }finally{myths.dispose();}
});
