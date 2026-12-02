import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { createMythScenes } from '../src/myth-scenes.js';
import { mythShot } from '../src/myth-episodes.js';
import { createVectorMotionLayer } from '../src/vector-motion.js';
import { largestHudFreeRect } from '../src/myth-framing.js';
import { mythHudRects } from './fixtures/myth-hud-rects.mjs';

// SVGRenderer only needs these DOM operations. The production motion layer,
// raycaster, Projector and SVG path generator all remain real Three.js code.
class SvgElement {
  constructor(tagName) { this.tagName=tagName;this.childNodes=[];this.attributes={};this.style={};this.classList={add(){}};this.parentNode=null; }
  setAttribute(name,value) { this.attributes[name]=String(value); }
  getAttribute(name) { return this.attributes[name]; }
  appendChild(child) { child.remove();child.parentNode=this;this.childNodes.push(child);return child; }
  insertBefore(child,before) { child.remove();child.parentNode=this;const index=this.childNodes.indexOf(before);this.childNodes.splice(index<0?this.childNodes.length:index,0,child);return child; }
  removeChild(child) { const index=this.childNodes.indexOf(child);if(index>=0)this.childNodes.splice(index,1);child.parentNode=null;return child; }
  remove() { this.parentNode?.removeChild(this); }
  get childElementCount() { return this.childNodes.length; }
}
function withSvgDocument(fn) {
  const previous=globalThis.document;
  globalThis.document={createElementNS:(_,name)=>new SvgElement(name)};
  try { return fn(); } finally { if(previous===undefined)delete globalThis.document;else globalThis.document=previous; }
}
function setup(webgl) {
  const scene=new THREE.Scene(),myths=createMythScenes({parent:scene,webgl});
  scene.add(new THREE.AmbientLight(0xffffff,1));myths.replay('ixion');scene.updateMatrixWorld(true);
  return {scene,myths,wheel:myths.root.getObjectByName('ixion-wheel'),moving:myths.root.getObjectByName('myth-ixion-wheel')};
}
const isRim=mesh=>mesh.isMesh&&mesh.geometry.type==='TorusGeometry'&&[4.9,4.55].includes(mesh.geometry.parameters.radius);
const rims=wheel=>wheel.children.filter(isRim);
function cameraFor(moving,shotIndex,width,height,language='fa') {
  const shot=mythShot('ixion',shotIndex),aspect=width/height;
  const camera=new THREE.PerspectiveCamera(aspect<.85?60:43,aspect,.2,2800);
  const target=new THREE.Vector3(...shot.camera.target),offset=new THREE.Vector3(...shot.camera.position).sub(target);
  if(aspect<.85) {
    const bounds=new THREE.Box3().setFromObject(moving,true).expandByScalar(.35);
    target.copy(bounds.getCenter(new THREE.Vector3()));
    const spherical=new THREE.Spherical().setFromVector3(offset);
    spherical.phi=THREE.MathUtils.clamp(spherical.phi,Math.PI*.13,Math.PI*.43);
    const back=new THREE.Vector3().setFromSpherical(spherical).normalize();
    const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
    const frame=largestHudFreeRect({width,height,occluders:mythHudRects(width,height,language)});
    assert.ok(frame);
    const horizontal=Math.max(.25,(frame.right-frame.left)/width),vertical=Math.max(.12,(frame.bottom-frame.top)/height);
    const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));let distance=14;
    for(let i=0;i<8;i++) {
      const point=new THREE.Vector3(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z).sub(target);
      distance=Math.max(distance,point.dot(back)+Math.abs(point.dot(right))/(tangent*aspect*horizontal),point.dot(back)+Math.abs(point.dot(up))/(tangent*vertical));
    }
    offset.copy(back).multiplyScalar(distance*1.045);
    camera.setViewOffset(width,height,width/2-(frame.left+frame.right)/2,height/2-(frame.top+frame.bottom)/2,width,height);
  } else if(aspect<1.35)target.y-=offset.length()*.045;
  camera.position.copy(target).add(offset);camera.lookAt(target);camera.updateMatrixWorld(true);return camera;
}
function renderMotion(fixture,camera,width,height) {
  const host=new SvgElement('div'),canvas=new SvgElement('canvas');host.appendChild(canvas);
  const layer=createVectorMotionLayer({scene:fixture.scene,camera,canvas,roots:[fixture.moving],occluders:fixture.myths.occluders});
  layer.setSize(width,height);layer.render();
  return layer;
}
function colorFaces(layer,color) {
  const style='fill:'+new THREE.Color(color).getStyle(THREE.SRGBColorSpace);
  return layer.element.childNodes.filter(path=>path.getAttribute('style')?.includes(style)).reduce((sum,path)=>sum+(path.getAttribute('d')?.match(/M/g)||[]).length,0);
}
function worldVertices(meshes) {
  return meshes.flatMap(mesh=>{
    const attribute=mesh.geometry.getAttribute('position');
    return Array.from({length:attribute.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(attribute,i).applyMatrix4(mesh.matrixWorld));
  });
}
function faceCount(meshes) { return meshes.reduce((sum,mesh)=>sum+(mesh.geometry.index?.count||mesh.geometry.getAttribute('position').count)/3,0); }
function worldTriangles(meshes) {
  return meshes.flatMap(mesh=>{
    const attribute=mesh.geometry.getAttribute('position'),index=mesh.geometry.index,result=[];
    for(let i=0;i<(index?.count||attribute.count);i+=3)result.push([0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(attribute,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld)));
    return result;
  });
}
async function actualWorld() {
  // Use the exact renderer-independent construction boundary, as in the
  // retained-world sightline regression. The observed near pier belongs to the
  // world, so an isolated myth stage cannot reproduce that camera defect.
  const url=new URL('../src/underworld-scene.js',import.meta.url),source=readFileSync(url,'utf8');
  const scope={THREE},require=createRequire(import.meta.url);
  for(const match of source.matchAll(/^import \{([^}]+)\} from '([^']+)';/gm)) {
    const module=await import(match[2].startsWith('.')?new URL(match[2],url):pathToFileURL(require.resolve(match[2])));
    for(const name of match[1].split(',').map(name=>name.trim()))scope[name]=module[name];
  }
  const scene=new THREE.Scene();Object.assign(scope,{scene,webgl:true,materials:new Set(),motionRoots:[],occluders:[],hitTargets:[],animations:[]});
  const start=source.indexOf('  function mat('),end=source.indexOf('  const legacyWorldRoots=');
  assert.ok(start>0&&end>start);
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const build=new Function('scope',`const {${Object.keys(scope).join(',')}}=scope;\n${palette}\n${source.slice(start,end)}\nreturn {myths};`);
  const {myths}=build(scope);scene.updateMatrixWorld(true);
  return {scene,myths,wheel:myths.root.getObjectByName('ixion-wheel'),moving:myths.root.getObjectByName('myth-ixion-wheel'),dispose(){
    const resources=new Set();scene.traverse(object=>{if(object.geometry)resources.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material])if(material)resources.add(material);});
    resources.forEach(resource=>resource.dispose());scene.clear();
  }};
}

