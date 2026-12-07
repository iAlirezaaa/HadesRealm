import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

const id = 'psyche-descent';
const near = (a,b) => Math.abs(a-b)<1e-4;

for (const webgl of [true,false]) test(`Psyche regional paving: grounded slabs, non-overlapping seams and real stair connection (${webgl?'WebGL':'SVG'})`,()=>{
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try {
    const region=env.root.getObjectByName('story-region-'+id);
    const paving=region.children.filter(o=>o.isMesh&&o.renderOrder===-3.1&&o.material.color.getHexString()==='8d8774');
    const floor=region.children.filter(o=>o.isMesh&&o.renderOrder===-3.4);
    assert.equal(paving.length,1);assert.equal(floor.length,1);
    const mesh=paving[0],attr=mesh.geometry.getAttribute('position');
    assert.equal(attr.count,11*36,'all eleven individual boxes must be present in the batch');
    const axis=new THREE.Vector3(1.6,0,-23).normalize();
    const origin=PHASE_FIVE_REGIONS[id],floorY=STORY_EXPANSION_FOOTPRINTS[id].top;
    const spans=[];
    for(let offset=0;offset<attr.count;offset+=36){
      const points=Array.from({length:36},(_,i)=>new THREE.Vector3().fromBufferAttribute(attr,offset+i));
      const minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
      assert.ok(near(minY,floorY-.01),'slab must penetrate its host by .01');
      assert.ok(near(maxY,.195),'visible tread elevation must be preserved');
      const along=points.map(p=>p.dot(axis)),lo=Math.min(...along),hi=Math.max(...along);
      spans.push([lo,hi]);
      const center=new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
      const ray=new THREE.Raycaster(new THREE.Vector3(origin.x+center.x,origin.y+1,origin.z+center.z),new THREE.Vector3(0,-1,0));
      assert.ok(ray.intersectObjects(floor,false).some(h=>near(h.point.y,origin.y+floorY)),'real floor must support each tread');
      assert.ok(ray.intersectObject(mesh,false).some(h=>near(h.point.y,origin.y+.195)),'real tread surface must be reachable');
    }
    spans.sort((a,b)=>a[0]-b[0]);
    for(let i=1;i<spans.length;i++)assert.ok(spans[i][0]-spans[i-1][1]>.1,'adjacent slabs must not overlap or z-fight');
    const contact=new THREE.Raycaster(new THREE.Vector3(origin.x-.1,origin.y+2,origin.z+14),new THREE.Vector3(0,-1,0)).intersectObject(region,true);
    assert.ok(contact.some(h=>h.object===mesh&&near(h.point.y,origin.y+.195)),'approach must reach the stair footprint');
    assert.ok(contact.some(h=>near(h.point.y,origin.y+.54)),'actual last stair tread must meet the approach');
  }finally{env.dispose();}
});
