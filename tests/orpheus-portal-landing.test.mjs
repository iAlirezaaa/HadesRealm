import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

const id='orpheus-ascent',origin=PHASE_FIVE_REGIONS[id];
const near=(a,b)=>Math.abs(a-b)<1e-4;
const has=(hits,color,axis,value)=>hits.some(h=>h.object.material.color.getHexString()===color&&near(h.point[axis],origin[axis]+value));
for(const webgl of [true,false])test(`Orpheus portal: grounded piers and continuous upper landing (${webgl?'WebGL':'SVG'})`,()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const region=env.root.getObjectByName('story-region-'+id);
    const ray=(point,direction)=>new THREE.Raycaster(
      new THREE.Vector3(origin.x+point[0],origin.y+point[1],origin.z+point[2]),
      new THREE.Vector3(...direction)).intersectObject(region,true);
    // All 28 original tread heights remain unchanged.
    for(let i=0;i<28;i++){
      assert.ok(has(ray([0,10,20-i*1.35],[0,-1,0]),'8d8774','y',.05+.20+i*.32),'tread '+i);
    }
    // Each previously overlapping .07-wide strip must now have a single
    // visible side face. Probe both sides below the lower tread top, away
    // from the triangle diagonals and the nosing.
    for(let i=0;i<27;i++){
      const z=20-(i+1)*1.35+.71-.035;
      const y=.05+(.20+i*.32)*.37;
      for(const side of [-1,1]){
        const sideHits=ray([side*4.1,y,z],[-side,0,0]).filter(h=>
          h.object.material.color.getHexString()==='8d8774'&&near(h.point.x,origin.x+side*4.05));
        assert.equal(sideHits.length,1,'single stair side surface at joint '+i+' side '+side);
      }
    }
    // Probe either side of the shared stair/landing edge, and the open portal.
    for(const z of [-17.15,-17.17,-19,-21,-23.3]){
      assert.ok(has(ray([0,12,z],[0,-1,0]),'8d8774','y',8.89),'continuous landing at z='+z);
      assert.ok(has(ray([0,.04,z],[0,1,0]),'8d8774','y',.05),'solid base at z='+z);
    }
    // The regional floor supports the new solid, which supports both piers.
    const floor=region.children.filter(o=>o.isMesh&&o.renderOrder===-3.4);
    assert.equal(floor.length,1);
    for(const x of [-7.4,7.4]){
      const ground=new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+12,origin.z-21),new THREE.Vector3(0,-1,0)).intersectObjects(floor,false);
      assert.ok(ground.some(h=>near(h.point.y,origin.y+.05)),'host floor');
      assert.ok(has(ray([x,.04,-21],[0,1,0]),'8d8774','y',.05),'landing base');
      assert.ok(has(ray([x,8.90,-21],[0,-1,0]),'8d8774','y',8.89),'landing surface under pier');
      assert.ok(has(ray([x,8.88,-21],[0,1,0]),'33332f','y',8.89),'pier foot rests on landing');
      assert.ok(has(ray([x,23.7,-21],[0,-1,0]),'33332f','y',23.6),'pier crown preserved');
    }
  }finally{env.dispose();}
});
