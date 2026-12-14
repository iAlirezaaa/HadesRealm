import * as THREE from 'three';
import { TARTARUS_PASSAGE_STEPS } from './world-passages.js';

// The last tread and prison court share y=-62.8. Keep the entire authored
// tread, but give it exclusive ownership of the overlapping top surface.
// The court's sides, underside, material and solid support stay unchanged.
export function courtTopPieces(step=TARTARUS_PASSAGE_STEPS.at(-1)){
  const c=Math.cos(step.rotationY),s=Math.sin(step.rotationY);
  const tread=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
    u*=step.width/2;v*=step.depth/2;
    return [step.position[0]-139+c*u+s*v,step.position[2]+2-s*u+c*v];
  });
  const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  const area=p=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2;
  const clip=(p,a,b,sign)=>{
    const out=[];
    for(let i=0;i<p.length;i++){
      const q=p[i],v=p[(i+1)%p.length],d=cross(a,b,q)*sign,e=cross(a,b,v)*sign;
      if(d>=0)out.push(q);
      if((d>0&&e<0)||(d<0&&e>0)){const t=d/(d-e);out.push(q.map((n,k)=>n+(v[k]-n)*t));}
    }
    return out;
  };
  let remainder=[[-30.5,-16.5],[30.5,-16.5],[30.5,16.5],[-30.5,16.5]];
  const pieces=[];
  for(let i=0;i<tread.length&&remainder.length;i++){
    const a=tread[i],b=tread[(i+1)%tread.length],outside=clip(remainder,a,b,-1);
    if(outside.length>=3&&area(outside)>1e-9)pieces.push(outside);
    remainder=clip(remainder,a,b,1);
  }
  return pieces;
}

export function createTartarusCourtGeometry(){
  const box=new THREE.BoxGeometry(61,2.8,33);
  const flat=box.toNonIndexed(),pos=flat.getAttribute('position'),normal=flat.getAttribute('normal');
  const vertices=[];
  for(let i=0;i<pos.count;i+=3){
    if(normal.getY(i)>.99)continue;
    for(let j=i;j<i+3;j++)vertices.push(pos.getX(j),pos.getY(j),pos.getZ(j));
  }
  flat.dispose();box.dispose();
  const point=p=>[p[0],1.4,p[1]];
  // Polygon pieces are counter-clockwise in x/z; reverse the fan for +Y.
  for(const p of courtTopPieces())for(let i=1;i+1<p.length;i++){
    vertices.push(...point(p[0]),...point(p[i+1]),...point(p[i]));
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  return geometry;
}
