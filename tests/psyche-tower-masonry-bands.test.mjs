import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

// The shaft is a radius-5.5 octagon. Test the actual batched geometry,
// not the unbatched helper transforms or a duplicate of their algorithm.
for (const webgl of [true, false]) {
  test('Psyche tower bands bear on every flat masonry face '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try {
      env.root.updateMatrixWorld(true);
      const region=env.root.getObjectByName('story-region-psyche-descent');
      const center=region.localToWorld(new THREE.Vector3(-15,.05,-14));
      const faceRadius=5.5*Math.cos(Math.PI/8);
      const atDepth=(hit,depth,p,n,label)=>{
        assert.ok(hit && Math.abs(hit.point.clone().sub(p).dot(n)-depth)<1e-4,label);
      };
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+Math.PI/8;
        const n=new THREE.Vector3(Math.sin(a),0,Math.cos(a));
        const tangent=new THREE.Vector3(Math.cos(a),0,-Math.sin(a));
        for(let j=0;j<6;j++)for(const offset of [-1.85,-.9,0,.9,1.85]){
          const p=center.clone().addScaledVector(tangent,offset);
          p.y+=3+j*3.5;
          const ray=(radius,dir,color,y=0)=>{
            const origin=p.clone().addScaledVector(n,radius);
            origin.y+=y;
            // Filter by material to isolate the shaft and its masonry bands
            // from the intentionally overlapping doorway surround.
            return new THREE.Raycaster(origin,n.clone().multiplyScalar(dir),0,.3)
              .intersectObject(region,true).find(h=>h.object.material.color.getHexString()===color);
          };
          const label=i+'/'+j+'/'+offset;
          atDepth(ray(faceRadius+.15,-1,'8d8774'),faceRadius+.035,p,n,'band front '+label);
          atDepth(ray(faceRadius-.15,1,'8d8774'),faceRadius-.035,p,n,'embedded rear '+label);
          atDepth(ray(faceRadius+.15,-1,'33332f',.08),faceRadius,p,n,'unchanged shaft '+label);
        }
      }
    } finally {env.dispose();}
  });
}
