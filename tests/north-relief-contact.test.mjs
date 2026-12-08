import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls } from '../src/population-plan.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';
import { terrainReliefVertices } from '../src/world-relief.js';
import { WORLD_LANDFORMS } from '../src/world-geography.js';

const id = 'asphodel-north';
const input = {districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES};
const land = WORLD_LANDFORMS.find(l=>l.id==='unified-mainland');
const district = CROWD_DISTRICTS.find(d=>d.id===id);
const bare = {...input,districts:input.districts.map(d=>d.id===id?{...d,exclusions:[]}:d)};
// Use the actual clipped relief triangles, rounded exactly as the renderer
// stores its positions. Ignore vertical retaining walls in this height probe.
const vertices = terrainReliefVertices().map(Math.fround);
const triangles = [];
for(let i=0;i<vertices.length;i+=9) {
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=vertices.slice(i,i+9);
  const den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
  const minX=Math.min(ax,bx,cx),maxX=Math.max(ax,bx,cx);
  const minZ=Math.min(az,bz,cz),maxZ=Math.max(az,bz,cz);
  if(Math.abs(den)<1e-9||maxX<district.x-district.radiusX-.4||
    minX>district.x+district.radiusX+.4||maxZ<district.z-district.radiusZ-.4||
    minZ>district.z+district.radiusZ+.4)continue;
  triangles.push({ax,ay,az,bx,by,bz,cx,cy,cz,den,minX,maxX,minZ,maxZ});
}
function surface(x,z) {
  let top=land.top;
  for(const t of triangles) {
    const {ax,ay,az,bx,by,bz,cx,cy,cz,den,minX,maxX,minZ,maxZ}=t;
    if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
    const a=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den;
    const b=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den;
    if(a>=-1e-9&&b>=-1e-9&&a+b<=1+1e-9)top=Math.max(top,a*ay+b*by+(1-a-b)*cy);
  }
  return top;
}
const local=plan=>plan.records.filter(p=>p.zoneId===id);
const probes=p=>[[p.x,p.z],...Array.from({length:8},(_,i)=>[
  p.x+.4*Math.cos(i*Math.PI/4),p.z+.4*Math.sin(i*Math.PI/4)])];
test('The Elysian relief actually buries the old northern Asphodel crowd',()=>{
  const old=local(createPopulationPlan({...bare,seed:42}));
  assert.ok(old.some(p=>surface(p.x,p.z)>4.5),'negative control must intersect the actual relief');
});
test('Northern Asphodel avoids raised relief and preserves identities in both render plans',()=>{
  for(const seed of [3173,1,42,112,20261208,4294967295,...Array.from({length:15},(_,i)=>100+i)]) {
    const before=createPopulationPlan({...bare,seed}),after=createPopulationPlan({...input,seed});
    const people=local(after),previous=local(before);
    assert.equal(after.total,4800);
    assert.equal(people.length,540);
    assert.deepEqual(after.distribution,before.distribution);
    assert.deepEqual(after.records.filter(p=>p.zoneId!==id),before.records.filter(p=>p.zoneId!==id));
    assert.deepEqual(local(createVectorPopulationPlan(after)),people);
    assert.equal(selectMovingSouls(createVectorPopulationPlan(after)).length,48);
    for(let i=0;i<people.length;i++){
      const p=people[i],old=previous[i];
      assert.deepEqual({...p,x:old.x,z:old.z},old);
      for(const [x,z] of probes(p))assert.ok(surface(x,z)<=3.48,seed+' '+p.id+' elevated terrain');
      for(let j=0;j<i;j++)assert.ok(Math.hypot(p.x-people[j].x,p.z-people[j].z)>=.75);
      for(const q of after.records)if(!q.route&&q.zoneId!==id)
        assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=.65);
    }
  }
});
