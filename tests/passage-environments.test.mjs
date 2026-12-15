import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { WORLD_BOUNDS, REGIONS } from '../src/world-layout.js';
import { WORLD_LEVELS, WORLD_PORTALS, WORLD_PASSAGES, WORLD_THRESHOLDS, SURFACE_PRECINCTS, TARTARUS_PASSAGE_STEPS,
  getPortal, getPassagePath, samplePassage, passageOverview, passageSurfaceView, tartarusCheckpointLocation, tunnelCheckpointLocation, tartarusTreadHeight } from '../src/world-passages.js';
import { createPassageEnvironments } from '../src/passage-environments.js';
import { createDepthsEnvironments } from '../src/depths-environments.js';

const visibleMeshes=root=>{
  const result=[];root.traverse(o=>{if(!o.isMesh)return;let current=o;while(current){if(!current.visible)return;current=current.parent;}result.push(o);});return result;
};
const ray=(origin,direction,meshes,far=Infinity)=>new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction).normalize(),0,far).intersectObjects(meshes,false)[0];
const close=(a,b,tolerance=2e-5)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} differs from ${b}`);

test('five passages have sourced, distinct level endpoints and exactly two geographical surface mouths',()=>{
  const knowledge=JSON.parse(readFileSync(new URL('../src/mythology/knowledge.json',import.meta.url),'utf8'));
  const sources=new Set(knowledge.sources.map(s=>s.id)),regions=new Set(Object.keys(REGIONS)),levels=new Set(WORLD_LEVELS.map(l=>l.id));
  assert.equal(WORLD_PASSAGES.length,5);
  assert.deepEqual(WORLD_PORTALS.filter(p=>p.levelId==='surface').map(p=>p.regionId).sort(),['avernus','taenarum']);
  assert.equal(new Set(WORLD_PORTALS.map(p=>p.id)).size,WORLD_PORTALS.length);
  for(const p of WORLD_PORTALS){assert.ok(regions.has(p.regionId));assert.ok(levels.has(p.levelId));assert.ok(p.title.fa&&p.title.en);}
  for(const p of WORLD_PASSAGES){
    const from=getPortal(p.from),to=getPortal(p.to);assert.ok(from&&to);assert.notEqual(from.levelId,to.levelId);
    assert.deepEqual(p.levels,[from.levelId,to.levelId]);assert.ok(p.title.fa&&p.title.en&&p.notes.fa&&p.notes.en);
    assert.deepEqual(p.sourcePassages.map(s=>s.id),p.sources);for(const s of p.sources)assert.ok(sources.has(s),s);
    assert.equal(p.checkpoints[0].progress,0);assert.equal(p.checkpoints.at(-1).progress,1);
    for(let i=1;i<p.checkpoints.length;i++)assert.ok(p.checkpoints[i].progress>p.checkpoints[i-1].progress);
    assert.ok(p.checkpoints.every(c=>c.id&&c.title.fa&&c.title.en));
    assert.ok(getPassagePath(p.id).length>150,'these are continuous journeys, not adjacent teleport markers');
  }
  assert.equal(WORLD_PASSAGES.find(p=>p.id==='psyche-katabasis').from,'taenarum-surface');
  assert.equal(WORLD_PASSAGES.find(p=>p.id==='orpheus-return').to,'taenarum-surface');
  for(const gate of WORLD_THRESHOLDS){assert.equal(gate.kind,'literary-threshold');assert.ok(!gate.to);assert.ok(gate.sources.every(s=>sources.has(s)));}
});

test('passage sampling preserves endpoint floors, finite reverse poses and the existing world envelope',()=>{
  for(const p of WORLD_PASSAGES){
    const from=getPortal(p.from),to=getPortal(p.to);
    samplePassage(p.id,0).floor.forEach((v,k)=>close(v,from.position[k]));
    samplePassage(p.id,1).floor.forEach((v,k)=>close(v,to.position[k]));
    for(let i=0;i<=200;i++){
      const sample=samplePassage(p.id,i/200),back=samplePassage(p.id,1-i/200,{reverse:true});
      for(const key of['floor','position','target','direction'])assert.ok(sample[key].every(Number.isFinite));
      for(let k=0;k<3;k++)close(sample.position[k],back.position[k]);
      close(sample.position[1]-sample.floor[1],1.7);
      assert.ok(sample.floor[0]>=WORLD_BOUNDS.minX&&sample.floor[0]<=WORLD_BOUNDS.maxX);
      assert.ok(sample.floor[2]>=WORLD_BOUNDS.minZ&&sample.floor[2]<=WORLD_BOUNDS.maxZ);
      assert.ok(sample.floor[1]>=WORLD_BOUNDS.minY&&sample.floor[1]+6<WORLD_BOUNDS.maxY);
    }
  }
  assert.equal(samplePassage('not-a-passage',.5),null);
  assert.equal(getPortal('not-a-mouth'),null);
  const rim=passageSurfaceView('tartarus-descent');assert.ok(rim.target[0]>90&&rim.target[0]<120,'Tartarus cannot show the Taenarum surface precinct');
});

for(const webgl of[true,false])test(`${webgl?'WebGL':'SVG'}: camera and human-scale traveller have continuous native support and an open interior in both directions`,()=>{
  const scene=new THREE.Scene(),environment=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const p of WORLD_PASSAGES){
      environment.setLayer('interior',p.id);scene.updateMatrixWorld(true);const meshes=visibleMeshes(environment.root);
      for(let i=0;i<=400;i++){
        const s=samplePassage(p.id,i/400),floor=ray([s.floor[0],s.floor[1]+.3,s.floor[2]],[0,-1,0],meshes,.7);
        assert.ok(floor,`${p.id} sample ${i}: unsupported camera`);close(floor.point.y,s.floor[1]);
        assert.ok(floor.face.normal.clone().transformDirection(floor.object.matrixWorld).y>.5);
        for(const reverse of[false,true]){
          const pose=samplePassage(p.id,i/400,{reverse}),direction=pose.target.map((v,k)=>v-pose.position[k]);
          const blocker=ray(pose.position,direction,meshes,2.4);
          assert.ok(!blocker,`${p.id} sample ${i} reverse=${reverse}: closed interior at ${blocker?.object.name}`);
          assert.ok(!ray(pose.position,[0,1,0],meshes,.35),`${p.id}: ceiling intersects the traveller’s head`);
          for(const axis of[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]])assert.ok(!ray(pose.position,axis,meshes,.25),`${p.id}: body intersects a solid`);
        }
      }
    }
  }finally{environment.dispose();}
});

test('section Tartarus reuses all 130 physical tread heights from the retained environment',()=>{
  const oldScene=new THREE.Scene(),newScene=new THREE.Scene();
  const retained=createDepthsEnvironments({parent:oldScene,webgl:false}),passages=createPassageEnvironments({parent:newScene,webgl:false});
  try{
    passages.setLayer('section','tartarus-descent');passages.setProgress('tartarus-descent',0,{visible:false});
    oldScene.updateMatrixWorld(true);newScene.updateMatrixWorld(true);
    // Compare the actual stair/threshold batches. The exterior's rear scenic
    // terraces are intentionally cut away in this traversable section; those
    // broad slabs are not additional stair treads.
    const oldMeshes=visibleMeshes(retained.root.getObjectByName('tartarus-descent')).filter(o=>[-8.08,0].includes(o.renderOrder)),newMeshes=visibleMeshes(passages.root);
    assert.equal(TARTARUS_PASSAGE_STEPS.length,130);
    for(const step of TARTARUS_PASSAGE_STEPS){
      for(const lateral of[-1,0,1]){
        const c=Math.cos(step.rotationY),sn=Math.sin(step.rotationY),point=[step.position[0]+c*lateral,step.position[1]+.15,step.position[2]-sn*lateral];
        const old=ray(point,[0,-1,0],oldMeshes,.7),current=ray(point,[0,-1,0],newMeshes,.7);
        assert.ok(old&&current,`missing actual tread ${step.index}`);close(old.point.y,current.point.y);
      }
    }
  }finally{retained.dispose();passages.dispose();}
});

test('interior mode has a continuous native vaulted ceiling while section mode exposes the same floor',()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl:false});
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      env.setLayer('interior',route.id);const meshes=visibleMeshes(env.root);
      for(let i=1;i<100;i++){
        const pose=samplePassage(route.id,i/100),roof=ray(pose.position,[0,1,0],meshes,7);
        assert.ok(roof,`${route.id}: uncovered interior at ${i}%`);
        assert.ok(['vault','rib'].includes(roof.object.userData.passageRole),`${route.id}: unexpected solid above the camera`);
        assert.ok(roof.distance>1.9,`${route.id}: a roof intrudes into the human-scale clearance`);
      }
      const shell=env.root.getObjectByName(route.id+'-covered-interior');assert.ok(shell.visible);
      env.setLayer('section',route.id);assert.equal(shell.visible,false);
      assert.ok(env.root.getObjectByName(route.id+'-floor').visible,'section must preserve its physical floor');
    }
  }finally{env.dispose();}
});

test('new geometry stays hidden by default, switches complete contexts, pauses and disposes without a second clock',()=>{
  const parent=new THREE.Group(),environment=createPassageEnvironments({parent,webgl:false});
  const info=environment.getInfo();assert.equal(environment.root.visible,false);assert.equal(info.passages,5);assert.equal(info.surfacePrecincts,2);
  assert.ok(info.staticMeshes<115&&info.staticTriangles<85000,`bounded batched geometry: ${info.staticMeshes} meshes, ${info.staticTriangles} triangles`);assert.ok(info.movingTriangles<150);
  environment.root.traverse(o=>{if(o.isMesh){assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));assert.equal(o.material.side,THREE.FrontSide);}});
  environment.setLayer('surface','avernus-descent');
  assert.ok(environment.root.getObjectByName('avernus-surface-precinct').visible);
  assert.equal(environment.root.getObjectByName('taenarum-surface-precinct').visible,false);
  environment.setLayer('surface','tartarus-descent');
  assert.equal(environment.root.getObjectByName('taenarum-surface-precinct').visible,false);
  assert.ok(environment.root.getObjectByName('tartarus-descent-rim-context').visible);
  environment.setLayer('section','psyche-katabasis');environment.setProgress('psyche-katabasis',.52);
  const marker=environment.root.getObjectByName('passage-human-scale-traveller'),pose=samplePassage('psyche-katabasis',.52);
  marker.position.toArray().forEach((v,k)=>close(v,pose.floor[k]));
  const box=new THREE.Box3().setFromObject(marker);close(box.max.y-box.min.y,1.7,1e-6);
  environment.update(8,1,true);environment.update(90,1,false);assert.equal(environment.getInfo().clock,8);
  environment.setLayer('interior','psyche-katabasis');assert.equal(environment.motionRoots[0].visible,false);
  environment.setLayer('underworld');assert.equal(visibleMeshes(environment.root).length,0);
  let disposedGeometry=0;environment.root.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>disposedGeometry++);});
  environment.dispose();assert.equal(parent.children.length,0);assert.ok(disposedGeometry>0);const n=disposedGeometry;
  environment.dispose();environment.update(100);assert.equal(disposedGeometry,n);assert.equal(environment.getInfo().disposed,true);
});

const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
const covers=(face,point)=>{
  if(!face.v1)return false;const v=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen],s=v.map((a,i)=>cross(a,v[(i+1)%3],point));
  return s.every(n=>n>=-1e-9)||s.every(n=>n<=1e-9);
};
test('SVG interior projection keeps the physically exposed floor above buried supports and hidden underside faces',()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl:false});
  const failures=[];let checked=0;
  try{
    for(const route of WORLD_PASSAGES)for(const progress of[.18,.32,.34,.5,.82])for(const aspect of[1.6,390/844]){
      env.setLayer('interior',route.id);const meshes=visibleMeshes(env.root),sample=samplePassage(route.id,progress);
      const camera=new THREE.PerspectiveCamera(aspect<1?60:43,aspect,.2,2800);camera.position.set(...sample.position);camera.lookAt(...sample.target);camera.updateMatrixWorld(true);
      const faces=new Projector().projectScene(scene,camera,true,true).elements;
      const length=getPassagePath(route.id).length;
      for(const ahead of[5,7,9,12,24,36])for(const lateral of[-1,0,1]){
        const next=samplePassage(route.id,Math.min(1,progress+ahead/length)),n=new THREE.Vector3(next.direction[2],0,-next.direction[0]).normalize();
        const origin=new THREE.Vector3(...next.floor).addScaledVector(n,lateral);origin.y+=.5;
        const top=ray(origin.toArray(),[0,-1,0],meshes,1);if(!top||top.object.userData.passageRole!=='floor')continue;
        const point=top.point.clone().project(camera);if(Math.abs(point.x)>.94||Math.abs(point.y)>.94||point.z>=1||point.z<=-1)continue;
        const physical=ray(camera.position.toArray(),top.point.clone().sub(camera.position).toArray(),meshes);
        if(!physical||physical.point.distanceTo(top.point)>.001)continue;
        checked++;const painted=faces.filter(face=>covers(face,point)).at(-1),normal=top.face.normal.clone().transformDirection(top.object.matrixWorld);
        if(!painted||painted.id!==top.object.id||painted.normalModel.dot(normal)<.99)failures.push({id:route.id,progress,aspect,ahead,lateral,physical:top.object.name,painted:painted?.id});
      }
    }
    assert.ok(checked>100,`must exercise visible interior floors, checked ${checked}`);
    assert.equal(failures.length,0,JSON.stringify(failures.slice(0,8)));
  }finally{env.dispose();}
});

test('Orpheus interior bend keeps its visible floor opaque without painting through nearer walls',()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl:false});
  try{
    env.setLayer('section','orpheus-return');
    const deck=env.root.getObjectByName('orpheus-return-floor'),sectionOrders=new Map();
    deck.traverse(o=>{if(o.isMesh)sectionOrders.set(o,o.renderOrder);});
    const geometries=[...sectionOrders.keys()].map(o=>o.geometry);
    env.setLayer('interior','orpheus-return');
    const meshes=visibleMeshes(env.root),pose=samplePassage('orpheus-return',.34);
    const camera=new THREE.PerspectiveCamera(60,390/844,.2,2800);
    camera.position.set(...pose.position);camera.lookAt(...pose.target);
    // Observed 390x844 portrait capture: the passage card leaves the subject
    // frame above it. The defect is the distant bend, not a missing near floor.
    camera.setViewOffset(390,844,0,200,390,844);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
    const samples=[],raycaster=new THREE.Raycaster();
    for(let y=230;y<=330;y+=5)for(let x=120;x<=320;x+=10){
      const screen=new THREE.Vector2(x/390*2-1,1-y/844*2);raycaster.setFromCamera(screen,camera);
      const physical=raycaster.intersectObjects(meshes,false)[0];
      if(physical)samples.push({screen,physical});
    }
    const assess=()=>{
      const faces=new Projector().projectScene(scene,camera,true,true).elements;
      let floor=0,wrongFloor=0,nearerWalls=0,paintedThroughWall=0;
      for(const {screen,physical}of samples){
        const painted=faces.findLast(face=>covers(face,screen));
        if(physical.object.userData.passageRole==='floor'){
          floor++;if(!painted||painted.id!==physical.object.id)wrongFloor++;
        }else{
          nearerWalls++;if(painted&&sectionOrders.has(meshes.find(o=>o.id===painted.id)))paintedThroughWall++;
        }
      }
      return {floor,wrongFloor,nearerWalls,paintedThroughWall};
    };
    // Reproduce the previous public section layer leaking into the interior.
    for(const [mesh,order]of sectionOrders)mesh.renderOrder=order;
    const before=assess();assert.ok(before.wrongFloor>50,JSON.stringify(before));
    env.setLayer('interior','orpheus-return');const after=assess();
    assert.ok(after.floor>150&&after.nearerWalls>40,JSON.stringify(after));
    assert.equal(after.wrongFloor,0,JSON.stringify(after));
    assert.equal(after.paintedThroughWall,0,JSON.stringify(after));
    env.setLayer('section','orpheus-return');
    for(const [mesh,order]of sectionOrders)assert.equal(mesh.renderOrder,order,'cutaway layering is restored');
    assert.deepEqual([...sectionOrders.keys()].map(o=>o.geometry),geometries,'the supported native deck is unchanged');
  }finally{env.dispose();}
});

test('section and surface framing include the native active geometry on desktop and portrait',()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl:false});
  try{
    for(const route of WORLD_PASSAGES)for(const mode of['section','surface'])for(const aspect of[1.6,390/844,320/740]){
      env.setLayer(mode,route.id);env.setProgress(route.id,.5,{visible:false});
      const view=mode==='surface'?passageSurfaceView(route.id,aspect):passageOverview(route.id,aspect);
      const camera=new THREE.PerspectiveCamera(aspect<1?60:43,aspect,.2,2800);camera.position.set(...view.position);camera.lookAt(...view.target);camera.updateMatrixWorld(true);
      // Root performs its own reserved-HUD fit with these bounds. Their
      // completeness is the contract; a centre point alone is not a fit test.
      const bounds=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
      const outside=[];
      for(const mesh of visibleMeshes(env.root)){
        const position=mesh.geometry.attributes.position;
        for(let i=0;i<position.count;i++){
          const p=new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
          if(!bounds.clone().expandByScalar(.03).containsPoint(p)){outside.push({name:mesh.name,point:p.toArray()});break;}
        }
      }
      assert.deepEqual(outside,[],`${route.id} ${mode}: framing bounds exclude native geometry`);
    }
  }finally{env.dispose();}
});

 
// GEO-04-T: test both adjacent segments of the actual batched geometry.
// Checking just the union of vertices could miss a gap: the next segment
// already has the correct start vertex even if the previous end misses it.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: all covered tunnel wall, cap and foundation joints share their native endpoint vertices`,()=>{
  const parent=new THREE.Group(),env=createPassageEnvironments({parent,webgl});
  const epsilon=8e-5; let joints=0,curved=0;
  const roleMesh=(group,role)=>{
    const matches=group.children.filter(o=>o.isMesh&&o.userData.passageRole===role);
    assert.equal(matches.length,1,group.name+' '+role);
    return matches[0].geometry.getAttribute('position');
  };
  const hasVertex=(attr,start,count,point)=>{
    for(let i=start;i<start+count;i++){
      if(Math.hypot(attr.getX(i)-point[0],attr.getY(i)-point[1],attr.getZ(i)-point[2])<epsilon)return true;
    }
    return false;
  };
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      const {sections}=getPassagePath(route.id),segments=sections.length-1;
      const cutaway=env.root.getObjectByName(route.id+'-cutaway'),interior=env.root.getObjectByName(route.id+'-covered-interior');
      const wall=roleMesh(cutaway,'wall'),support=roleMesh(cutaway,'support'),cap=roleMesh(cutaway,'cut-edge'),near=roleMesh(interior,'wall');
      const parapet=roleMesh(cutaway,'parapet-cap');
      // GEO-04-CUT splits the near wall's six top vertices into a
      // section-only mesh. Retain the old combined 36-vertex contract
      // and check the exact count of each new partition independently.
      for(const [attr,stride,ends] of [[wall,30,24],[parapet,6,12],[cap,12,0],[near,18,24]])assert.equal(attr.count,segments*stride+ends,route.id+' retained triangle count plus portal ends');
      // The combined support buffer has the unchanged foundation prefix,
      // followed by the underside (12 vertices/segment and two end quads).
      const foundationVertices=segments*36;
      assert.equal(support.count,foundationVertices+segments*12+12+48,route.id+' combined support vertex count including foundation ends');
      const soffitStart=segment=>foundationVertices+segment*12+(segment===0?0:6);
      const lower=(p,n,d)=>p.map((v,k)=>v+n[k]*d-(k===1?.35:0));
      for(let segment=0;segment<segments;segment++){
        for(const s of [sections[segment],sections[segment+1]]){
          for(const point of [lower(s.left,s.normal,.50),lower(s.center,s.normal,0),lower(s.right,s.normal,-.50)]){
            assert.ok(hasVertex(support,soffitStart(segment),12,point),route.id+' underside endpoint '+segment);
          }
        }
      }
      for(const [s,start] of [[sections[0],foundationVertices+12],[sections[segments],support.count-48-6]]){
        for(const [edge,d] of [[s.left,.50],[s.right,-.50]]){
          const top=edge.map((v,k)=>v+s.normal[k]*d);
          for(const point of [top,lower(edge,s.normal,d)])assert.ok(hasVertex(support,start,6,point),route.id+' underside end cap');
        }
      }
      assert.equal(wall.count+parapet.count-36,segments*36,route.id+' combined original longitudinal wall vertex count');
      for(let i=1;i<sections.length-1;i++){
        const s=sections[i],previous=sections[i-1];
        if(Math.hypot(...s.normal.map((v,k)=>v-previous.normal[k]))*.45>.001)curved++;
        joints++;
        for(const [side,index] of [[-1,0],[1,1]]){
          const edge=side>0?s.left:s.right,h=side>0?3.35:.85;
          const point=(distance,dy)=>edge.map((v,k)=>v+s.normal[k]*side*distance+(k===1?dy:0));
          const check=(attr,stride,part,count,expected,label)=>{
            for(const segment of [i-1,i])assert.ok(hasVertex(attr,segment*stride+part,count,expected),
              route.id+' joint '+i+' side '+side+' segment '+segment+' '+label);
          };
          const wallStart=side<0?0:12,wallCount=side<0?12:18;
          for(const y of [0,h]){
            check(wall,30,wallStart,wallCount,point(.45,y),'outer wall');
            check(wall,30,wallStart,wallCount,point(0,y),'inner wall');
          }
          // Both segments must meet at each edge of the top quad; the
          // near top is separate but the far top is still in wall.
          for(const d of [0,.45]){
            if(side<0)check(parapet,6,0,6,point(d,h),'section-only parapet top');
            else check(wall,30,24,6,point(d,h),'far wall top');
          }
          for(const y of [-2.8,0])check(support,36,index*18,18,point(1.15,y),'outer foundation');
          for(const d of [.45,.64])check(cap,12,index*6,6,point(d,h+.015),'cut edge');
          if(side===-1)for(const y of [.85,3.35])check(near,18,0,18,point(.45,y),'covered near wall');
        }
      }
    }
    assert.equal(joints,867);assert.ok(curved>450,'exercise the real bends, not merely straight segments');
  }finally{env.dispose();}
});


