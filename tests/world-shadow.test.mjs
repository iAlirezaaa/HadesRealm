import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { worldShadowSettings } from '../src/world-shadow.js';
import { createRoyalExpansionEnvironments } from '../src/royal-expansion-environments.js';
import { ROYAL_EXPANSION_VIEWS } from '../src/royal-expansion-cameras.js';
import { createMemoryEnvironments } from '../src/memory-environments.js';
import { MEMORY_VIEWS } from '../src/memory-cameras.js';

const configuration = mapSize => worldShadowSettings({mapSize,cameraSpan:510,depthRange:849,lightDirection:[-140,255,165]});

function shadowFixture() {
  const scene=new THREE.Scene();
  const environments=[createRoyalExpansionEnvironments,createMemoryEnvironments].map(create=>create({parent:scene,webgl:true}));
  scene.updateMatrixWorld(true);
  const sun=new THREE.DirectionalLight();sun.position.set(-140,255,165);sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
  Object.assign(sun.shadow.camera,{left:-255,right:255,top:255,bottom:-255,near:1,far:850});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.updateMatrices(sun);
  const camera=sun.shadow.camera,direction=camera.getWorldDirection(new THREE.Vector3()),range=camera.far-camera.near,casters=[];
  scene.traverse(object=>{
    if(!object.isMesh||!object.castShadow)return;
    // Match WebGLShadowMap's actual depth-material culling. Closed FrontSide
    // solids cast their back faces; DoubleSide floors cast both directions.
    const side=object.material.shadowSide??({[THREE.FrontSide]:THREE.BackSide,[THREE.BackSide]:THREE.FrontSide,[THREE.DoubleSide]:THREE.DoubleSide})[object.material.side];
    const caster=new THREE.Mesh(object.geometry,new THREE.MeshBasicMaterial({side}));
    caster.matrixWorld.copy(object.matrixWorld);caster.userData.source=object;casters.push(caster);
  });
  const cache=new Map();
  function depthAt(x,y,size) {
    const key=[size,x,y].join(',');if(cache.has(key))return cache.get(key);
    const origin=new THREE.Vector3((x+.5)/size*2-1,(y+.5)/size*2-1,-1).unproject(camera);
    const hit=new THREE.Raycaster(origin,direction,0,range).intersectObjects(casters,false)[0];
    const result={depth:hit?hit.distance/range:1,source:hit?.object.userData.source};cache.set(key,result);return result;
  }
  function samples(point,normal,pixel,size,settings) {
    const coord=point.clone().addScaledVector(normal,settings.normalBias).applyMatrix4(sun.shadow.matrix),taps=[];
    const fract=x=>x-Math.floor(x);
    const phi=fract(52.9829189*fract((pixel[0]+.5)*.06711056+(800-pixel[1]-.5)*.00583715))*Math.PI*2;
    // Three 0.187's PCF shader: five Vogel locations, each with four hardware
    // bilinear depth comparisons. A CPU model isolates real self-occlusion;
    // actual GPU images remain the separate visual release gate.
    for(let i=0;i<5;i++) {
      const radius=Math.sqrt((i+.5)/5)*settings.radius,theta=i*2.399963229728653+phi;
      const tx=coord.x*size+Math.cos(theta)*radius-.5,ty=coord.y*size+Math.sin(theta)*radius-.5;
      const x=Math.floor(tx),y=Math.floor(ty),fx=tx-x,fy=ty-y;
      for(const [dx,dy,weight]of[[0,0,(1-fx)*(1-fy)],[1,0,fx*(1-fy)],[0,1,(1-fx)*fy],[1,1,fx*fy]]) {
        taps.push({...depthAt(x+dx,y+dy,size),weight:weight/5});
      }
    }
    return {depth:coord.z+settings.bias,taps};
  }
  return {scene,sun,direction,depthAt,samples,dispose(){casters.forEach(c=>c.material.dispose());environments.forEach(e=>e.dispose());}};
}

