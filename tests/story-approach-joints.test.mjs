import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

// Independent original-footprint oracle. Check the actual batched mesh from
// both materials, not just a new helper's output or an approximate AABB.
const routes={
  'danaid-court':{width:4.5,points:[[0,28],[0,19],[9,10]],joints:1},
  'tityos-rock':{width:4.2,points:[[0,30],[0,22],[18,13]],joints:1},
  'warriors-meadow':{width:4,points:[[0,36],[0,22],[2,13],[7,6],[12,-8]],joints:3},
};
function rectangles({width,points}){
  const out=[];
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),n=Math.ceil(len/2.3);
    for(let j=0;j<n;j++)out.push({x:ax+dx*(j+.5)/n,z:az+dz*(j+.5)/n,ux:dx/len,uz:dz/len,halfW:width/2,halfL:len/n*.93/2});
  }
  return out;
}
function margin(r,x,z){
  const dx=x-r.x,dz=z-r.z;
  return Math.min(r.halfW-Math.abs(dx*r.uz-dz*r.ux),r.halfL-Math.abs(dx*r.ux+dz*r.uz));
}
for(const webgl of [true,false])for(const [id,route] of Object.entries(routes)){
  test(id+': corner union preserves original coverage without duplicate tread faces ('+(webgl?'WebGL':'SVG')+')',()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      env.root.updateMatrixWorld(true);
      const origin=PHASE_FIVE_REGIONS[id],floor=STORY_EXPANSION_FOOTPRINTS[id].top,region=env.root.getObjectByName('story-region-'+id);
      const slabs=rectangles(route),stoneMeshes=region.children.filter(o=>o.isMesh&&o.renderOrder===-3.1&&o.material.color.getHexString()==='8d8774');
      assert.ok(stoneMeshes.length>0);
      const hitCount=(x,z,y,dy,target)=>new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+y,origin.z+z),new THREE.Vector3(0,dy,0)).intersectObjects(stoneMeshes,false).filter(h=>Math.abs(h.point.y-origin.y-target)<1e-4).length;
      let overlapSamples=0,covered=0,outside=0;const turns=new Set();
      // Dense off-grid probes near each bend; skip footprint boundaries to
      // avoid counting a shared triangulation edge as two surface interiors.
      for(let i=1;i<route.points.length-1;i++){
        const [cx,cz]=route.points[i];
        for(let ix=-12;ix<=12;ix++)for(let iz=-12;iz<=12;iz++){
          const x=cx+ix*.217+.0317,z=cz+iz*.223+.0593;
          const margins=slabs.map(r=>margin(r,x,z));
          if(margins.some(m=>Math.abs(m)<.0002))continue;
          const count=margins.filter(m=>m>0).length,expected=count?1:0;
          if(count>1){overlapSamples++;turns.add(i);}
          if(count)covered++;else outside++;
          assert.equal(hitCount(x,z,.35,-1,.195),expected,'top '+id+'/'+i+'/'+ix+'/'+iz);
          assert.equal(hitCount(x,z,floor-.03,1,floor-.01),expected,'bottom '+id+'/'+i+'/'+ix+'/'+iz);
        }
      }
      assert.equal(turns.size,route.joints);
      assert.ok(overlapSamples>0&&covered>0&&outside>0);
    }finally{env.dispose();}
  });
}