for(const webgl of[true,false])test(`${webgl?'WebGL':'SVG'}: exposed cutaway masonry stays out of covered passage interiors`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      const root=env.root.getObjectByName('passage-'+route.id);
      const shell=env.root.getObjectByName(route.id+'-covered-interior');
      const sectionOnly=[];
      root.traverse(o=>{if(o.isMesh&&['cut-edge','parapet-cap'].includes(o.userData.passageRole))sectionOnly.push(o);});
      assert.deepEqual(sectionOnly.map(o=>o.userData.passageRole).sort(),['cut-edge','parapet-cap'],route.id);
      const cap=sectionOnly.find(o=>o.userData.passageRole==='parapet-cap');
      const geometry=cap.geometry,vertices=geometry.attributes.position.array;
      assert.equal(vertices.length/9,2*(getPassagePath(route.id).sections.length-1)+4,'one top quad per lower near-wall segment and two section-only spring end quads');
      env.setLayer('section',route.id);
      assert.ok(sectionOnly.every(o=>visibleMeshes(env.root).includes(o)),route.id+' section exposes both cut surfaces');
      assert.equal(shell.visible,false);
      env.setLayer('interior',route.id);
      assert.ok(sectionOnly.every(o=>!visibleMeshes(env.root).includes(o)),route.id+' interior excludes buried and artificial cuts');
      assert.equal(shell.visible,true);
      assert.ok(visibleMeshes(shell).some(o=>o.userData.passageRole==='wall'));
      assert.ok(visibleMeshes(shell).some(o=>o.userData.passageRole==='vault'));
      env.setLayer('section',route.id);
      assert.ok(sectionOnly.every(o=>visibleMeshes(env.root).includes(o)),route.id+' restores the cutaway');
      assert.equal(cap.geometry,geometry);
    }
  }finally{env.dispose();}
});


