import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';
import { STORY_EXPANSION_FOOTPRINTS } from '../src/story-expansion-cameras.js';

// Retain the authored centreline, stone dimensions and tread height. Sample
// the center and interior corners of every slab, including the angled legs.
const routes = {
  'orpheus-ascent': { width:5, points:[[0,31],[0,23],[0,20]] },
  'danaid-court': { width:4.5, points:[[0,28],[0,19],[9,10]] },
  'tityos-rock': { width:4.2, points:[[0,30],[0,22],[18,13]] },
  'tiresias-precinct': { width:4.4, points:[[0,26],[0,18],[0,10]] },
  'erinyes-sanctuary': { width:7, points:[[0,32],[0,22],[0,15]] },
  'warriors-meadow': { width:4, points:[[0,36],[0,22],[2,13],[7,6],[12,-8]] },
};
const near=(a,b)=>Math.abs(a-b)<1e-4;
for(const webgl of [true,false]){
  for(const [id,{width,points}] of Object.entries(routes)){
    test(id+': all approach slabs have host support and unchanged tops ('+(webgl?'WebGL':'SVG')+')',()=>{
      const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
      try {
        const origin=PHASE_FIVE_REGIONS[id], floor=STORY_EXPANSION_FOOTPRINTS[id].top;
        const region=env.root.getObjectByName('story-region-'+id);
        const ray=(x,y,z,dy)=>new THREE.Raycaster(new THREE.Vector3(origin.x+x,origin.y+y,origin.z+z),new THREE.Vector3(0,dy,0)).intersectObject(region,true);
        const hit=(hits,y,order,color)=>hits.some(h=>near(h.point.y,origin.y+y)&&h.object.renderOrder===order&&h.object.material.color.getHexString()===color);
        const floorColor=['danaid-court','tiresias-precinct','warriors-meadow'].includes(id)?'66664d':'5d5b50';
        for(let i=1;i<points.length;i++){
          const [ax,az]=points[i-1], [bx,bz]=points[i];
          const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz), n=Math.ceil(len/2.3), ux=dx/len,uz=dz/len;
          for(let j=0;j<n;j++){
            const t=(j+.5)/n,cx=ax+dx*t,cz=az+dz*t;
            for(const [lateral,longitudinal] of [[0,0],[-.4,-.4],[-.4,.4],[.4,-.4],[.4,.4]]){
              const x=cx+uz*width*lateral+ux*len/n*longitudinal;
              const z=cz-ux*width*lateral+uz*len/n*longitudinal;
              const label=id+'/'+i+'/'+j+'/'+lateral+'/'+longitudinal;
              assert.ok(hit(ray(x,floor-.02,z,1),floor-.01,-3.1,'8d8774'),'underside '+label);
              assert.ok(hit(ray(x,floor+.005,z,-1),floor,-3.4,floorColor),'host floor '+label);
              assert.ok(hit(ray(x,.3,z,-1),.195,-3.1,'8d8774'),'tread top '+label);
            }
          }
        }
      }finally{env.dispose();}
    });
  }
}
