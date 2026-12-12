import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

// Use the actual batched terrain and figure, not an idealised torso or AABB.
// Sample all unique vertices and the centroid of every triangle of every wing
// part, including the four dark feathers; this is a sampled clearance gate.
function sampleLocal(mesh){
  const g=mesh.geometry, pos=g.getAttribute('position'), index=g.index;
  const points=new Map();
  const remember=v=>points.set(v.toArray().map(x=>x.toFixed(7)).join(','),v);
  const read=i=>new THREE.Vector3().fromBufferAttribute(pos,index?index.getX(i):i);
  for(let i=0;i<(index?.count??pos.count);i+=3){
    const a=read(i),b=read(i+1),c=read(i+2);
    remember(a);remember(b);remember(c);
    remember(a.clone().add(b).add(c).multiplyScalar(1/3));
  }
  return [...points.values()];
}

for(const webgl of [true,false])test('Tityos: wing and feather surfaces clear the actual land and giant across flap phases ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const land=env.root.getObjectByName('story-region-tityos-rock');
    assert.ok(land);
    const birds=[1,2].map(i=>env.root.getObjectByName('Tityos-vulture-'+i));
    const entries=birds.flatMap(bird=>{
      assert.ok(bird);
      const wings=bird.children.filter(o=>o.name==='vulture-wing');
      assert.equal(wings.length,2);
      return wings.flatMap(wing=>{
        const meshes=wing.children.filter(o=>o.isMesh);
        assert.equal(meshes.length,5,'one wing and four feathers');
        return meshes.map(mesh=>({bird,mesh,points:sampleLocal(mesh)}));
      });
    });
    assert.equal(entries.length,20);
    const ray=new THREE.Raycaster(), direction=new THREE.Vector3(0,-1,0);
    const origin=new THREE.Vector3(), point=new THREE.Vector3();
    const staticMeshes=[];land.traverse(o=>{if(o.isMesh)staticMeshes.push(o);});
    assert.ok(staticMeshes.length);
    const inspect=(selected=entries)=>{
      env.root.updateMatrixWorld(true);
      let min=Infinity, samples=0;
      for(const {mesh,points} of selected)for(const p of points){
        point.copy(p).applyMatrix4(mesh.matrixWorld);
        origin.set(point.x,point.y+100,point.z);
        ray.set(origin,direction);
        const hit=ray.intersectObjects(staticMeshes,false)[0];
        assert.ok(hit,'wing sample must project onto the real region');
        min=Math.min(min,point.y-hit.point.y);
        samples++;
      }
      assert.ok(samples>0);
      return min;
    };
    // Both birds have different phase offsets. Include their individual
    // extrema plus ordinary and late frames of the actual update function.
    const times=[0,1,4,9,30,86400];
    for(const i of [0,1])for(const k of [1,3])times.push((k*Math.PI/2-i)/.45);
    for(const t of times){
      env.update(t,0,true);
      assert.ok(inspect()>.20,'wing clearance at time '+t);
    }
    env.update(17,0,true);
    const saved=inspect();
    env.update(92,0,false);assert.equal(inspect(),saved);
    env.update(92,0,true);assert.ok(inspect()>.20);
    env.update(17,0,true);assert.equal(inspect(),saved);
    // Negative control: a deliberately lowered near bird must be detected.
    // This is only a temporary fixture transform; the world is not changed.
    env.update(3*Math.PI/(2*.45),0,true);
    birds[0].position.y-=2;
    assert.ok(inspect(entries.filter(e=>e.bird===birds[0]))<0,'probe must detect an introduced intersection');
    birds[0].position.y+=2;
    assert.ok(inspect()>.20,'restore the original placement');
  }finally{env.dispose();}
});
