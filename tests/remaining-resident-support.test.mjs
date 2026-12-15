import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

const near=(a,b)=>Math.abs(a-b)<1e-4;
const cases=[
  ['tityos-rock',Array.from({length:5},(_,i)=>['Tityos-scale-witness-'+i,(i-2)*(i%2?2.5:2),23+i%2*2,1.65+i*.025,i*.12-.3,i===2?.195:null])],
  ['tiresias-precinct',Array.from({length:9},(_,i)=>{const a=Math.PI*(1.05+i*.11);return ['Tiresias-gathered-shade-'+i,Math.cos(a)*16,Math.sin(a)*14,1.6+i%3*.07,-a-Math.PI/2,null];})],
  ['warriors-meadow',Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2;return ['warriors-meadow-shade-'+i,Math.cos(a)*20,Math.sin(a)*19,1.65+i%3*.06,-a,null];})],
];
const groundColors=new Set(['66664d','8d8774','5d5b50']);
const down=new THREE.Vector3(0,-1,0);
for(const webgl of [true,false])for(const [id,actors] of cases){
  test(id+' remaining static residents have complete sole support '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const origin=PHASE_FIVE_REGIONS[id],floor=STORY_EXPANSION_FOOTPRINTS[id].top;
      const region=env.root.getObjectByName('story-region-'+id);
      assert.ok(region);
      for(const [name,x,z,height,yaw,raised] of actors){
        const actor=env.root.getObjectByName(name),anchor=env.anchors[name],surface=origin.y+(raised??floor);
        assert.ok(actor&&anchor,name+' exists');
        assert.ok(near(actor.position.x,x)&&near(actor.position.z,z)&&near(actor.rotation.y,yaw)&&near(actor.scale.x,height/1.7),name+' authored horizontal pose');
        assert.ok(near(anchor.bounds[0][1],surface),name+' pre-batch minimum is at support');
        // Include near-edge samples of both actual rectangular sole meshes.
        for(const side of [-1,1])for(const dx of [-.079,-.04,0,.04,.079])for(const dz of [-.144,-.0725,0,.0725,.144]){
          const p=actor.localToWorld(new THREE.Vector3(side*.14+dx,0,.08+dz));
          // Sample from above both ground and paving: a below-sole ray alone
          // could miss a slab intruding from above the original foot.
          const higher=new THREE.Raycaster(new THREE.Vector3(p.x,origin.y+.35,p.z),down).intersectObject(region,true).find(h=>groundColors.has(h.object.material.color.getHexString()));
          assert.ok(higher&&near(higher.point.y,surface),name+' one consistent supporting surface across both feet');
          const hit=new THREE.Raycaster(p.clone().add(new THREE.Vector3(0,.025,0)),down).intersectObject(region,true)[0];
          assert.ok(hit&&near(hit.point.y,surface),name+' actual contact ray');
          assert.ok(near(p.y,surface),name+' sole neither buried nor floating');
        }
      }
    }finally{env.dispose();}
  });
}
