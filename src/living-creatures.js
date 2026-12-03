import * as THREE from 'three';
import { dreamPose } from './living-clock.js';

// Low-poly flying personifications of dreams. Their wings, scale and timed
// flight are an artistic interpretation, not an ancient zoological claim.
export function createLivingCreatures({parent,region,webgl=true}={}) {
  if(!parent?.isObject3D || !region) throw new TypeError('A region and Three.js parent are required');
  const group=new THREE.Group(); group.name='living-oneiroi'; parent.add(group);
  group.position.set(region.x,region.y,region.z);
  const geometries=new Set(), materials=new Set(), records=[], motionRoots=[];
  function geometry(g) { geometries.add(g); return g; }
  function material(color) {
    const m=webgl?new THREE.MeshStandardMaterial({color,roughness:.92,flatShading:true,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide});
    materials.add(m); return m;
  }
  const robe=geometry(new THREE.ConeGeometry(.48,1.25,5));
  const head=geometry(new THREE.OctahedronGeometry(.26,0));
  const wing=geometry(new THREE.BufferGeometry());
  wing.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0, .75,.55,-.15, 1.65,.06,-.8,
    0,0,0, 1.65,.06,-.8, .95,-.42,-.36,
    0,0,0, .95,-.42,-.36, .37,-.65,.09,
  ],3)); wing.computeVertexNormals();
  const shades=[material('#829b93'),material('#b1b4a3'),material('#8a879f')];
  const mantle=material('#50595d'),face=material('#ded7c4');
  function mesh(parent,g,m,x,y,z) {
    const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=false;o.receiveShadow=false;parent.add(o);return o;
  }
  for(let i=0;i<3;i++){
    const spirit=new THREE.Group();spirit.name='oneiros-'+(i+1);
    spirit.userData.regionId='dream-gates';spirit.userData.creatureId='oneiroi';
    spirit.userData.dynamic=true;group.add(spirit);motionRoots.push(spirit);
    const body=mesh(spirit,robe,mantle,0,-.12,0);body.rotation.z=Math.PI;
    mesh(spirit,head,face,0,.64,.1);
    const wings=[];
    for(const side of [-1,1]){
      const pivot=new THREE.Group();pivot.position.set(side*.22,.32,-.05);spirit.add(pivot);
      const blade=mesh(pivot,wing,shades[i],0,0,0);blade.scale.x=side;wings.push({pivot,side});
    }
    records.push({spirit,wings});
  }
  let destroyed=false,active=0;
  function update(stamp) {
    if(destroyed)return;
    active=0;
    records.forEach(({spirit,wings},i)=>{
      const p=dreamPose(stamp,i);spirit.visible=p.visible; if(!p.visible)return;
      active++;spirit.position.set(p.x,p.y,p.z);spirit.rotation.set(0,p.yaw,p.bank);
      spirit.scale.setScalar(Math.max(.001,p.gain)*(1.15+i*.12));
      for(const {pivot,side}of wings)pivot.rotation.z=side*p.wing;
    });
    group.updateMatrixWorld(true);
  }
  function dispose(){
    if(destroyed)return;destroyed=true;group.removeFromParent();
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  }
  return {group,motionRoots,update,dispose,getInfo:()=>({species:['oneiroi'],total:records.length,active})};
}
