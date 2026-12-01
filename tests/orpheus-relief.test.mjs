import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorldRelief, terrainReliefVertices } from '../src/world-relief.js';
import { TERRAIN_COURTS, TERRAIN_ROAD_CUTS, WORLD_CONNECTIONS, stripSections, nearestOnPath } from '../src/world-geography.js';
import { createMythScenes } from '../src/myth-scenes.js';
import { MYTH_LAYOUTS, mythShot } from '../src/myth-episodes.js';
import { worldCameraFov } from '../src/world-camera.js';
import { fitOrpheusShot } from '../src/myth-framing.js';
import { worldShadowSettings } from '../src/world-shadow.js';

const down=new THREE.Vector3(0,-1,0),court=TERRAIN_COURTS.find(item=>item.id==='orpheus-court');
function nativeScene(){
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
  const myths=createMythScenes({parent:scene,webgl:false});
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(terrainReliefVertices([]),3));geometry.computeVertexNormals();
  const original=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));original.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  return {scene,myths,original,terrain:scene.getObjectByName('connected-terrain-relief'),dispose(){
    const geometries=new Set([original.geometry]),materials=new Set([original.material]);
    scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)materials.add(object.material);});
    myths.dispose();geometries.forEach(resource=>resource.dispose());materials.forEach(resource=>resource.dispose());
  }};
}
const height=(object,x,z)=>new THREE.Raycaster(new THREE.Vector3(x,40,z),down).intersectObject(object)[0]?.point.y??3.4;
function inRoadCut(x,z){
  return TERRAIN_ROAD_CUTS.some(({polygon})=>{
    const cross=polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length];return(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);});
    return cross.every(value=>value>=-1e-7)||cross.every(value=>value<=1e-7);
  });
}
function blocked(camera,point,terrain){
  const hit=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize()).intersectObject(terrain)[0];
  return hit&&hit.distance<camera.position.distanceTo(point)-.05;
}
function authoredCamera(index){
  const shot=mythShot('orpheus',index),camera=new THREE.PerspectiveCamera(worldCameraFov(1.6),1.6,.2,2800);
  camera.position.set(...shot.camera.position);camera.lookAt(new THREE.Vector3(...shot.camera.target));camera.updateMatrixWorld(true);return camera;
}

test('the original actual relief reproduces the photographed buried Orpheus waist and Eurydice head',()=>{
  const env=nativeScene();
  try{
    const camera=authoredCamera(0);
    for(const name of['Orpheus-waist','Orpheus-left-foot','Eurydice-head']){
      const point=env.scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
      assert.ok(blocked(camera,point,env.original),`${name}: the old surface must reproduce the observed obstruction`);
      assert.ok(!blocked(camera,point,env.terrain),`${name}: the actual cut must remove it`);
    }
  }finally{env.dispose();}
});

test('the entire platform is excavated below its floor while every sampled outside bank height remains unchanged',()=>{
  const env=nativeScene();
  try{
    const layout=MYTH_LAYOUTS.orpheus,[width,depth]=layout.platform;
    for(let x=layout.position[0]-width/2+.01;x<layout.position[0]+width/2;x+=.5)for(let z=layout.position[2]-depth/2+.01;z<layout.position[2]+depth/2;z+=.5){
      assert.ok(height(env.terrain,x,z)<=court.floor+1e-5,`an original large face bridges the court at ${x},${z}`);
    }
    for(const offset of[.03,.6,2,5]){
      for(let x=court.minX-5;x<court.maxX+5;x+=.47)for(const z of[court.minZ-offset,court.maxZ+offset])if(!inRoadCut(x,z))assert.ok(Math.abs(height(env.terrain,x,z)-height(env.original,x,z))<1e-4,'outside slope height changed');
      for(let z=court.minZ-5;z<court.maxZ+5;z+=.47)for(const x of[court.minX-offset,court.maxX+offset])if(!inRoadCut(x,z))assert.ok(Math.abs(height(env.terrain,x,z)-height(env.original,x,z))<1e-4,'outside slope height changed');
    }
    const positions=env.terrain.geometry.getAttribute('position'),normals=env.terrain.geometry.getAttribute('normal');let retaining=0;
    for(let i=0;i<positions.count;i+=3){
      assert.ok(normals.getX(i)||normals.getY(i)||normals.getZ(i),'a clip intersection must not leave a collapsed native face');
      if(Math.abs(normals.getY(i))>1e-7)continue;
      const points=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(positions,i+j));
      if(points.some(point=>point.x<court.minX-.001||point.x>court.maxX+.001||point.z<court.minZ-.001||point.z>court.maxZ+.001))continue;
      if(Math.max(...points.map(point=>point.y))<=court.floor+.1)continue;
      assert.ok([['x',court.minX],['x',court.maxX],['z',court.minZ],['z',court.maxZ]].some(([axis,value])=>points.every(point=>Math.abs(point[axis]-value)<1e-5)),'new wall must be on the excavation perimeter');
      assert.ok(points.some(point=>Math.abs(point.y-court.floor)<1e-5),'retaining face must join the ground bed');retaining++;
    }
    assert.ok(retaining>10,'the cut keeps physical retaining faces instead of deleting the bank');
  }finally{env.dispose();}
});

