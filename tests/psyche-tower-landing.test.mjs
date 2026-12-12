import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

const id='psyche-descent',origin=PHASE_FIVE_REGIONS[id];
const near=(a,b)=>Math.abs(a-b)<1e-4;
const has=(hits,color,axis,value)=>hits.some(h=>h.object.material.color.getHexString()===color&&near(h.point[axis],origin[axis]+value));
for(const webgl of [true,false])test(`Psyche tower: grounded upper landing, supported facade and aligned sill (${webgl?'WebGL':'SVG'})`,()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const region=env.root.getObjectByName('story-region-'+id);
    const ray=(point,direction)=>new THREE.Raycaster(
      new THREE.Vector3(origin.x+point[0],origin.y+point[1],origin.z+point[2]),
      new THREE.Vector3(...direction)).intersectObject(region,true);
    // Retain the entire original height sequence and the lower route.
    for(let i=0;i<18;i++){
      const x=i===0?-15:-14+i*.68,z=i===0?-7.3125:-6.8+i*1.23;
      assert.ok(has(ray([x,8,z],[0,-1,0]),'8d8774','y',.05+6.1-i*.33),'tread '+i);
    }
    // Both tread footprints share this seam; the landing is not a detached slab.
    assert.ok(has(ray([-14,-.05+8,-6.185],[0,-1,0]),'8d8774','y',6.15),'upper tread overlaps next step in plan');
    assert.ok(has(ray([-14,5.99,-6.185],[0,-1,0]),'8d8774','y',5.82),'next step under seam');
    for(const x of [-16.2,-15,-13.8]){
      assert.ok(has(ray([x,8,-8.35],[0,-1,0]),'8d8774','y',6.15),'walkable landing reaches facade at x='+x);
      assert.ok(has(ray([x,6.1,-8.43],[0,1,0]),'191b1b','y',6.15),'door bottom shares tread elevation');
      const front=ray([x,6.25,-8.34],[0,0,-1]),rear=ray([x,6.25,-12],[0,0,1]);
      assert.ok(has(front,'191b1b','z',-8.4),'door front exists');
      assert.ok(has(rear,'191b1b','z',-8.52),'door back overlaps masonry by .02');
      assert.ok(has(front,'5d5b50','z',-8.5)&&has(rear,'5d5b50','z',-10.2),'masonry behind panel');
      assert.ok(front.some(h=>h.object.material.color.getHexString()==='33332f'&&h.point.z>origin.z-10.2&&h.point.z<=origin.z-8.5+1e-4),'masonry intersects the real octagonal tower, not empty air');
    }
    // The ground still supports the full-height stone stair rather than an airborne landing.
    const floor=region.children.filter(o=>o.isMesh&&o.renderOrder===-3.4);
    assert.equal(floor.length,1);
    for(const z of [-8.35,-7.3125,-6.2]){
      assert.ok(has(ray([-15,.04,z],[0,1,0]),'8d8774','y',.05),'solid landing base meets floor');
      const floorHit=new THREE.Raycaster(new THREE.Vector3(origin.x-15,origin.y+8,origin.z+z),new THREE.Vector3(0,-1,0)).intersectObjects(floor,false);
      assert.ok(floorHit.some(h=>near(h.point.y,origin.y+.05)),'host floor exists below landing');
    }
  }finally{env.dispose();}
});

// The earlier landing test covered all tread centres but only the first
 // seam and the upper landing foundations. Cover the remaining full run.
for(const webgl of [true,false])test(`Psyche tower: all 17 stair seams and 18 foundations are connected (${webgl?'WebGL':'SVG'})`,()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const region=env.root.getObjectByName('story-region-'+id);
    env.root.updateMatrixWorld(true);
    const floor=region.children.filter(o=>o.isMesh&&o.renderOrder===-3.4);
    assert.equal(floor.length,1);
    const ray=(x,y,z,dy,objects=[region])=>new THREE.Raycaster(
      new THREE.Vector3(origin.x+x,origin.y+y,origin.z+z),new THREE.Vector3(0,dy,0)
    ).intersectObjects(objects,true);
    // Independent authored dimensions: preserve the existing visible profile.
    const steps=Array.from({length:18},(_,i)=>{
      const x=i===0?-15:-14+i*.68;
      const z=i===0?-7.3125:-6.8+i*1.23;
      const depth=i===0?2.375:1.35;
      return {x,z,left:x-2.55,right:x+2.55,back:z-depth/2,front:z+depth/2,top:6.15-i*.33};
    });
    for(const [i,step] of steps.entries()){
      const inset=.2;
      const points=[[step.x,step.z],[step.left+inset,step.back+inset],
        [step.right-inset,step.back+inset],[step.left+inset,step.front-inset],
        [step.right-inset,step.front-inset]];
      for(const [x,z] of points){
        assert.ok(has(ray(x,.04,z,1),'8d8774','y',.05),'stone base '+i+' at '+[x,z]);
        assert.ok(ray(x,.055,z,-1,floor).some(h=>near(h.point.y,origin.y+.05)),
          'terrain support '+i+' at '+[x,z]);
      }
      if(i===0)continue;
      const upper=steps[i-1],left=Math.max(upper.left,step.left),right=Math.min(upper.right,step.right);
      assert.ok(right-left>3.4&&upper.front-step.back>.1,'positive seam footprint '+i);
      // Test the actual stone faces across the shared width. The overlap
      // is intentionally buried; the next visible tread remains outside it.
      for(const x of [left+.15,(left+right)/2,right-.15]){
        const z=(upper.front+step.back)/2;
        assert.ok(has(ray(x,upper.top+.1,z,-1),'8d8774','y',upper.top),'upper seam '+i+' at '+x);
        assert.ok(has(ray(x,(upper.top+step.top)/2,z,-1),'8d8774','y',step.top),'lower seam '+i+' at '+x);
        assert.ok(has(ray(x,upper.top+.1,upper.front+.04,-1),'8d8774','y',step.top),'exposed next tread '+i+' at '+x);
      }
    }
  }finally{env.dispose();}
});