test('Ixion SVG retains exposed rim arcs when the real axle occludes the empty hub',()=>withSvgDocument(()=>{
  const native=setup(true),svg=setup(false);
  try {
    // The native whole torus deliberately reproduces the old SVG false
    // occlusion: its bounding-sphere probe sits in the empty, axle-filled hub.
    const oldCamera=cameraFor(native.moving,0,390,844);
    const oldLayer=renderMotion(native,oldCamera,390,844);
    assert.equal(colorFaces(oldLayer,'#ef4b32'),0,'the complete torus reproduces the observed missing red rim');oldLayer.destroy();
    for(const [width,height]of [[1280,800],[390,844],[320,568]])for(const shotIndex of [0,1,2]) {
      const camera=cameraFor(svg.moving,shotIndex,width,height),layer=renderMotion(svg,camera,width,height);
      try {
        assert.ok(colorFaces(layer,'#ef4b32')>28,`${shotIndex}/${width}: exposed red rim must be drawn, ${JSON.stringify(layer.getInfo())}`);
        assert.ok(colorFaces(layer,'#b19458')>28,`${shotIndex}/${width}: exposed gold rim must be drawn`);
      } finally {layer.destroy();}
    }
  } finally {native.myths.dispose();svg.myths.dispose();}
}));

test('SVG rim partition preserves native world vertices, triangles, articulated motion and owned resources',()=>{
  const native=setup(true),svg=setup(false),geometries=new Set(rims(svg.wheel).map(mesh=>mesh.geometry));
  const disposed=new Map([...geometries].map(geometry=>[geometry,0]));
  geometries.forEach(geometry=>geometry.addEventListener('dispose',()=>disposed.set(geometry,disposed.get(geometry)+1)));
  try {
    assert.equal(rims(native.wheel).length,2,'WebGL retains two rim draws');
    for(const time of [0,4,8,12,20,31.9]) {
      native.myths.update(time);svg.myths.update(time);native.scene.updateMatrixWorld(true);svg.scene.updateMatrixWorld(true);
      assert.deepEqual(native.wheel.matrixWorld.elements,svg.wheel.matrixWorld.elements,'independent narrative clock and rotation stay identical');
      for(const radius of [4.9,4.55]) {
        const a=rims(native.wheel).filter(mesh=>mesh.geometry.parameters.radius===radius),b=rims(svg.wheel).filter(mesh=>mesh.geometry.parameters.radius===radius);
        assert.equal(faceCount(a),faceCount(b),'segmentation must not add or remove wheel triangles');
        const av=worldVertices(a),bv=worldVertices(b);
        for(const [from,to]of [[av,bv],[bv,av]])for(const point of from) {
          assert.ok(to.some(other=>point.distanceTo(other)<1e-6),`rim${radius} world surface changed at${time}`);
        }
        const at=worldTriangles(a),bt=worldTriangles(b);
        for(const triangle of at)assert.ok(bt.some(other=>[0,1,2].some(shift=>triangle.every((point,index)=>point.distanceTo(other[(index+shift)%3])<1e-6))),`rim${radius} world triangle or winding changed at${time}`);
      }
      for(const side of ['left','right'])for(const part of ['wrist','foot']) {
        const name=`Ixion-binding-${side}-${part}`;
        const a=native.myths.root.getObjectByName(name),b=svg.myths.root.getObjectByName(name);
        assert.deepEqual(a.matrixWorld.elements,b.matrixWorld.elements,`${name} motion must not change`);
        const joint=svg.myths.root.getObjectByName(`Ixion-${side}-${part==='wrist'?'hand':'foot'}`);
        assert.ok(new THREE.Vector3(0,-.5,0).applyMatrix4(b.matrixWorld).distanceTo(joint.getWorldPosition(new THREE.Vector3()))<1e-6);
      }
    }
    svg.myths.dispose();svg.myths.dispose();assert.ok([...disposed.values()].every(count=>count===1),'shared arc geometries release exactly once');
  } finally {native.myths.dispose();svg.myths.dispose();}
});