// GEO-04-RIB: a masonry rib must be a real, visible interior buttress,
// not a beam centred outside the inner wall and visible only at its edge.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: tunnel ribs expose a consistent pier face inside the native passage walls`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  let checked=0;
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      env.setLayer('interior',route.id);scene.updateMatrixWorld(true);
      const ribs=visibleMeshes(env.root).filter(o=>o.userData.passageRole==='rib');
      const path=getPassagePath(route.id),half=route.width/2;
      assert.ok(ribs.length>0,route.id+' must retain physical ribs');
      // The same eleven-unit stations as the native arch builder. Exclude
      // the portals themselves, where the adjoining landing owns the frame.
      for(let d=11;d<path.length-11;d+=11){
        const sample=samplePassage(route.id,d/path.length);
        const n=new THREE.Vector3(sample.direction[2],0,-sample.direction[0]).normalize();
        for(const side of [-1,1]){
          const hit=ray(sample.position,n.clone().multiplyScalar(side).toArray(),ribs,half+.5);
          assert.ok(hit,route.id+' missing rib face at '+d+' / '+side);
          // A .64 x .65 vertical pier centred at the inner wall plane
          // projects .32–.456 units into the corridor at arbitrary yaw.
          assert.ok(hit.distance>=half-.50&&hit.distance<=half-.28,
            route.id+' buried or overhanging rib at '+d+' / '+side+': '+hit.distance);
          checked++;
        }
      }
    }
    assert.ok(checked>60,'exercise the real stations on all four tunnels');
  }finally{env.dispose();}
});

 
// GEO-04-LAMP: the native bronze mounting must cross the inner wall plane,
// not merely look close to it from the camera.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: passage lamp brackets embed into the high wall in both views`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  let checked=0;
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      const path=getPassagePath(route.id);
      for(const mode of ['section','interior']){
        env.setLayer(mode,route.id);scene.updateMatrixWorld(true);
        const cutaway=env.root.getObjectByName(route.id+'-cutaway');
        const walls=visibleMeshes(cutaway).filter(o=>o.userData.passageRole==='wall');
        const brackets=visibleMeshes(cutaway).filter(o=>o.userData.passageRole==='light'&&o.material.color.getHexString()==='8c7651');
        const ribs=visibleMeshes(cutaway).filter(o=>o.userData.passageRole==='rib');
        const flames=visibleMeshes(cutaway).filter(o=>o.userData.passageRole==='light'&&o.material.isMeshBasicMaterial);
        assert.ok(walls.length&&brackets.length&&ribs.length&&flames.length,route.id+' retains wall, ribs, mounts and flames');
        for(let station=11;station<path.length;station+=11){
          const d=station-2.8;
          const sample=samplePassage(route.id,d/path.length);
          const i=path.distances.findIndex(value=>value>=d);
          const f=(d-path.distances[i-1])/(path.distances[i]-path.distances[i-1]);
          const edge=new THREE.Vector3(...path.sections[i-1].left).lerp(new THREE.Vector3(...path.sections[i].left),f);
          edge.y+=1.75;
          const origin=new THREE.Vector3(...sample.floor);origin.y+=1.75;
          const axis=edge.clone().sub(origin);axis.y=0;axis.normalize();
          const wall=ray(origin.toArray(),axis.toArray(),walls,route.width);
          const front=ray(origin.toArray(),axis.toArray(),brackets,route.width);
          assert.ok(wall&&front,route.id+' missing wall or bracket at '+d);
          close(wall.distance,edge.distanceTo(origin),1e-3);
          const projection=wall.distance-front.distance;
          assert.ok(projection>.48&&projection<.58,route.id+' bracket front '+projection);
          const outerOrigin=wall.point.clone().addScaledVector(axis,.4);
          const back=ray(outerOrigin.toArray(),axis.clone().negate().toArray(),brackets,.4);
          assert.ok(back,route.id+' floating bracket at '+d+' '+mode);
          const penetration=.4-back.distance;
          assert.ok(penetration>.08&&penetration<.18,route.id+' bracket wall penetration '+penetration);
          // The old co-located sconce buried its flame behind the rib.
          // Probe actual batched faces at the flame centre height, then
          // verify a physical seat on its unchanged bronze mounting.
          const eye=origin.clone();eye.y+=.22;
          const fire=ray(eye.toArray(),axis.toArray(),flames,route.width);
          const obstruction=ray(eye.toArray(),axis.toArray(),ribs,route.width);
          assert.ok(fire,route.id+' missing flame at '+station+' '+mode);
          assert.ok(!obstruction||obstruction.distance>fire.distance+.1,route.id+' rib occludes flame at '+station+' '+mode);
          const lamp=edge.clone().addScaledVector(axis,-.2);
          const top=ray([lamp.x,lamp.y+.5,lamp.z],[0,-1,0],brackets,.7);
          const base=ray([lamp.x,lamp.y-.25,lamp.z],[0,1,0],flames,.7);
          assert.ok(top&&base,route.id+' missing flame seat at '+station);
          assert.ok(top.point.y-base.point.y>.01&&top.point.y-base.point.y<.09,route.id+' floating or buried flame at '+station);
          checked++;
        }
      }
    }
    assert.ok(checked>100,'check real mounting stations across all four tunnels and both modes');
  }finally{env.dispose();}
});

// GEO-04-PSYCHE-LANDING-PROPS: inspect the actual batched box feet,
// not the nominal centreline or a source-string match.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: both Psyche arrival waymarks and resting bench stand on the native deck`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'psyche-katabasis');scene.updateMatrixWorld(true);
      const context=env.root.getObjectByName('psyche-katabasis-landing-context');
      const meshes=visibleMeshes(context),floor=meshes.filter(o=>o.userData.passageRole==='floor');
      const props=meshes.filter(o=>o.userData.passageRole==='landmark');
      assert.equal(floor.length,1);assert.equal(props.length,2);
      let checked=0;
      for(const mesh of props){
        const attr=mesh.geometry.getAttribute('position');
        const vertices=Array.from({length:attr.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld));
        const bottom=Math.min(...vertices.map(v=>v.y)),corners=new Map();
        for(const v of vertices)if(Math.abs(v.y-bottom)<1e-4)corners.set(v.toArray().map(n=>n.toFixed(4)).join(','),v);
        for(const v of corners.values()){
          const hit=ray([v.x,v.y+.25,v.z],[0,-1,0],floor,.5);
          assert.ok(hit,`${mode}: unsupported arrival prop foot at ${v.toArray()}`);
          close(hit.point.y,v.y,1e-4);
          checked++;
        }
      }
      assert.equal(checked,12,'both four-corner waymarks and four bench corners');
    }
  }finally{env.dispose();}
});


