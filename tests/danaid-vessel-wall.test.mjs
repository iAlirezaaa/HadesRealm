import test from 'node:test';
import assert from 'node:assert/strict';
import { danaidVesselWall } from '../src/danaid-vessel-wall.js';

const eps = 1e-9;
const near = (a,b) => assert.ok(Math.abs(a-b)<eps, `${a} != ${b}`);
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a.reduce((s,v,i)=>s+v*b[i],0);
const triangles = () => {
  const p=danaidVesselWall(), out=[];
  for(let i=0;i<p.length;i+=9)out.push([p.slice(i,i+3),p.slice(i+3,i+6),p.slice(i+6,i+9)]);
  return out;
};

test('Danaid wall closes all twelve seams without internal or duplicate faces',()=>{
  const faces=triangles(), edges=new Map();
  assert.equal(faces.length,96);
  for(const face of faces)for(let i=0;i<3;i++){
    const a=face[i].join(','),b=face[(i+1)%3].join(',');
    const key=[a,b].sort().join('|'), sign=a<b?1:-1;
    const [count,balance]=edges.get(key)||[0,0];edges.set(key,[count+1,balance+sign]);
  }
  for(const [count,balance] of edges.values()){assert.equal(count,2);assert.equal(balance,0);}
  assert.equal(edges.size,144);
});

test('Danaid wall keeps the authored face depths, open mouth and bottom gap, with correct winding',()=>{
  const faces=triangles();
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6, radial=[Math.sin(angle),0,Math.cos(angle)];
    for(let k=0;k<8;k++){
      const face=faces[i*8+k], n=cross(sub(face[1],face[0]),sub(face[2],face[0]));
      assert.ok(Math.hypot(...n)>eps);
      for(const p of face){
        assert.ok(p.every(Number.isFinite));
        assert.ok(Math.hypot(p[0],p[2])>=3.86);
        assert.ok(p[1]>=.6&&p[1]<=3.3);
        if(k<2)near(dot(p,radial),4.24);
        else if(k<4)near(dot(p,radial),3.86);
        else near(p[1],k<6?3.3:.6);
      }
      assert.ok(dot(n,k<2?radial:k<4?radial.map(v=>-v):[0,k<6?1:-1,0])>0);
    }
  }
});