test('Ixion opening exposes the full wheel around the retained world pier in desktop and portrait',async()=>{
  const fixture=await actualWorld();
  try {
    const blockers=[];fixture.scene.traverse(object=>{
      if(!object.isMesh)return;
      for(let current=object;current;current=current.parent)if(!current.visible||current===fixture.moving)return;
      if((Array.isArray(object.material)?object.material:[object.material]).some(material=>material.visible!==false&&material.colorWrite!==false&&material.opacity>.001))blockers.push(object);
    });
    assert.ok(blockers.length>2300,'include the actual world pier and regional scenery');
    for(const [width,height]of [[1280,800],[390,844],[320,568]])for(const language of ['fa','en']) {
      const camera=cameraFor(fixture.moving,0,width,height,language),hud=mythHudRects(width,height,language);
      for(let i=0;i<28;i++) {
        const angle=(i+.5)*Math.PI*2/28;
        const point=new THREE.Vector3(Math.cos(angle)*4.9,Math.sin(angle)*4.9,.27).applyMatrix4(fixture.wheel.matrixWorld);
        const ndc=point.clone().project(camera),pixel={x:(ndc.x+1)*width/2,y:(1-ndc.y)*height/2};
        assert.ok(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1,'wheel remains in frame');
        assert.ok(hud.every(rect=>pixel.x<rect.left||pixel.x>rect.right||pixel.y<rect.top||pixel.y>rect.bottom),`${width}/${language}: wheel intersects HUD`);
        const distance=point.distanceTo(camera.position),ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize(),0,distance-.04);
        assert.equal(ray.intersectObjects(blockers,false).length,0,`${width}/${language}: retained world blocks rim angle${i}`);
      }
    }
  } finally {fixture.dispose();}
});