test('resolution-aware PCF removes false floor self-shadows without dropping native casters',()=>{
  const fixture=shadowFixture();
  try {
    for(const[id,views]of[['charon-dock',ROYAL_EXPANSION_VIEWS],['ascalaphus-orchard',ROYAL_EXPANSION_VIEWS],['lethe',MEMORY_VIEWS]]) {
      const view=views[id].action,camera=new THREE.PerspectiveCamera(43,1280/800,.2,2800);
      camera.position.set(...view.position);camera.lookAt(...view.target);camera.updateMatrixWorld(true);
      for(const size of[2048,1024]) {
        const settings=configuration(size),before={normalBias:.06,radius:1,bias:-.0002};
        assert.equal(settings.normalBias,.12);assert.equal(settings.radius,size===2048?.5:.25);
        assert.ok(Math.abs(settings.bias-(size===2048?-.0002:-.00045))<1e-12);
        let checked=0,previousAcne=0,remainingAcne=0;
        for(let y=360;y<=660;y+=60)for(let x=330;x<=870;x+=60) {
          const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x/1280*2-1,1-y/800*2),camera);
          const hit=ray.intersectObject(fixture.scene,true)[0];
          if(!hit||!hit.object.receiveShadow||hit.object.renderOrder> -3.2)continue;
          const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);if(normal.y<.999)continue;
          const coord=hit.point.clone().applyMatrix4(fixture.sun.shadow.matrix);
          if(coord.x<0||coord.x>1||coord.y<0||coord.y>1)continue;
          const center=fixture.depthAt(Math.floor(coord.x*size),Math.floor(coord.y*size),size);
          if(center.source!==hit.object)continue;
          assert.equal(hit.object.castShadow,true);assert.equal(hit.object.receiveShadow,true);checked++;
          const acne=config=>{
            const {depth,taps}=fixture.samples(hit.point,normal,[x,y],size,config);
            return taps.some(tap=>tap.source===hit.object&&depth>tap.depth+1e-10);
          };
          if(acne(before))previousAcne++;
          if(acne(settings))remainingAcne++;
        }
        assert.ok(checked>=30,`${id} ${size}: exercise the actual exposed floor`);
        assert.ok(previousAcne>=10,`${id} ${size}: reproduce the previous false shadow`);
        assert.equal(remainingAcne,0,`${id} ${size}: ${remainingAcne}/${checked} floor points retain self-shadow acne`);
      }
    }
  }finally{fixture.dispose();}
});

test('the native harbour worker retains a contact shadow at both map resolutions',()=>{
  const fixture=shadowFixture();
  try {
    const worker=fixture.scene.getObjectByName('Harbour-rope-worker'),foot=worker.getWorldPosition(new THREE.Vector3());
    const travel=new THREE.Vector3(fixture.direction.x,0,fixture.direction.z).normalize();
    const belongsToWorker=object=>{for(let p=object;p;p=p.parent)if(p===worker)return true;return false;};
    for(const size of[2048,1024])for(const distance of[.15,.3,.45,.6,.8,1]) {
      const above=foot.clone().addScaledVector(travel,distance);above.y+=1;
      const floor=new THREE.Raycaster(above,new THREE.Vector3(0,-1,0),0,3).intersectObject(fixture.scene,true).find(hit=>hit.object.renderOrder<0&&hit.face.normal.y>.99);
      assert.ok(floor,'native worker has a receiving surface below it');
      const coord=floor.point.clone().applyMatrix4(fixture.sun.shadow.matrix);
      const caster=fixture.depthAt(Math.floor(coord.x*size),Math.floor(coord.y*size),size).source;
      assert.ok(belongsToWorker(caster),'the tested occlusion is from the actual worker');
      const {depth,taps}=fixture.samples(floor.point,new THREE.Vector3(0,1,0),[600,500],size,configuration(size));
      const lit=taps.reduce((sum,tap)=>sum+(depth<=tap.depth+1e-10?tap.weight:0),0);
      assert.ok(lit<.6,`${size}: contact ${distance} units behind feet lost its shadow (${lit} lit)`);
    }
  }finally{fixture.dispose();}
});