test('the existing Mourning Fields road clears actual relief across its complete width, including the former left-edge intrusion',()=>{
  const env=nativeScene(),route=WORLD_CONNECTIONS.find(item=>item.id==='west-to-mourning');let previousObstructions=0,samples=0;
  try{
    for(const section of stripSections(route.points,route.width,.8))for(const fraction of[0,.25,.5,.75,1]){
      const point=section.left.map((value,k)=>value+(section.right[k]-value)*fraction),[x,y,z]=point;
      if(height(env.original,x,z)>y+.001)previousObstructions++;
      assert.ok(height(env.terrain,x,z)<y-.01,`native relief enters the unchanged road at ${x},${z}`);samples++;
    }
    assert.ok(samples>800&&previousObstructions>50,'the old mesh must reproduce the full-width failure, not only a duplicated analytical height');
    const positions=env.terrain.geometry.getAttribute('position'),normals=env.terrain.geometry.getAttribute('normal');
    for(let i=0;i<positions.count;i+=3){
      if(Math.abs(normals.getY(i))>1e-7)continue;
      const points=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(positions,i+j));
      const center=points.reduce((sum,point)=>sum.addScaledVector(point,1/3),new THREE.Vector3()),path=nearestOnPath(center.x,center.z,route.points);
      if(path.distance<route.width/2-.01)assert.ok(Math.max(...points.map(point=>point.y))<path.y-.01,'adjacent cut sections must not leave an internal retaining wall across the road');
    }
    // The earth immediately beyond either excavation edge retains its old
    // height; the narrow retaining face joins that bank to the road bed.
    for(const section of stripSections(route.points,route.width+.9,2.5))for(const point of[section.left,section.right]){
      const [x,,z]=point;if(z>-83||z<-159||inRoadCut(x,z))continue;
      assert.ok(Math.abs(height(env.terrain,x,z)-height(env.original,x,z))<1e-4,'road excavation changed its outside bank');
    }
  }finally{env.dispose();}
});

test('both visible actors clear actual terrain for the full narrative lane from all three authored cameras',()=>{
  const env=nativeScene();
  try{
    const cameras=[0,1,2].map(authoredCamera);
    for(let time=0;time<32;time+=.5){
      env.myths.update(time);env.scene.updateMatrixWorld(true);
      for(const name of['Orpheus','Eurydice']){
        const actor=env.scene.getObjectByName(name);if(!actor.visible)continue;
        for(const part of['left-foot','right-foot','waist','head']){
          const point=actor.getObjectByName(`${name}-${part}`).getWorldPosition(new THREE.Vector3());
          cameras.forEach((camera,index)=>assert.ok(!blocked(camera,point,env.terrain),`${name}/${part} blocked in shot${index} at ${time}`));
        }
      }
    }
  }finally{env.dispose();}
});

