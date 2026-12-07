import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DETAIL_SITES, createRegionalDetails } from '../src/regional-detail.js';
import { WORLD_PLACES } from '../src/world-plan.js';
import { REGIONS,WORLD_BOUNDS } from '../src/world-layout.js';

test('authored detail clusters retain all twenty-seven earlier realms and preserve existing anchors',()=>{
  const ids=new Set(DETAIL_SITES.map(s=>s.id));assert.equal(ids.size,DETAIL_SITES.length);
  assert.deepEqual([...new Set(DETAIL_SITES.map(s=>s.region))].sort(),WORLD_PLACES.filter(p=>p.phase<5).map(p=>p.id).sort());
  for(const s of DETAIL_SITES){
    const [x,y,z]=s.position,r=REGIONS[s.region];
    assert.ok([x,y,z,s.scale].every(Number.isFinite));
    assert.ok(x>=WORLD_BOUNDS.minX&&x<=WORLD_BOUNDS.maxX&&z>=WORLD_BOUNDS.minZ&&z<=WORLD_BOUNDS.maxZ,s.id);
    assert.ok(Math.hypot(x-r.x,z-r.z)<=Math.max(r.radius+5,r.span/2),s.id);
    assert.ok(y>=WORLD_BOUNDS.minY&&y<=WORLD_BOUNDS.maxY,s.id);
    if(y<0)assert.ok(s.order<-4,'deep details must not overpaint the country');
  }
});
test('native and SVG detail layers have finite, bounded, material-batched geometry',()=>{
  const build=webgl=>createRegionalDetails({parent:new THREE.Scene(),webgl});
  const native=build(true),vector=build(false);
  try{
    const a=native.getInfo(),b=vector.getInfo();
    assert.equal(a.sites,DETAIL_SITES.length);assert.equal(a.regions.length,27);
    assert.equal(a.triangles,b.triangles);assert.equal(a.pieces,b.pieces);
    assert.ok(a.pieces>a.meshes);assert.ok(a.meshes<350);assert.ok(a.triangles<40000);
    assert.equal(native.occluders.length,DETAIL_SITES.length);
    for(const scene of [native,vector]){
      scene.root.updateMatrixWorld(true);
      for(const site of DETAIL_SITES){
        const group=scene.root.getObjectByName('detail-'+site.id);
        assert.ok(group,site.id);
        assert.deepEqual(group.position.toArray(),[...site.position]);
        group.traverse(o=>{if(o.isMesh){
          assert.ok(!o.isInstancedMesh);
          assert.equal(o.renderOrder,site.order);
          assert.ok([...o.geometry.getAttribute('position').array].every(Number.isFinite));
        }});
      }
    }
  }finally{native.dispose();vector.dispose();}
  assert.equal(native.getInfo().disposed,true);assert.equal(native.root.parent,null);
});