// GEO-04-TITAN-PRISON-CAPITALS: retain the physical support from the
// original prison court in the isolated section/interior passage model.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: prison lintel rests on both retained capitals and piers`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'tartarus-descent');scene.updateMatrixWorld(true);
      const context=env.root.getObjectByName('tartarus-descent-landing-context');
      const meshes=visibleMeshes(context);
      const masonry=meshes.filter(o=>o.userData.passageRole==='landmark');
      const floor=meshes.filter(o=>o.userData.passageRole==='floor');
      assert.ok(masonry.length&&floor.length);
      for(const x of [123.5,154.5]){
        // Probe inside all four corners of the original pier footprint.
        // Starting within the lintel below its top, a downwards ray can
        // only hit the upward face of the capital at the contact plane.
        for(const dx of [-2.15,2.15])for(const dz of [-2.65,2.65]){
          const px=x+dx,pz=-7+dz;
          const capital=ray([px,-30.1,pz],[0,-1,0],masonry,.2);
          assert.ok(capital,mode+' unsupported lintel at '+px+','+pz);
          close(capital.point.y,-30.2,1e-4);
          const pier=ray([px,-31.7,pz],[0,-1,0],masonry,.2);
          assert.ok(pier,mode+' missing pier under capital');
          close(pier.point.y,-31.8,1e-4);
          const deck=ray([px,-62.7,pz],[0,-1,0],floor,.2);
          assert.ok(deck,mode+' missing court below pier');
          close(deck.point.y,-62.8,1e-4);
        }
      }
      assert.equal(ray([139,-45,0],[0,0,-1],masonry,14),undefined,
        mode+' must preserve the open central gate');
    }
  }finally{env.dispose();}
});

// GEO-04-TARTARUS-RIM-SUPPORT: the isolated rim has no mainland to
// support the outer corners of its piers. Check physical native faces,
// including the capital/lintel join in the retained exterior model.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Tartarus rim piers have supported feet and seated capitals`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  const exteriorScene=new THREE.Scene(),exterior=createDepthsEnvironments({parent:exteriorScene,webgl});
  try{
    for(const mode of ['surface','section','interior']){
      env.setLayer(mode,'tartarus-descent');scene.updateMatrixWorld(true);
      const rim=env.root.getObjectByName('tartarus-descent-rim-context');
      const meshes=visibleMeshes(rim),floor=meshes.filter(o=>o.userData.passageRole==='floor');
      const masonry=meshes.filter(o=>o.userData.passageRole==='landmark');
      assert.ok(floor.length&&masonry.length);
      for(const z of [.8,9.2])for(const dx of [-1.05,1.05])for(const dz of [-1.05,1.05]){
        const x=100.6+dx,pz=z+dz;
        const base=ray([x,3.5,pz],[0,-1,0],floor,.2);
        assert.ok(base,mode+' unsupported rim pier at '+x+','+pz);
        close(base.point.y,pz>=1.75&&pz<=8.25?3.415:3.4,1e-4);
        const cap=ray([x,19.5,pz],[0,-1,0],masonry,.2);
        assert.ok(cap,mode+' missing capital under lintel');
        close(cap.point.y,19.4,1e-4);
        const pier=ray([x,18.5,pz],[0,-1,0],masonry,.2);
        assert.ok(pier,mode+' missing pier under capital');
        close(pier.point.y,18.4,1e-4);
      }
      const path=ray([97.4,3.6,5],[0,-1,0],floor,.4);
      assert.ok(path);close(path.point.y,3.415,1e-4);
      assert.equal(ray([97.4,5.115,5],[1,0,0],masonry,6),undefined,
        mode+' preserves the central gate opening');
    }
    exteriorScene.updateMatrixWorld(true);
    const original=visibleMeshes(exterior.root.getObjectByName('tartarus-descent'));
    for(const z of [.8,9.2])for(const dx of [-1.05,1.05])for(const dz of [-1.05,1.05]){
      const cap=ray([100.6+dx,19.5,z+dz],[0,-1,0],original,.2);
      assert.ok(cap,'retained exterior capital must reach the lintel');
      close(cap.point.y,19.4,1e-4);
    }
  }finally{env.dispose();exterior.dispose();}
});


// GEO-04-TARTARUS-WAYMARK-SUPPORT: the generic offset was wider than
// the exposed stair, unlike the supported side of the enclosed tunnels.
test('Tartarus waymark feet sit on the authored tread or landing at all four corners',()=>{
  const passage=WORLD_PASSAGES.find(p=>p.id==='tartarus-descent');
  for(const cp of passage.checkpoints){
    const [x,y,z]=tartarusCheckpointLocation(cp.progress);
    for(const dx of [-.15,.15])for(const dz of [-.15,.15])
      close(tartarusTreadHeight(x+dx,z+dz),y,1e-5);
    const pose=samplePassage(passage.id,cp.progress);
    assert.ok(Math.hypot(x-pose.floor[0],z-pose.floor[2])>=1,'leave the centreline free');
  }
});
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: actual Tartarus waymarks are supported in section and interior`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'tartarus-descent');scene.updateMatrixWorld(true);
      const meshes=visibleMeshes(env.root),floor=meshes.filter(o=>o.userData.passageRole==='floor'),marks=meshes.filter(o=>o.userData.passageRole==='waymark');
      for(const cp of WORLD_PASSAGES.find(p=>p.id==='tartarus-descent').checkpoints){
        const [x,y,z]=tartarusCheckpointLocation(cp.progress);
        for(const dx of [-.14,.14])for(const dz of [-.14,.14]){
          const hit=ray([x+dx,y+.1,z+dz],[0,-1,0],floor,.2);
          assert.ok(hit,mode+' unsupported '+cp.id);close(hit.point.y,y,1e-4);
        }
        const top=ray([x,y+1.4,z],[0,-1,0],marks,.2);
        assert.ok(top,mode+' missing actual marker '+cp.id);close(top.point.y,y+1.31,1e-4);
      }
    }
  }finally{env.dispose();}
});


// GEO-04-ORPHEUS-LANDING-SUPPORT: the isolated route must retain the
// regional gate's deck, not leave the side piers hanging beside the stair.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Orpheus gate rests on the retained upper landing with a continuous stair join`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'orpheus-return');scene.updateMatrixWorld(true);
      const context=env.root.getObjectByName('orpheus-return-landing-context');
      const meshes=visibleMeshes(context),floor=meshes.filter(o=>o.userData.passageRole==='floor');
      // The six stone treads and adjacent deck are one depth-ordered batch.
      assert.equal(floor.length,1,mode+' stair and landing share one mesh');
      assert.equal(floor[0].renderOrder,0,mode+' unified face-depth order');
      assert.equal(floor[0].geometry.attributes.position.count/3,84,'retain all seven complete stone boxes');
      const masonry=meshes.filter(o=>o.userData.passageRole==='landmark');
      const piers=masonry.filter(o=>o.material.color.getHexString()==='343630');
      assert.equal(piers.length,1,'both piers are batched together');
      const vertices=piers[0].geometry.getAttribute('position');
      let low=Infinity,high=-Infinity;
      for(let i=0;i<vertices.count;i++){
        const y=new THREE.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(piers[0].matrixWorld).y;
        low=Math.min(low,y);high=Math.max(high,y);
      }
      close(low,16.89,1e-4);close(high,31.6,1e-4);
      for(const x of [-143.4,-128.6])for(const dx of [-1.65,1.65])for(const dz of [-2.35,2.35]){
        const px=x+dx,pz=215+dz;
        const support=ray([px,17.1,pz],[0,-1,0],floor,.4);
        assert.ok(support,mode+' missing pier support at '+px+','+pz);
        close(support.point.y,low,1e-4);
        const crown=ray([px,31.7,pz],[0,-1,0],piers,.3);
        assert.ok(crown,mode+' missing pier beneath lintel');close(crown.point.y,31.6,1e-4);
      }
      // Sample either side of the rear edge of the last tread, not the
      // continuous passage floor which can hide a missing landing in a ray.
      for(const x of [-139.9,-136,-132.1])for(const z of [218.82,218.86]){
        const seam=ray([x,17.1,z],[0,-1,0],floor,.4);
        assert.ok(seam,mode+' broken stair/landing seam');close(seam.point.y,16.89,1e-4);
      }
      assert.equal(ray([-136,19.5,220],[0,0,-1],masonry,10),undefined,
        mode+' preserves the gate opening');
    }
  }finally{env.dispose();}
});

// GEO-04-CAVE-LANDING-FOOTINGS: exterior terrain is hidden in the
// isolated passage. The actual cave cheeks need a continuous foundation.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: both isolated cave landings support their cheeks without raising the walkable floor`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  const cases=[
    {id:'taenarum-descent',xs:[-328,-314],z:109,base:.2,crown:8.2,footTop:.57,deckBottom:.545,deckTop:.795,deckX:-325,deckZ:109},
    {id:'avernus-descent',xs:[-312,-298],z:-321,base:7,crown:15,footTop:7.02,deckBottom:6.96,deckTop:7.12,deckX:-309,deckZ:-322}
  ];
  try{
    for(const mode of ['section','interior'])for(const c of cases){
      env.setLayer(mode,c.id);scene.updateMatrixWorld(true);
      const context=env.root.getObjectByName(c.id+'-landing-context');
      const meshes=visibleMeshes(context),supports=meshes.filter(o=>o.userData.passageRole==='support');
      const cheeks=meshes.filter(o=>o.userData.passageRole==='landmark');
      const floors=meshes.filter(o=>o.userData.passageRole==='floor');
      assert.equal(supports.length,1,mode+' shared footing '+c.id);
      const bounds=new THREE.Box3().setFromObject(supports[0]);
      close(bounds.max.y,c.footTop,1e-4);
      assert.ok(bounds.max.y>c.deckBottom&&bounds.max.y<c.deckTop,'join the deck without covering it');
      assert.ok(bounds.min.y<c.base&&bounds.max.y>=c.base,'footing overlaps the cheek base');
      for(const x of c.xs)for(const dx of [-1.24,1.24])for(const dz of [-2.49,2.49]){
        const p=[x+dx,c.footTop+.2,c.z+dz];
        const hit=ray(p,[0,-1,0],supports,.3);
        assert.ok(hit,mode+' missing cheek support '+c.id);close(hit.point.y,c.footTop,1e-4);
        const top=ray([p[0],c.crown+.2,p[2]],[0,-1,0],cheeks,.3);
        assert.ok(top,mode+' missing cheek above footing '+c.id);close(top.point.y,c.crown,1e-4);
      }
      const deck=ray([c.deckX,c.deckTop+.02,c.deckZ],[0,-1,0],floors,.1);
      assert.ok(deck,mode+' missing retained deck '+c.id);close(deck.point.y,c.deckTop,1e-4);
      let count=0;
      for(let i=0;i<=4000;i++){
        const [x,y,z]=samplePassage(c.id,i/4000).floor;
        if(x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)continue;
        count++;assert.ok(y-bounds.max.y>.05,mode+' footing intrudes into centreline '+c.id);
      }
      assert.ok(count>0,'sampled path intersects the footing footprint');
    }
  }finally{env.dispose();}
});