test('actual court and road retaining faces point into their own excavation, including partitioned joins',()=>{
  const env=nativeScene();
  try{
    const cuts=[...TERRAIN_COURTS,...TERRAIN_ROAD_CUTS].map(cut=>({...cut,polygon:cut.polygon||[
      [cut.minX,cut.minZ],[cut.maxX,cut.minZ],[cut.maxX,cut.maxZ],[cut.minX,cut.maxZ],
    ]}));
    const position=env.terrain.geometry.getAttribute('position'),normal=env.terrain.geometry.getAttribute('normal');
    let courtWalls=0,roadWalls=0;
    for(let i=0;i<position.count;i+=3){
      if(Math.abs(normal.getY(i))>1e-7)continue;
      const points=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(position,i+j));
      // Identify the physical cut from the exposed edge and its bed height.
      // A partial end triangle can retain an original corner below that bed.
      const matches=cuts.filter(cut=>points.some(point=>Math.abs(point.y-cut.floor)<2e-5)&&cut.polygon.some((a,j)=>{
        const b=cut.polygon[(j+1)%cut.polygon.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        return points.every(point=>Math.abs(dx*(point.z-a[1])-dz*(point.x-a[0]))/length<2e-5
          &&(point.x-a[0])*dx+(point.z-a[1])*dz>=-2e-4
          &&(point.x-b[0])*dx+(point.z-b[1])*dz<=2e-4);
      }));
      assert.equal(matches.length,1,`retaining face ${i/3} must belong to one actual cut`);
      const cut=matches[0],center=cut.polygon.reduce((sum,point)=>sum.add(new THREE.Vector3(point[0]/cut.polygon.length,0,point[1]/cut.polygon.length)),new THREE.Vector3());
      const midpoint=points.reduce((sum,point)=>sum.addScaledVector(point,1/3),new THREE.Vector3());center.y=midpoint.y;
      assert.ok(new THREE.Vector3().fromBufferAttribute(normal,i).dot(center.sub(midpoint))>0,
        `${cut.id} face ${i/3}: the stored normal points into the bank instead of the excavation`);
      if(cut.id==='orpheus-court')courtWalls++;else roadWalls++;
    }
    assert.equal(courtWalls,44,'cover every unchanged Orpheus retaining triangle');
    assert.ok(roadWalls>100,'include the partitioned retaining faces along the whole adjoining road');
  }finally{env.dispose();}
});

test('the photographed back-wall shadow receiver clears its own surface instead of entering the bank',()=>{
  const env=nativeScene();
  try{
    // Actual third-artifact EN shot 1: the striped pixel (600,200) is above
    // the colonnade. Use its measured HUD to reproduce the native sightline.
    const width=1280,height=800,rect=(left,top,right,bottom)=>({left,top,right,bottom});
    const fit=fitOrpheusShot({shotIndex:1,width,height,occluders:[
      rect(30.71875,22,1249.28125,87.046875),rect(30.71875,111,280.71875,155.5),
      rect(1023.28125,123,1249.28125,683),rect(30.71875,317.71875,410.71875,683),
      rect(30.71875,700,1249.28125,780),
    ]});
    const camera=new THREE.PerspectiveCamera(worldCameraFov(width/height),width/height,.2,2800);
    camera.position.copy(fit.position);camera.lookAt(fit.target);camera.setViewOffset(width,height,fit.offsetX,fit.offsetY,width,height);camera.updateMatrixWorld(true);
    const pixelRay=new THREE.Raycaster();pixelRay.setFromCamera(new THREE.Vector2(600/width*2-1,1-200/height*2),camera);
    const hits=pixelRay.intersectObject(env.terrain),hit=hits[0];assert.ok(hit);
    assert.ok(hit.point.distanceTo(new THREE.Vector3(-142.731199,12.968503,-84.7))<.001,'sample the identified photographed retaining face');
    assert.equal(hits.filter(other=>Math.abs(other.distance-hit.distance)<1e-4).length,1,'the failure is not coincident retaining geometry');
    assert.equal(env.terrain.material.side,THREE.DoubleSide);
    const lightDirection=[-140,255,165],towardSun=new THREE.Vector3(...lightDirection).normalize();
    const {normalBias}=worldShadowSettings({mapSize:2048,cameraSpan:510,depthRange:849,lightDirection});
    const selfHit=normal=>new THREE.Raycaster(hit.point.clone().addScaledVector(normal,normalBias),towardSun,.001,.5).intersectObject(env.terrain)[0];
    // DoubleSide fragment lighting conceals reversed winding, but the shadow
    // vertex shader uses the unflipped stored normal. Reproduce that old bias.
    const oldHit=selfHit(new THREE.Vector3(0,0,-1));assert.ok(oldHit,'the old normal offsets the receiver into its own caster');
    assert.ok(Math.abs(oldHit.distance-normalBias/towardSun.z)<1e-4,'the failure crosses the same back wall');
    assert.ok(hit.face.normal.z>.999,'the actual visible back wall must face +Z into the court');
    assert.equal(selfHit(hit.face.normal),undefined,'the current stored normal must not self-shadow inside the bank');
  }finally{env.dispose();}
});
