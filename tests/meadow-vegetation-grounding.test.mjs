import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

const id='warriors-meadow',origin=PHASE_FIVE_REGIONS[id],floor=STORY_EXPANSION_FOOTPRINTS[id].top;
// Independently recorded inset coordinates for the three outlying clumps.
// All 86 other clumps must remain at their original seeded positions.
const inset=new Map([[0,[-32.825150792,-29.928813957]],[20,[29.517282974,32.469011272]],[89,[29.430101288,-29.430101288]]]);
function check(webgl,fn){
  const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
  try{
    const region=env.root.getObjectByName('story-region-'+id);
    const hits=(x,z,start,dy,color)=>new THREE.Raycaster(
      new THREE.Vector3(origin.x+x,origin.y+start,origin.z+z),new THREE.Vector3(0,dy,0)
    ).intersectObject(region,true).filter(h=>h.object.material.color.getHexString()===color).map(h=>h.point.y-origin.y);
    fn(hits,env.stats,region);
  }finally{env.dispose();}
}
for(const webgl of [true,false]){
  const mode=webgl?'WebGL':'SVG';
  test('meadow tree trunks reach the ground '+mode,()=>check(webgl,(hits,stats)=>{
    assert.equal(stats.trees,10);
    for(let i=0;i<10;i++){
      const a=Math.PI*(1.05+i*.09),x=Math.cos(a)*32,z=Math.sin(a)*30;
      assert.ok(hits(x,z,floor+.01,-1,'66664d').some(y=>Math.abs(y-floor)<1e-4),'tree ground '+i);
      assert.ok(hits(x,z,floor-.1,1,'545344').some(y=>Math.abs(y-floor)<1e-4),'tree base '+i);
    }
  }));
  test('meadow grass roots lie on supported terrain '+mode,()=>check(webgl,(hits)=>{
    let count=0;
    for(let i=0;i<100;i++){
      const rawX=-34+(i*17%69),rawZ=-31+(i*23%66);
      if(Math.abs(rawX)<7&&rawZ>0)continue;
      const [x,z]=inset.get(i)||[rawX,rawZ];count++;
      for(const [dx,color] of [[0,'777b58'],[-.12,'64694f']]){
        assert.ok(hits(x+dx,z,floor+.01,-1,'66664d').some(y=>Math.abs(y-floor)<1e-4),'clump ground '+i);
        assert.ok(hits(x+dx,z,floor-.1,1,color).some(y=>y>=floor-.08&&y<=floor+1e-4),'clump root '+i+' '+color);
      }
    }
    assert.equal(count,89);
  }));
  test('meadow grass blade bases and tips remain within terrain boundary '+mode,()=>check(webgl,(_hits,_stats,region)=>{
    const outline=STORY_EXPANSION_FOOTPRINTS[id].outline;
    const inside=(x,z)=>outline.every(([ax,az],i)=>{
      const [bx,bz]=outline[(i+1)%outline.length];
      return (bx-ax)*(z-az)-(bz-az)*(x-ax)>=-1e-4;
    });
    let blades=0;
    region.traverse(mesh=>{
      if(!mesh.isMesh||!['777b58','64694f'].includes(mesh.material.color.getHexString()))return;
      const p=mesh.geometry.getAttribute('position');
      // Ground-level vegetation only; upper tree foliage is not a root.
      for(let i=0;i<p.count;i++){
        const v=new THREE.Vector3().fromBufferAttribute(p,i);mesh.localToWorld(v);
        if(v.y-origin.y>1.05)continue;
        blades++;
        assert.ok(inside(v.x-origin.x,v.z-origin.z),'vegetation vertex outside floor');
      }
    });
    assert.ok(blades>0);
  }));
}
