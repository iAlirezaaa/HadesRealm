import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';

const pillars={
  'forgetfulness-seats':[-20.5,-14,0,14,20.5].map(x=>[x,-18,x===0?16:12,.85,.4]),
  'danaid-court':[-1,1].flatMap(s=>Array.from({length:4},(_,i)=>[s*22,-18+i*9,10+i%2*2,.65,.05])),
  'erinyes-sanctuary':Array.from({length:7},(_,i)=>{const a=Math.PI*(1.07+i*.145);return [Math.cos(a)*24,Math.sin(a)*23,17+i%3*4,1.1,1.7];})
};
const close=(a,b)=>Math.abs(a-b)<1e-4;
for(const webgl of [true,false])for(const [id,columns] of Object.entries(pillars)){
  test(id+' five bands per column contact the tapered shaft '+(webgl?'WebGL':'SVG'),()=>{
    const env=createStoryExpansionEnvironments({parent:new THREE.Scene(),webgl});
    try{
      const region=env.root.getObjectByName('story-region-'+id);
      region.updateWorldMatrix(true,true);
      const cut=region.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='5d5b50');
      const stone=region.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='8d8774');
      const vertices=cut.flatMap(o=>{
        const p=o.geometry.getAttribute('position'),a=[];
        for(let i=0;i<p.count;i++)a.push([p.getX(i),p.getY(i),p.getZ(i)]);
        return a;
      });
      for(const [x,z,h,r,y] of columns)for(let j=0;j<5;j++){
        const bandY=y+.8+j*(h-1)/4,front=z+r*.78+.03;
        const corners=vertices.filter(v=>close(Math.abs(v[0]-x),r*.9)&&close(Math.abs(v[1]-bandY),.035)&&v[2]>z&&v[2]<z+r+ .2);
        assert.ok(corners.length>=8,'band geometry present');
        const rear=Math.min(...corners.map(v=>v[2])),actualFront=Math.max(...corners.map(v=>v[2]));
        assert.ok(close(actualFront,front),'original front edge preserved');
        for(const dx of [-.01,0,.01])for(const dy of [-.034,0,.034]){
          const start=region.localToWorld(new THREE.Vector3(x+dx,bandY+dy,z+r+ .2));
          const ray=new THREE.Raycaster(start,new THREE.Vector3(0,0,-1),0,r+ .2);
          const hit=ray.intersectObjects(stone,false)[0];
          assert.ok(hit,'shaft front exists at band height');
          const shaftZ=region.worldToLocal(hit.point.clone()).z;
          assert.ok(rear<shaftZ-.005,id+' unsupported band '+j+' at '+x+','+z+': '+(rear-shaftZ));
        }
      }
    }finally{env.dispose();}
  });
}
