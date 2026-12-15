import test from 'node:test';
import assert from 'node:assert/strict';
import {pouringMouthGeometry,POUR_LIP,POUR_CLEARANCE,POUR_MID_Y} from '../src/danaid-pouring-mouth.mjs';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const triangles=a=>Array.from({length:a.length/9},(_,i)=>Array.from({length:3},(_,j)=>a.slice(i*9+j*3,i*9+j*3+3)));
const key=p=>p.map(x=>Math.round(x*1e8)).join(',');
test('pouring neck and rim form a connected annular shell with a genuine aperture',()=>{
  const {neck,rim}=pouringMouthGeometry(),faces=triangles([...neck,...rim]);
  assert.equal(faces.length,112);
  const edges=new Map();
  for(const [a,b,c] of faces){
    const n=cross(sub(b,a),sub(c,a));assert.ok(Math.hypot(...n)>1e-7);
    const center=a.map((x,i)=>(x+b[i]+c[i])/3),radius=Math.hypot(center[0],center[2]);
    if(Math.abs(n[1])<1e-8){
      // Outer normals point outwards; inner normals face the aperture.
      assert.ok((radius>.14?1:-1)*dot(n,[center[0],0,center[2]])>0);
    }else if(Math.abs(center[1]-1.045)<1e-8)assert.ok(n[1]>0);
    else assert.ok(n[1]<0);
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      const k=key(p),l=key(q),id=[k,l].sort().join('|');
      const e=edges.get(id)||[];e.push(k<l?1:-1);edges.set(id,e);
    }
    // For all faces, the centroid stays outside the guaranteed inradius.
    assert.ok(radius>=.13*Math.cos(Math.PI/8)-1e-8);
  }
  for(const e of edges.values())assert.deepEqual(e.length===2?e[0]+e[1]:e.length,0,'watertight walls with opposite edge winding');
});
test('pouring leaves the lowest lip, outward and below its previous world elevation',()=>{
  const x=-.8,z=-.46;
  const vertical=p=>Math.cos(x)*(Math.sin(z)*p[0]+Math.cos(z)*p[1])-Math.sin(x)*p[2];
  const old=[0,1.05,0];
  assert.ok(vertical(old)>vertical(POUR_LIP)+.14);
  for(let i=0;i<8;i++)assert.ok(vertical(POUR_LIP)<=vertical([.27*Math.sin(i*Math.PI/4),1.045,.27*Math.cos(i*Math.PI/4)])+1e-10);
  let previous=POUR_LIP;
  for(const p of POUR_CLEARANCE){assert.ok(Math.hypot(p[0],p[2])>.48);assert.ok(vertical(p)<vertical(previous));previous=p;}
  assert.equal(POUR_MID_Y,3.05);
});
