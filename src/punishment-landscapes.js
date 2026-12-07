import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// An authored promenade connects three already-existing myth tableaux.
// It does not claim that Homer puts these figures in Hesiod's Titan prison.
export function createPunishmentLandscapes({parent,webgl=true}={}) {
  if(!parent?.isObject3D)throw new TypeError('A Three.js parent is required.');
  const root=new THREE.Group();root.name='punishment-landscapes';parent.add(root);
  const staticRoot=new THREE.Group();root.add(staticRoot);
  const geometries=new Set(),materials=new Set(),occluders=[];
  let disposed=false;
  const geometry=g=>{geometries.add(g);return g;};
  const material=color=>{const m=webgl?new THREE.MeshStandardMaterial({color,roughness:.95,flatShading:true}):new THREE.MeshLambertMaterial({color,flatShading:true});materials.add(m);return m;};
  const M={basalt:material('#292723'),stone:material('#736f62'),bone:material('#c7bba5'),bronze:material('#8f7449'),ash:material('#4b4a40')};
  const cube=geometry(new THREE.BoxGeometry(1,1,1)),shaft=geometry(new THREE.CylinderGeometry(.84,1,1,8)),rock=geometry(new THREE.IcosahedronGeometry(1,0));
  function mesh(p,g,m,x,y,z,s=[1,1,1]){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(...s);o.castShadow=o.receiveShadow=webgl;p.add(o);return o;}
  const box=(p,w,h,d,m,x,y,z)=>mesh(p,cube,m,x,y,z,[w,h,d]);
  function stage(name){const g=new THREE.Group();g.name=name;staticRoot.add(g);return g;}
  function paving(p,a,b,width=5){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from),count=Math.ceil(delta.length()/2.6);for(let i=0;i<count;i++){const q=from.clone().lerp(to,(i+.5)/count);box(p,width,.12,delta.length()/count*.9,M.stone,...q).rotation.y=Math.atan2(delta.x,delta.z);}}
  const promenade=stage('separate-human-punishment-promenade');
  // Open southern foreground keeps the human actors and their actions visible.
  paving(promenade,[77,3.57,-36],[174,3.57,-36],6);
  paving(promenade,[174,3.57,-36],[184,3.57,-13],5);
  paving(promenade,[184,3.57,-13],[195,3.57,-12],5);
  paving(promenade,[77,3.57,-36],[67,3.57,-15],5);
  for(let i=0;i<13;i++){
    const x=76+i*8.9,h=10+(i%3)*2,z=-73;
    box(promenade,2.8,.7,3,M.basalt,x,3.75,z);
    mesh(promenade,shaft,M.stone,x,4.1+h/2,z,[.8,h,.8]);
    box(promenade,2.4,.6,2.5,M.bone,x,4.1+h,z);
    if(i%4!==2)box(promenade,8.9,.7,2,M.stone,x+4.45,4.8+h,z);
  }
  // Broken backs frame the three scenes without enclosing their camera side.
  const slope=stage('sisyphus-independent-approach');
  paving(slope,[101,3.58,-36],[101,3.58,-42],6);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++)mesh(slope,rock,i%2?M.ash:M.basalt,101+side*(13+i*.7),4.4+i*.5,-45-i*5,[2.6,1.9+i*.45,3.5]);
    box(slope,1.1,1.9,1.1,M.bronze,101+side*4,4.35,-39);
  }
  const pool=stage('tantalus-independent-water-court');
  paving(pool,[155,3.58,-36],[155,3.58,-41],6);
  for(const side of [-1,1]){
    box(pool,3.2,.9,15,M.ash,155+side*13.5,3.9,-53);
    box(pool,1,1.9,1,M.bronze,155+side*4,4.35,-39);
  }
  // These markers are authored reading stations, without invented inscriptions.
  for(const x of [83,129,178]){
    box(promenade,3.2,.8,2.4,M.basalt,x,3.9,-29);
    const slab=box(promenade,2.8,.18,2.2,M.bone,x,4.35,-29);slab.rotation.x=.16;
    for(let i=0;i<3;i++)box(promenade,1.7-i*.2,.03,.08,M.bronze,x,4.55+i*.04,-29.6+i*.4);
  }
  for(const group of staticRoot.children){
    group.updateWorldMatrix(true,true);const inverse=group.matrixWorld.clone().invert(),buckets=new Map(),originals=[];
    group.traverse(o=>{if(!o.isMesh)return;let g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}for(const key of Object.keys(g.attributes))if(!['position','normal'].includes(key))g.deleteAttribute(key);if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(g);originals.push(o);});
    originals.forEach(o=>o.removeFromParent());for(const [m,parts]of buckets){const g=geometry(mergeGeometries(parts,false));parts.forEach(p=>p.dispose());mesh(group,g,m,0,0,0);}occluders.push(group);
  }
  function getInfo(){let triangles=0,meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;}});return {regions:3,tableauxReused:['sisyphus','tantalus','ixion'],triangles,meshes,disposed};}
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
  return {root,staticRoot,motionRoots:[],occluders,update(){},getInfo,dispose};
}