// GEO-04-AVERNUS-STAIR-SUPPORT: the detached flight must not float or
// cover the exit floor with its penultimate tread.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Avernus retained stairs have a continuous base and a clear tunnel exit`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    const angle=.59,c=Math.cos(angle),s=Math.sin(angle),dx=s*.6,dz=c*.6;
    for(const mode of ['section','interior']){
      env.setLayer(mode,'avernus-descent');scene.updateMatrixWorld(true);
      const meshes=visibleMeshes(env.root.getObjectByName('avernus-descent-landing-context'));
      const stairs=meshes.filter(o=>o.userData.passageRole==='floor'&&o.material.color.getHexString()==='99927c');
      const supports=meshes.filter(o=>o.userData.passageRole==='stair-support');
      assert.ok(stairs.length&&supports.length,mode+' stair masonry');
      for(let i=0;i<8;i++){
        const t=i/7,x=-299-t*6+dx,z=-314-t*9+dz,y=10.2-t*3.1;
        for(const u of [-1.88,1.88])for(const v of [-.63,.63]){
          const px=x+c*u+s*v,pz=z-s*u+c*v;
          const tread=ray([px,y+.04,pz],[0,-1,0],stairs,.10);
          assert.ok(tread,mode+' missing tread '+i);close(tread.point.y,y,1e-4);
          const riser=ray([px,y-.05,pz],[0,-1,0],supports,.4);
          assert.ok(riser,mode+' unsupported tread '+i);close(riser.point.y,y-.32,1e-4);
          const base=ray([px,6.34,pz],[0,-1,0],supports,.08);
          assert.ok(base,mode+' unsupported riser '+i);close(base.point.y,6.32,1e-4);
        }
      }
      // Cast from ABOVE the former protruding tread, rather than starting
      // inside it where a front-face ray could miss the obstruction.
      for(let i=7900;i<=8000;i++){
        const pose=samplePassage('avernus-descent',i/8000),h=Math.hypot(pose.direction[0],pose.direction[2]);
        for(const offset of [-.25,0,.25]){
          const [x,y,z]=pose.floor,px=x+pose.direction[2]/h*offset,pz=z-pose.direction[0]/h*offset;
          const hit=ray([px,y+.65,pz],[0,-1,0],[...stairs,...supports],.65);
          assert.ok(!hit||hit.point.y<=y+1e-4,mode+' stair intrudes into exit '+i);
        }
      }
    }
  }finally{env.dispose();}
});


// GEO-04-TUNNEL-WAYMARK-SUPPORT: verify actual foundation faces and stones,
// including endpoints. The marker's visual setback must not move the portal.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: all covered tunnel waymarks are seated on the native sloping foundation`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      let checked=0;
      for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
        env.setLayer(mode,route.id);scene.updateMatrixWorld(true);
        const meshes=visibleMeshes(env.root.getObjectByName(route.id+'-cutaway'));
        const supports=meshes.filter(o=>o.userData.passageRole==='support');
        const marks=meshes.filter(o=>o.userData.passageRole==='waymark'&&o.material.color.getHexString()==='d0c2a7');
        assert.ok(supports.length&&marks.length);
        for(const cp of route.checkpoints){
          const [x,y,z]=tunnelCheckpointLocation(route.id,cp.progress);
          const pose=samplePassage(route.id,cp.progress);
          assert.ok(Math.hypot(x-pose.floor[0],z-pose.floor[2])>route.width/2+.5);
          for(const dx of [-.145,.145])for(const dz of [-.145,.145]){
            const top=ray([x+dx,y+1.25,z+dz],[0,-1,0],marks,.12);
            assert.ok(top,route.id+' '+cp.id+' missing stone');
            close(top.point.y,y+1.2,1e-4);
            const foot=ray([x+dx,y+.5,z+dz],[0,-1,0],supports,.55);
            assert.ok(foot,route.id+' '+cp.id+' unsupported corner');
            assert.ok(foot.point.y>=y+.009&&foot.point.y<y+.3,route.id+' '+cp.id+' base contact '+foot.point.y+' '+y);
            checked++;
          }
        }
      }
      assert.equal(checked,64,mode+' four corners of all sixteen waymarks');
    }
  }finally{env.dispose();}
});

// GEO-04-TUNNEL-DECK-SOFFIT: the walking surface is still the original
// upward-facing mesh. The underside must face down and overlap both supports.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: covered passage decks have a continuous physical underside`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      const path=getPassagePath(route.id);
      for(const mode of ['section','interior']){
        env.setLayer(mode,route.id);env.setProgress(route.id,0,{visible:false});scene.updateMatrixWorld(true);
        const meshes=visibleMeshes(env.root);
        const supports=visibleMeshes(env.root.getObjectByName(route.id+'-cutaway')).filter(m=>m.userData.passageRole==='support');
        assert.equal(supports.length,1,route.id+' single foundation and underside batch');
        const attr=supports[0].geometry.getAttribute('position');
        // Two foundations (six triangles per side/segment), four
        // underside triangles per segment and four end-cap triangles.
        const foundationTriangles=12*(path.sections.length-1);
        assert.equal(attr.count,(16*(path.sections.length-1)+4+16)*3);
        for(let i=0;i<path.sections.length-1;i+=Math.max(1,Math.floor(path.sections.length/24))){
          const a=path.sections[i],b=path.sections[i+1];
          const mid=a.center.map((v,k)=>(v+b.center[k])/2);
          const hit=ray([mid[0],mid[1]-.7,mid[2]],[0,1,0],supports,.6);
          assert.ok(hit,route.id+' missing underside '+i);
          assert.ok(hit.faceIndex>=foundationTriangles&&hit.faceIndex<foundationTriangles+4*(path.sections.length-1)+4,route.id+' ray must hit the underside, not the side foundations or portal caps');
          close(hit.point.y,mid[1]-.35,2e-4);
          assert.ok(hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y<-.5);
          const deck=ray([mid[0],mid[1]+.25,mid[2]],[0,-1,0],meshes.filter(m=>m.userData.passageRole==='floor'),.4);
          assert.ok(deck,route.id+' missing original floor '+i);
          close(deck.point.y,mid[1],2e-4);
          for(const section of [a,b])for(const side of [-1,1]){
            const edge=side>0?section.left:section.right;
            const expected=edge.map((v,k)=>v+section.normal[k]*side*.50-(k===1?.35:0));
            // The soffit enters the side foundation's .45..1.15 band.
            let found=false;
            for(let j=foundationTriangles*3;j<attr.count&&!found;j++)found=Math.hypot(attr.getX(j)-expected[0],attr.getY(j)-expected[1],attr.getZ(j)-expected[2])<8e-5;
            assert.ok(found,route.id+' disconnected underside edge '+i);
          }
        }
      }
    }
  }finally{env.dispose();}
});


// GEO-04-TUNNEL-WALL-ENDS: the vault already closes its masonry thickness
// at both portals. Wall strips must also be solid when viewed from outside.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: portal wall ends face outward without obstructing passage openings`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  let probes=0;
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      const {sections}=getPassagePath(route.id);
      for(const mode of ['section','interior']){
        env.setLayer(mode,route.id);scene.updateMatrixWorld(true);
        const walls=[
          ...visibleMeshes(env.root.getObjectByName(route.id+'-cutaway')),
          ...visibleMeshes(env.root.getObjectByName(route.id+'-covered-interior'))
        ].filter(o=>o.userData.passageRole==='wall');
        for(const [s,sign] of [[sections[0],-1],[sections.at(-1),1]]){
          const outward=new THREE.Vector3(...s.direction).multiplyScalar(sign);
          const inward=outward.clone().negate();
          for(const [side,y] of [[-1,.4],[1,.4],[1,2.1],...(mode==='interior'?[[-1,2.1]]:[])]){
            const edge=new THREE.Vector3(...(side>0?s.left:s.right));
            const point=edge.addScaledVector(new THREE.Vector3(...s.normal),side*.225).add(new THREE.Vector3(0,y,0));
            const hit=ray(point.clone().addScaledVector(outward,.2).toArray(),inward.toArray(),walls,.25);
            assert.ok(hit,route.id+' '+mode+' missing portal wall face '+sign+' '+side+' '+y);
            close(hit.distance,.2,1e-4);
            assert.ok(hit.face.normal.clone().transformDirection(hit.object.matrixWorld).dot(outward)>.999,route.id+' outward wall face');
            probes++;
          }
          // At the spring the wall end and vault end are coplanar. At
          // .225 outward only the vault (interior) or the section-only
          // strip (cutaway) may own that face. Test mesh multiplicity.
          const springMeshes=[
            ...walls,
            ...visibleMeshes(env.root.getObjectByName(route.id+'-cutaway')).filter(o=>o.userData.passageRole==='parapet-cap'),
            ...visibleMeshes(env.root.getObjectByName(route.id+'-covered-interior')).filter(o=>o.userData.passageRole==='vault')
          ];
          for(const side of mode==='section'?[1]:[-1,1]){
            const edge=new THREE.Vector3(...(side>0?s.left:s.right));
            const point=edge.addScaledVector(new THREE.Vector3(...s.normal),side*.225).add(new THREE.Vector3(0,3.30,0));
            const hits=new THREE.Raycaster(point.addScaledVector(outward,.2),inward,0,.25).intersectObjects(springMeshes,false).filter(h=>Math.abs(h.distance-.2)<1e-4);
            assert.equal(new Set(hits.map(h=>h.object)).size,1,route.id+' coplanar spring face ownership');
            assert.equal(hits[0].object.userData.passageRole,mode==='section'?'parapet-cap':'vault');
            if(mode==='interior'){
              const inset=(route.width/2+.45)*(1-Math.cos(Math.PI/6))*(.05/(3*Math.sin(Math.PI/6)));
              const wedge=new THREE.Vector3(...(side>0?s.left:s.right)).addScaledVector(new THREE.Vector3(...s.normal),side*(.45-inset/2)).add(new THREE.Vector3(0,3.30,0));
              const hit=ray(wedge.addScaledVector(outward,.2).toArray(),inward.toArray(),springMeshes,.25);
              assert.ok(hit,route.id+' exterior spring wedge');
              close(hit.distance,.2,1e-4);
              assert.equal(hit.object.userData.passageRole,'wall');
            }
          }
          const middle=new THREE.Vector3(...s.center).add(new THREE.Vector3(0,1.7,0));
          assert.ok(!ray(middle.clone().addScaledVector(outward,.2).toArray(),inward.toArray(),walls,.4),route.id+' open portal');
          if(mode==='section'){
            const exposed=new THREE.Vector3(...s.right).addScaledVector(new THREE.Vector3(...s.normal),-.225).add(new THREE.Vector3(0,2.1,0));
            assert.ok(!ray(exposed.clone().addScaledVector(outward,.2).toArray(),inward.toArray(),walls,.25),route.id+' section remains open');
          }
        }
      }
    }
    assert.equal(probes,56);
  }finally{env.dispose();}
});

