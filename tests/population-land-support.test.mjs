import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls } from '../src/population-plan.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';
import { WORLD_LANDFORMS } from '../src/world-geography.js';
import { terrainReliefVertices, roadDecksByRoute } from '../src/world-relief.js';

// LIVE-01-LAND-SUPPORT: actual shared land outline, holes, relief and road
// triangles, not only the nominal root height. This is a horizontal footprint
// and height regression; it does not prove full mesh/robe/foot contact.
function inside(x,z,outline) {
  let hit=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [ax,az]=outline[i], [bx,bz]=outline[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
  }
  return hit;
}
function landAt(x,z,lands=WORLD_LANDFORMS) {
  return Math.max(-Infinity,...lands.filter(l=>inside(x,z,l.outline)&&
    !(l.holes||[]).some(h=>inside(x,z,h))).map(l=>l.top));
}
function triangles(vertices) {
  const result=[];
  for(let i=0;i<vertices.length;i+=9){
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=vertices.slice(i,i+9).map(Math.fround);
    const den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
    if(Math.abs(den)<1e-9)continue;
    result.push({ax,ay,az,bx,by,bz,cx,cy,cz,den,
      minX:Math.min(ax,bx,cx),maxX:Math.max(ax,bx,cx),
      minZ:Math.min(az,bz,cz),maxZ:Math.max(az,bz,cz)});
  }
  return result;
}
function topAt(x,z,base,faces) {
  let top=base;
  for(const t of faces){
    const {ax,ay,az,bx,by,bz,cx,cy,cz,den,minX,maxX,minZ,maxZ}=t;
    if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
    const a=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den;
    const b=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den;
    if(a>=-1e-9&&b>=-1e-9&&a+b<=1+1e-9)top=Math.max(top,a*ay+b*by+(1-a-b)*cy);
  }
  return top;
}
test('Land-support probe rejects holes and exterior and detects raised triangles',()=>{
  const lands=[{top:3.4,outline:[[0,0],[10,0],[10,10],[0,10]],
    holes:[[[3,3],[7,3],[7,7],[3,7]]]}];
  assert.equal(landAt(5,5,lands),-Infinity);
  assert.equal(landAt(11,5,lands),-Infinity);
  assert.equal(landAt(1,1,lands),3.4);
  const faces=triangles([0,4,0,4,6,0,0,4,4,0,3,0,0,8,0,0,3,4]);
  assert.ok(Math.abs(topAt(1,1,3.4,faces)-4.5)<1e-9);
  assert.equal(topAt(5,5,3.4,faces),3.4);
});
test('Static population footprints stay on actual land and below their roots in both plans',()=>{
  const faces=triangles(terrainReliefVertices()).concat(
    ...Array.from(roadDecksByRoute().values(),vertices=>triangles(vertices)));
  const localFaces=new Map(CROWD_DISTRICTS.map(d=>[d.id,faces.filter(t=>
    t.maxX>=d.x-d.radiusX-.4&&t.minX<=d.x+d.radiusX+.4&&
    t.maxZ>=d.z-d.radiusZ-.4&&t.minZ<=d.z+d.radiusZ+.4)]));
  let samples=0,minGap=Infinity,maxGap=-Infinity;
  for(const seed of [3173,1,42,112,20261208]){
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    const vector=createVectorPopulationPlan(plan);
    const people=plan.records.filter(p=>!p.route);
    assert.equal(plan.total,4800);
    assert.equal(people.length,3170);
    assert.deepEqual(vector.records.filter(p=>!p.route),people);
    assert.equal(selectMovingSouls(vector).length,48);
    for(const p of people){
      const offsets=[[0,0],...Array.from({length:8},(_,i)=>[.4*Math.cos(i*Math.PI/4),.4*Math.sin(i*Math.PI/4)])];
      for(const [dx,dz] of offsets){
        const x=p.x+dx,z=p.z+dz,base=landAt(x,z),label=seed+' '+p.id+' '+x+' '+z;
        assert.ok(Number.isFinite(base),label+' outside land or in hole');
        const top=topAt(x,z,base,localFaces.get(p.zoneId));
        const gap=p.y-top;
        assert.ok(gap>=-.00001&&gap<=.15001,label+' unsupported or buried root; gap='+gap);
        samples++;minGap=Math.min(minGap,gap);maxGap=Math.max(maxGap,gap);
      }
    }
  }
  assert.equal(samples,142650);
  assert.ok(minGap>=-.00001&&maxGap<=.15001);
});
