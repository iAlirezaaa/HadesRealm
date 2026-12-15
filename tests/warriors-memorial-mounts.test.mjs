import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

const id='warriors-meadow',origin=PHASE_FIVE_REGIONS[id];
const near=(a,b)=>Math.abs(a-b)<1e-4;
for(const webgl of [true,false]){
  const mode=webgl?'WebGL':'SVG';
  const probe=(fn)=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const region=env.root.getObjectByName('story-region-'+id);
      const ray=(p,d)=>new THREE.Raycaster(new THREE.Vector3(origin.x+p[0],origin.y+p[1],origin.z+p[2]),new THREE.Vector3(...d)).intersectObject(region,true);
      const hit=(hits,axis,v,color)=>hits.some(h=>near(h.point[axis],origin[axis]+v)&&h.object.material.color.getHexString()===color);
      fn(ray,hit);
    }finally{env.dispose();}
  };
  test('Warriors meadow: five memorials grounded, crowns preserved ('+mode+')',()=>probe((ray,hit)=>{
    for(let i=0;i<5;i++){
      const x=-25+i*3.4,z=-12+i%2*4;
      for(const [dx,dz] of [[0,0],[.8,.4],[-.8,.4],[.8,-.4],[-.8,-.4]]){
        assert.ok(hit(ray([x+dx,.04,z+dz],[0,1,0]),'y',.05,'5d5b50'),'stele base '+i);
        assert.ok(hit(ray([x+dx,.06,z+dz],[0,-1,0]),'y',.05,'66664d'),'regional floor '+i);
      }
      assert.ok(hit(ray([x,5,z],[0,-1,0]),'y',3.775+i%2,'8d8774'),'crown '+i);
    }
  }));
  test('Warriors meadow: five shield mounts join stone and shield ('+mode+')',()=>probe((ray,hit)=>{
    for(let i=0;i<5;i++){
      const x=-25+i*3.4,z=-12+i%2*4;
      assert.ok(hit(ray([x,1.15,z+.49],[0,0,1]),'z',z+.5,'87744f'),'mount rear '+i);
      assert.ok(hit(ray([x,1.15,z+.96],[0,0,-1]),'z',z+.95,'87744f'),'mount front '+i);
      assert.ok(hit(ray([x,1.15,z+.6],[0,0,-1]),'z',z+.55,'5d5b50'),'stone face '+i);
      assert.ok(hit(ray([x,1.15,z+.90],[0,0,1]),'z',z+.935,'87744f'),'shield rear '+i);
      assert.ok(hit(ray([x,1.5,z+.725],[0,-1,0]),'y',1.4,'87744f'),'mount top '+i);
      assert.ok(hit(ray([x,1.15,z+1.2],[0,0,-1]),'z',z+1.065,'87744f'),'shield front preserved '+i);
    }
  }));
}