// GEO-04-TUNNEL-FOUNDATION-ENDS: one outward face per exposed support
// point; the deck retains the upper overlap and the central opening.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: tunnel foundation ends close without duplicate deck faces or a filled central opening`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  let probes=0;
  try{
    for(const route of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      const {sections}=getPassagePath(route.id);
      for(const mode of ['section','interior']){
        env.setLayer(mode,route.id);scene.updateMatrixWorld(true);
        const supports=visibleMeshes(env.root.getObjectByName(route.id+'-cutaway')).filter(o=>o.userData.passageRole==='support');
        assert.equal(supports.length,1);
        for(const [s,sign] of [[sections[0],-1],[sections.at(-1),1]]){
          const outward=new THREE.Vector3(...s.direction).multiplyScalar(sign),inward=outward.clone().negate();
          const normal=new THREE.Vector3(...s.normal);
          const check=(point,expected)=>{
            const origin=point.clone().addScaledVector(outward,.2);
            const hits=new THREE.Raycaster(origin,inward,0,.25).intersectObjects(supports,false);
            const endHits=hits.filter(h=>Math.abs(h.distance-.2)<1e-4);
            assert.equal(endHits.length,expected,route.id+' '+mode+' portal support coverage');
            if(expected)assert.ok(endHits[0].face.normal.clone().transformDirection(endHits[0].object.matrixWorld).dot(outward)>.999);
            probes++;
          };
          for(const side of [-1,1]){
            const edge=new THREE.Vector3(...(side>0?s.left:s.right));
            for(const [d,y] of [[.72,-.19],[.48,-1.1],[1.02,-2.1],[.475,-.17]]){
              check(edge.clone().addScaledVector(normal,side*d).add(new THREE.Vector3(0,y,0)),1);
            }
          }
          check(new THREE.Vector3(...s.center).add(new THREE.Vector3(0,-.17,0)),1);
          check(new THREE.Vector3(...s.center).add(new THREE.Vector3(0,-1.2,0)),0);
        }
      }
    }
    assert.equal(probes,160);
  }finally{env.dispose();}
});

// GEO-04-SURFACE-MOUTH-PIER-SUPPORT: a portal's two piers must stand
// entirely on the actual precinct ground, even when its tunnel is hidden.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: both surface mouth arches have eight supported base corners and an open approach`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const [id,route] of [['taenarum-surface','taenarum-descent'],['avernus-surface','avernus-descent']]){
      const origin=getPortal(id).position;
      for(const mode of ['surface','section','interior']){
        env.setLayer(mode,route);scene.updateMatrixWorld(true);
        const precinct=env.root.getObjectByName(id+'-precinct'),meshes=visibleMeshes(precinct);
        const ribs=meshes.filter(o=>o.userData.passageRole==='rib'),floors=meshes.filter(o=>o.userData.passageRole==='floor');
        const corners=new Map();
        for(const rib of ribs){
          const pos=rib.geometry.getAttribute('position');
          for(let i=0;i<pos.count;i++){
            const v=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(rib.matrixWorld);
            if(Math.abs(v.y-origin[1])<1e-4)corners.set([v.x,v.z].map(x=>x.toFixed(4)).join(','),v);
          }
        }
        assert.equal(corners.size,8,id+' '+mode+' actual pier-base corners');
        for(const v of corners.values()){
          const ground=ray([v.x,v.y+.08,v.z],[0,-1,0],floors,.16);
          assert.ok(ground,id+' '+mode+' unsupported pier corner '+v.toArray());
          close(ground.point.y,v.y,1e-4);
        }
        assert.equal(ray([origin[0],origin[1]+1.7,origin[2]+2],[0,0,-1],ribs,3),undefined,
          id+' '+mode+' central approach must remain open');
      }
    }
  }finally{env.dispose();}
});


// GEO-04-TAENARUM-PEDIMENT-BEARING: check the actual outer rafter caps,
// not just the centreline. Both must be embedded in the existing lintel.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Taenarum shrine pediment rafters are seated in the lintel`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    const origin=getPortal('taenarum-surface').position;
    for(const mode of ['surface','section','interior']){
      env.setLayer(mode,'taenarum-descent');scene.updateMatrixWorld(true);
      const meshes=visibleMeshes(env.root.getObjectByName('taenarum-surface-precinct'));
      const architecture=meshes.filter(o=>o.userData.passageRole==='architecture');
      const rafters=architecture.filter(o=>o.material.color.getHex()===0xd0c2a7);
      const lintel=architecture.filter(o=>o.material.color.getHex()===0x68685b);
      for(const side of [-1,1]){
        const caps=new Map();
        for(const mesh of rafters){
          const pos=mesh.geometry.getAttribute('position'),normal=mesh.geometry.getAttribute('normal');
          for(let i=0;i<pos.count;i++){
            const n=new THREE.Vector3().fromBufferAttribute(normal,i).transformDirection(mesh.matrixWorld);
            // The outer cap is the only bone-coloured architectural face
            // with this outward, downward axial normal and front location.
            if(n.x*side<=.85||n.y>=-.2||Math.abs(n.z)>1e-4)continue;
            const v=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
            if(Math.abs(v.z-origin[2]-13.3)>.6||Math.abs(v.x-origin[0]-(18+side*4.7))>1.3)continue;
            caps.set(v.toArray().map(x=>x.toFixed(5)).join(','),v);
          }
        }
        assert.equal(caps.size,9,mode+' actual eight cap rim vertices and centre');
        for(const v of caps.values()){
          const top=ray([v.x,origin[1]+6.2,v.z],[0,-1,0],lintel,1.2);
          const bottom=ray([v.x,origin[1]+5,v.z],[0,1,0],lintel,1.2);
          assert.ok(top&&bottom,mode+' rafter cap outside lintel footprint '+v.toArray());
          close(top.point.y,origin[1]+5.85,1e-4);
          close(bottom.point.y,origin[1]+5.35,1e-4);
          assert.ok(v.y>=bottom.point.y+.02&&v.y<=top.point.y-.02,mode+' cap not embedded');
        }
      }
    }
  }finally{env.dispose();}
});


// GEO-04-SURFACE-ROCK-CHEEK-SEATING: actual lower faces of all twelve
// cheek rocks must embed into real land, not hover above a nominal plane.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: surface mouth rock cheeks stand on the ledge and leave the approach open`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  let probes=0;
  try{
    for(const [id,route] of [['taenarum-surface','taenarum-descent'],['avernus-surface','avernus-descent']]){
      const [ox,oy,oz]=getPortal(id).position;
      for(const mode of ['surface','section','interior']){
        env.setLayer(mode,route);scene.updateMatrixWorld(true);
        const meshes=visibleMeshes(env.root.getObjectByName(id+'-precinct'));
        const ground=meshes.filter(o=>o.userData.passageRole==='floor'&&o.material.color.getHex()===0x696c55);
        const rocks=meshes.filter(o=>o.userData.passageRole==='landmark'&&[0x343630,0x68685b].includes(o.material.color.getHex()));
        assert.ok(ground.length&&rocks.length,id+' '+mode+' actual land and rock batches');
        for(const side of [-1,1])for(let i=0;i<3;i++){
          const cx=ox+side*(8+i*5),cz=oz+1+i*.9;
          // Off-centre rays avoid the shared edge of the two bottom faces.
          for(const dx of [-.4,.4])for(const dz of [-.08,.08]){
            const x=cx+dx,z=cz+dz;
            const floor=ray([x,oy+.5,z],[0,-1,0],ground,1);
            assert.ok(floor,id+' '+mode+' no ground at cheek '+i);
            close(floor.point.y,oy,1e-4);
            const underside=ray([x,oy-.8,z],[0,1,0],rocks,2.3);
            assert.ok(underside,id+' '+mode+' missing underside at cheek '+i);
            const depth=floor.point.y-underside.point.y;
            assert.ok(depth>=.08&&depth<=.7,id+' '+mode+' cheek '+i+' bearing depth '+depth);
            assert.ok(underside.face.normal.clone().transformDirection(underside.object.matrixWorld).y<-.1);
            probes++;
          }
        }
        for(const x of [-3,0,3])for(const y of [.8,1.7]){
          assert.equal(ray([ox+x,oy+y,oz+4.5],[0,0,-1],rocks,6),undefined,
            id+' '+mode+' rock obstructs the central approach');
        }
      }
    }
    assert.equal(probes,144);
  }finally{env.dispose();}
});


