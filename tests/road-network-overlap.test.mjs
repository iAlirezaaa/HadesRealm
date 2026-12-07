import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_CONNECTIONS, stripSections } from '../src/world-geography.js';
import { roadDecksByRoute, stripVertices } from '../src/world-relief.js';

// Independent triangle intersection oracle: no use of production clipping.
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function polygonArea(p){
  if(p.length<3)return 0;
  let sum=0;
  for(let i=1;i<p.length-1;i++)sum+=cross(p[0],p[i],p[i+1]);
  return Math.abs(sum)/2;
}
function intersect(a,b){
  let p=a;
  const sign=Math.sign(cross(b[0],b[1],b[2]));
  if(!sign)return 0;
  for(let i=0;i<3&&p.length;i++){
    const x=b[i],y=b[(i+1)%3],out=[];
    for(let j=0;j<p.length;j++){
      const u=p[j],v=p[(j+1)%p.length];
      const du=sign*cross(x,y,u),dv=sign*cross(x,y,v);
      if(du>=0)out.push(u);
      if((du<0&&dv>0)||(du>0&&dv<0)){
        const t=du/(du-dv);
        out.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);
      }
    }
    p=out;
  }
  return polygonArea(p);
}
const faces=v=>Array.from({length:v.length/9},(_,i)=>v.slice(i*9,i*9+9));
const flat=t=>Math.max(t[1],t[4],t[7])-Math.min(t[1],t[4],t[7])<1e-9;
function prepare(v){
  return faces(v).filter(flat).map(t=>{
    const p=[[t[0],t[2]],[t[3],t[5]],[t[6],t[8]]];
    return {p,y:t[1],x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),
      z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))};
  }).filter(t=>polygonArea(t.p)>1e-10);
}
function duplicateArea(a,b){
  let sum=0;
  for(const x of a)for(const y of b){
    if(Math.abs(x.y-y.y)>=1e-9||x.x1<=y.x0||y.x1<=x.x0||x.z1<=y.z0||y.z1<=x.z0)continue;
    sum+=intersect(x.p,y.p);
  }
  return sum;
}
test('All authored road decks prevent duplicate coplanar paving between distinct routes',()=>{
  const raw=new Map(WORLD_CONNECTIONS.map(r=>[r.id,stripVertices(stripSections(r.points,r.width,2.5))]));
  const decks=roadDecksByRoute();
  assert.equal(decks.size,raw.size);
  const prepared=[...decks].map(([id,v])=>{
    assert.ok(raw.has(id)&&v.length>0&&v.length%9===0&&v.every(Number.isFinite),id);
    assert.deepEqual(faces(v).filter(t=>!flat(t)),faces(raw.get(id)).filter(t=>!flat(t)),id+' climbing faces');
    return [id,prepare(v)];
  });
  // Negative control proves the oracle catches the previously measured defect.
  assert.ok(duplicateArea(prepare(raw.get('judgement-to-east')),prepare(raw.get('punishment-approach')))>50);
  const overlaps=[];
  let pairs=0,maxArea=0;
  for(let i=0;i<prepared.length;i++)for(let j=i+1;j<prepared.length;j++){
    const [a,x]=prepared[i],[b,y]=prepared[j],area=duplicateArea(x,y);
    pairs++;maxArea=Math.max(maxArea,area);
    if(area>1e-6)overlaps.push({a,b,area});
  }
  assert.equal(pairs,raw.size*(raw.size-1)/2);
  assert.deepEqual(overlaps,[]);
  console.log({routes:raw.size,pairs,maxArea});
});