// GEO-04-AVERNUS-LAKE-BANK: the lake hole has an inward-facing stone bank
// spanning the land/water height difference, not a transparent open slit.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Avernus lake has a continuous bank and retains dry land and water`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  const plan=SURFACE_PRECINCTS.find(p=>p.id==='avernus-surface');
  const [ox,oy,oz]=plan.origin;
  let probes=0;
  try{
    for(const mode of ['surface','section','interior']){
      env.setLayer(mode,'avernus-descent');scene.updateMatrixWorld(true);
      const meshes=visibleMeshes(env.root.getObjectByName('avernus-surface-precinct'));
      const support=meshes.filter(o=>o.userData.passageRole==='support');
      const ground=meshes.filter(o=>o.userData.passageRole==='floor'&&o.material.color.getHex()===0x696c55);
      const water=meshes.filter(o=>o.userData.passageRole==='water'&&o.material.color.getHex()===0x2f4640);
      assert.equal(support.length,1,mode+' bank shares the cliff batch');
      for(let i=0;i<plan.water.length;i++){
        const a=plan.water[i],b=plan.water[(i+1)%plan.water.length];
        const outward=new THREE.Vector3(b[1]-a[1],0,a[0]-b[0]).normalize();
        const edge=new THREE.Vector3(ox+a[0]+.37*(b[0]-a[0]),oy,oz+a[1]+.37*(b[1]-a[1]));
        for(const y of [(oy+plan.waterY)/2,plan.waterY-.1]){
          const point=edge.clone();point.y=y;
          const hit=ray(point.addScaledVector(outward,-.1).toArray(),outward.toArray(),support,.2);
          assert.ok(hit,mode+' open bank at edge '+i+' y='+y);
          close(hit.distance,.1,1e-4);
          assert.ok(hit.face.normal.clone().transformDirection(hit.object.matrixWorld).dot(outward)<-.999);
          probes++;
        }
        const dry=edge.clone().addScaledVector(outward,.4),wet=edge.clone().addScaledVector(outward,-.4);
        const dryHit=ray([dry.x,oy+.5,dry.z],[0,-1,0],ground,1);
        const wetHit=ray([wet.x,oy+.5,wet.z],[0,-1,0],water,1);
        assert.ok(dryHit&&wetHit,mode+' missing dry or wet surface at edge '+i);
        close(dryHit.point.y,oy,1e-4);close(wetHit.point.y,plan.waterY,1e-4);
        assert.equal(ray([wet.x,oy+.5,wet.z],[0,-1,0],ground,1),undefined,mode+' lake hole filled');
        assert.equal(ray([dry.x,oy+.5,dry.z],[0,-1,0],water,1),undefined,mode+' water extends onto land');
      }
    }
    assert.equal(probes,192);
  }finally{env.dispose();}
});


// GEO-04-TAENARUM-EXIT-WALK: the continuation is flush with the landing,
// has just one walking surface at the seam, and a real stone footing.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Taenarum exit walk has a continuous single deck and foundation`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  let probes=0;
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'taenarum-descent');scene.updateMatrixWorld(true);
      const meshes=visibleMeshes(env.root.getObjectByName('taenarum-descent-landing-context'));
      const floors=meshes.filter(o=>o.userData.passageRole==='floor');
      const supports=meshes.filter(o=>o.userData.passageRole==='support');
      assert.equal(supports.length,1,mode+' existing support batch');
      for(const z of [113.25,113.49,113.51,114,118,125,129])for(const offset of [-1.5,0,1.5]){
        const x=-321+(z-113)*6/17+offset;
        const hits=new THREE.Raycaster(new THREE.Vector3(x,.9,z),new THREE.Vector3(0,-1,0),0,.2).intersectObjects(floors,false);
        const deckHits=hits.filter(h=>Math.abs(h.point.y-.795)<1e-4);
        assert.equal(new Set(deckHits.map(h=>h.object)).size,1,mode+' duplicate or missing walk '+x+','+z);
        close(hits[0].point.y,.795,1e-4);
        const footing=ray([x,.62,z],[0,-1,0],supports,.12);
        assert.ok(footing,mode+' missing exit footing '+x+','+z);
        close(footing.point.y,.57,1e-4);
        probes+=2;
      }
    }
    assert.equal(probes,84);
  }finally{env.dispose();}
});


// GEO-04-ORPHEUS-SECTION-STAIR-SEAMS: the isolated six treads must
// match the regional stair profile without overlapping coplanar side faces.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: retained Orpheus stair sides have single faces and continuous stepped tops`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  let probes=0;
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'orpheus-return');scene.updateMatrixWorld(true);
      const context=env.root.getObjectByName('orpheus-return-landing-context');
      const floors=visibleMeshes(context).filter(o=>o.userData.passageRole==='floor');
      for(let i=22;i<27;i++){
        const seam=256-(i+1)*1.35+.71,lowTop=8.25+i*.32;
        // The centre of the former .07 overlap must expose only the
        // higher tread's outer side, even below the lower tread's top.
        for(const side of [-1,1]){
          const hits=new THREE.Raycaster(new THREE.Vector3(-136+side*5,lowTop-.19,seam-.035),
            new THREE.Vector3(-side,0,0),0,1.2).intersectObjects(floors,false);
          assert.equal(hits.length,1,mode+' duplicate or missing stair side '+i+' '+side);
          close(hits[0].point.x,-136+side*4.05,1e-4);
          assert.ok(hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld).x*side>.999);
          probes++;
        }
        for(const x of [-139,-136,-133])for(const side of [-1,1]){
          const hit=ray([x,lowTop+.6,seam+side*.035],[0,-1,0],floors,1);
          assert.ok(hit,mode+' gap at tread '+i);
          close(hit.point.y,lowTop+(side<0?.32:0),1e-4);
          probes++;
        }
      }
    }
    assert.equal(probes,80);
  }finally{env.dispose();}
});


// GEO-04-TAENARUM-TRIDENT-SEAT: the bronze shaft must actually enter
// the shrine step; preserving its upper prongs prevents a silhouette shift.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: coastal trident is seated in the shrine step and retains its tips`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  const [ox,oy,oz]=SURFACE_PRECINCTS.find(p=>p.id==='taenarum-surface').origin;
  let probes=0;
  try{
    for(const mode of ['surface','section','interior']){
      env.setLayer(mode,'taenarum-descent');scene.updateMatrixWorld(true);
      const meshes=visibleMeshes(env.root.getObjectByName('taenarum-surface-precinct'));
      const bronze=meshes.filter(o=>o.material.color.getHex()===0x8c7651);
      const stone=meshes.filter(o=>o.userData.passageRole==='floor'&&o.material.color.getHex()===0x99927c);
      for(const [dx,dz] of [[.019,.013],[-.019,.013],[.019,-.013],[-.019,-.013]]){
        const x=ox+18+dx,z=oz+17+dz;
        const deck=ray([x,oy+.5,z],[0,-1,0],stone,.3);
        const base=ray([x,oy+.29,z],[0,1,0],bronze,.18);
        assert.ok(deck&&base,mode+' missing shrine deck or bronze base');
        close(deck.point.y,oy+.36,1e-4);
        close(base.point.y,oy+.34,1e-4);
        close(deck.point.y-base.point.y,.02,1e-4);
        assert.ok(base.face.normal.clone().transformDirection(base.object.matrixWorld).y<-.999);
        probes++;
      }
      for(const dx of [-.3,0,.3]){
        const tip=ray([ox+18+dx+.012,oy+4.25,oz+17+.009],[0,-1,0],bronze,.3);
        assert.ok(tip,mode+' missing trident prong '+dx);
        close(tip.point.y,oy+4.1,1e-4);
        probes++;
      }
    }
    assert.equal(probes,21);
  }finally{env.dispose();}
});


// VIS-10: a small reflected-light floor only for covered tunnel masonry.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: covered tunnel lighting is scoped and restored on every layer switch`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  const byRole=(root,role)=>{const a=[];root.traverse(o=>{if(o.isMesh&&o.userData.passageRole===role)a.push(o);});return a;};
  try{
    const precinct=env.root.getObjectByName('taenarum-surface-precinct');
    const tartarus=env.root.getObjectByName('passage-tartarus-descent');
    const unchanged=[];for(const root of [precinct,tartarus])root.traverse(o=>{
      if(o.isMesh&&o.material.emissive)unchanged.push([o.material,o.material.emissive.getHex(),o.material.color.getHex()]);
    });
    assert.ok(unchanged.length>0);
    const materials=new Set();
    for(const p of WORLD_PASSAGES.filter(p=>p.floorKind!=='retained-treads')){
      const cut=env.root.getObjectByName(p.id+'-cutaway'),shell=env.root.getObjectByName(p.id+'-covered-interior');
      const walls=[...byRole(cut,'wall'),...byRole(shell,'wall')],vaults=byRole(shell,'vault');
      const ribs=byRole(cut,'rib');
      const ordinary=ribs.filter(o=>o.material.color.getHex()===0x68685b);
      const landmarks=ribs.filter(o=>o.material.color.getHex()===0xd0c2a7);
      assert.ok(ordinary.length&&landmarks.length,p.id+' arch cadence');
      assert.equal(ribs.length,ordinary.length+landmarks.length);
      assert.ok(walls.length>=2&&vaults.length>=1,p.id);
      walls.forEach(o=>materials.add(o.material));vaults.forEach(o=>materials.add(o.material));ordinary.forEach(o=>materials.add(o.material));
      env.setLayer('interior',p.id);
      for(const o of walls){assert.equal(o.material.color.getHex(),0x343630);assert.equal(o.material.emissive.getHex(),0x353629);}
      for(const o of vaults){assert.equal(o.material.color.getHex(),0x68685b);assert.equal(o.material.emissive.getHex(),0x26271e);}
      for(const o of ordinary){assert.equal(o.material.emissive.getHex(),0x494437);assert.notEqual(o.material,vaults[0].material);}
      for(const o of landmarks)assert.equal(o.material.emissive.getHex(),0);
      for(const role of ['floor','light']){
        for(const root of [env.root.getObjectByName(p.id+'-floor'),cut])
          for(const o of byRole(root,role))if(o.material.emissive)assert.equal(o.material.emissive.getHex(),0,role);
      }
      env.setProgress(p.id,.63);env.update(12,1,true);env.update(60,1,false);
      for(const o of walls)assert.equal(o.material.emissive.getHex(),0x353629);
      for(const o of ordinary)assert.equal(o.material.emissive.getHex(),0x494437);
      for(const mode of ['section','surface','underworld']){
        env.setLayer(mode,p.id);
        for(const m of materials)assert.equal(m.emissive.getHex(),0,mode);
        env.setLayer('interior',p.id);
      }
      env.setLayer('interior','tartarus-descent');
      for(const m of materials)assert.equal(m.emissive.getHex(),0);
      for(const [m,e,c] of unchanged){assert.equal(m.emissive.getHex(),e);assert.equal(m.color.getHex(),c);}
    }
    assert.equal(materials.size,3);
  }finally{env.dispose();}
});


// GEO-04-PSYCHE-ARRIVAL-FOOTING: keep the isolated deck's original walking
// surface and verify actual masonry under its whole usable footprint.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Psyche arrival deck has a recessed solid footing without altering the walking surface`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'psyche-katabasis');scene.updateMatrixWorld(true);
      const context=env.root.getObjectByName('psyche-katabasis-landing-context');
      const meshes=visibleMeshes(context),floor=meshes.filter(o=>o.userData.passageRole==='floor');
      const support=meshes.filter(o=>o.userData.passageRole==='support');
      assert.equal(floor.length,1);assert.equal(support.length,1);
      const bounds=new THREE.Box3().setFromObject(support[0]);
      close(bounds.min.x,-329.42,8e-5);close(bounds.max.x,-314.58,8e-5);
      close(bounds.min.z,284.08,8e-5);close(bounds.max.z,295.92,8e-5);
      close(bounds.min.y,2.35,8e-5);close(bounds.max.y,4.975,8e-5);
      for(const dx of [-7.3,0,7.3])for(const dz of [-5.8,0,5.8]){
        const x=-322+dx,z=290+dz;
        const top=ray([x,5.5,z],[0,-1,0],floor,.7);
        const seat=ray([x,5,z],[0,-1,0],support,.2);
        const underside=ray([x,2,z],[0,1,0],support,.7);
        assert.ok(top&&seat&&underside,`${mode}: missing deck or footing at ${x},${z}`);
        close(top.point.y,5.15,8e-5);close(seat.point.y,4.975,8e-5);close(underside.point.y,2.35,8e-5);
        assert.ok(top.face.normal.clone().transformDirection(top.object.matrixWorld).y>.99);
        assert.ok(seat.face.normal.clone().transformDirection(seat.object.matrixWorld).y>.99);
        assert.ok(underside.face.normal.clone().transformDirection(underside.object.matrixWorld).y<-.99);
        assert.ok(!ray([x,5.2,z],[0,1,0],support,3),'footing cannot obstruct walking surface');
      }
    }
  }finally{env.dispose();}
});

 
// GEO-04-TARTARUS-COURT-FOOTING: the isolated court must reach the final
// pit floor without moving the authored court surface or covering the pit rim.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: isolated Titan court has a seated, recessed footing on the final pit floor`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'tartarus-descent');scene.updateMatrixWorld(true);
      const context=env.root.getObjectByName('tartarus-descent-landing-context');
      const floor=visibleMeshes(context).filter(o=>o.userData.passageRole==='floor');
      const wall=env.root.getObjectByName('tartarus-descent-cutaway');
      const pit=visibleMeshes(wall).filter(o=>o.userData.passageRole==='pit-floor');
      assert.equal(floor.length,1,mode+' court and footing must share their batch');
      assert.equal(pit.length,1);
      for(const dx of [-26.9,0,26.9])for(const dz of [-12.9,0,12.9]){
        const x=139+dx,z=-2+dz;
        const top=ray([x,-62.5,z],[0,-1,0],floor,.5);
        const seat=ray([x,-65.55,z],[0,-1,0],floor,.1);
        const bottom=ray([x,-68.8,z],[0,1,0],floor,.4);
        const datum=ray([x,-68.4,z],[0,-1,0],pit,.4);
        assert.ok(top&&seat&&bottom&&datum,mode+' missing court footing or pit datum '+x+','+z);
        close(top.point.y,-62.8,1e-4);close(seat.point.y,-65.575,1e-4);
        close(bottom.point.y,-68.625,1e-4);close(datum.point.y,-68.6,1e-4);
        assert.ok(bottom.face.normal.clone().transformDirection(bottom.object.matrixWorld).y<-.99);
      }
      // The original underside still overhangs the narrower plinth.
      for(const dx of [-29,29])for(const dz of [-15,15]){
        const underside=ray([139+dx,-68.8,-2+dz],[0,1,0],floor,4);
        assert.ok(underside);close(underside.point.y,-65.6,1e-4);
      }
    }
  }finally{env.dispose();}
});

// GEO-04-TARTARUS-PIT-WALL-SEAM: keep the exposed front cutaway, but
// the retained rear wall must actually meet the final pit floor.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: isolated Tartarus pit floor meets every rear wall segment without extending the front cutaway`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  try{
    for(const mode of ['section','interior']){
      env.setLayer(mode,'tartarus-descent');scene.updateMatrixWorld(true);
      const cutaway=env.root.getObjectByName('tartarus-descent-cutaway');
      const meshes=visibleMeshes(cutaway);
      const pit=meshes.filter(o=>o.userData.passageRole==='pit-floor');
      const wall=meshes.filter(o=>o.userData.passageRole==='support');
      assert.equal(pit.length,1);assert.equal(wall.length,1);
      const ellipse=(a,r)=>[139+Math.cos(a)*r,5+Math.sin(a)*r*.79];
      const midpoint=(a,b,r)=>ellipse(a,r).map((v,k)=>(v+ellipse(b,r)[k])/2);
      const scale=(p,r,base)=>[139+(p[0]-139)*r/base,5+(p[1]-5)*r/base];
      for(let i=0;i<28;i++){
        const edge=midpoint(Math.PI+i*Math.PI/28,Math.PI+(i+1)*Math.PI/28,40.5);
        const [x,z]=scale(edge,40.2,40.5),outside=scale(edge,40.8,40.5);
        const contact=ray([x,-68.3,z],[0,-1,0],pit,.6);
        assert.ok(contact,mode+' missing rear pit floor at wall segment '+i);
        close(contact.point.y,-68.6,1e-4);
        assert.ok(contact.face.normal.clone().transformDirection(contact.object.matrixWorld).y>.99);
        assert.ok(!ray([outside[0],-68.3,outside[1]],[0,-1,0],pit,.6),'floor must not extend behind the wall');
        const side=ray([x,-68.4,z],[edge[0]-x,0,edge[1]-z],wall,.7);
        assert.ok(side,mode+' missing wall just above its foot '+i);
        close(side.point.x,edge[0],1e-4);close(side.point.z,edge[1],1e-4);
      }
      for(let i=0;i<16;i++){
        const edge=midpoint(i*Math.PI/16,(i+1)*Math.PI/16,39);
        const inside=scale(edge,38.8,39),outside=scale(edge,39.2,39);
        const floor=ray([inside[0],-68.3,inside[1]],[0,-1,0],pit,.6);
        assert.ok(floor,mode+' old front floor lost '+i);close(floor.point.y,-68.6,1e-4);
        assert.ok(!ray([outside[0],-68.3,outside[1]],[0,-1,0],pit,.6),'front cutaway expanded');
      }
    }
  }finally{env.dispose();}
});


// GEO-04-TARTARUS-COURT-TREAD-SEAM: the last tread owns the overlapping
// surface in both regional and isolated models; no change in walking height.
for(const webgl of [true,false])test(`${webgl?'WebGL':'SVG'}: Tartarus final tread and court have exactly one upward surface at their seam`,()=>{
  const scene=new THREE.Scene(),env=createPassageEnvironments({parent:scene,webgl});
  const exteriorScene=new THREE.Scene(),exterior=createDepthsEnvironments({parent:exteriorScene,webgl});
  try{
    exteriorScene.updateMatrixWorld(true);
    const step=TARTARUS_PASSAGE_STEPS.at(-1),c=Math.cos(step.rotationY),s=Math.sin(step.rotationY);
    const regionalStairs=visibleMeshes(exterior.root.getObjectByName('tartarus-descent')).filter(o=>o.renderOrder===-8.08);
    const regionalCourt=visibleMeshes(exterior.root.getObjectByName('titan-prison-court')).filter(o=>o.renderOrder===-8.14);
    for(const mode of ['section','interior']){
      env.setLayer(mode,'tartarus-descent');scene.updateMatrixWorld(true);
      const stairs=visibleMeshes(env.root.getObjectByName('tartarus-descent-floor')).filter(o=>o.userData.passageRole==='floor');
      const court=visibleMeshes(env.root.getObjectByName('tartarus-descent-landing-context')).filter(o=>o.userData.passageRole==='floor');
      for(const [treads,deck] of [[stairs,court],[regionalStairs,regionalCourt]]){
        // Well inside the overlap, not on tessellation edges.
        for(const u of [-1.1,-.41,.37,1.1])for(const v of [-.63,-.19,.27,.68]){
          const x=step.position[0]+c*u+s*v,z=step.position[2]-s*u+c*v;
          assert.ok(x>108.5&&z>-18.5&&z<14.5);
          const from=[x,-62.65,z];
          const hit=ray(from,[0,-1,0],treads,.3);
          assert.ok(hit,mode+' lost final tread');close(hit.point.y,-62.8,1e-4);
          assert.ok(!ray(from,[0,-1,0],deck,.3),mode+' duplicate coplanar court top');
        }
        // Both sides of the actual tread boundary remain walkable at -62.8.
        for(const v of [-.55,.22,.64])for(const u of [-1.74,-1.76]){
          const x=step.position[0]+c*u+s*v,z=step.position[2]-s*u+c*v;
          const a=ray([x,-62.65,z],[0,-1,0],treads,.3),b=ray([x,-62.65,z],[0,-1,0],deck,.3);
          assert.equal(Number(!!a)+Number(!!b),1,mode+' gap or overlap at tread edge');
          close((a||b).point.y,-62.8,1e-4);
        }
      }
    }
  }finally{env.dispose();exterior.dispose();}
});
