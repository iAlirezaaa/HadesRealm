import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls, soulPoseAt, circulationPeriod, preparePopulationRoute } from '../src/population-plan.js';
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

  
// Every authored track, including the curved ends, at both extrema of the
// vertical gait. Then check the actual SVG frozen rows and moving subset.
test('Procession roots clear actual land, road and relief through gait extrema and SVG rows',()=>{
  const faces=triangles(terrainReliefVertices()).concat(
    ...Array.from(roadDecksByRoute().values(),vertices=>triangles(vertices)));
  const offsets=[[0,0],...Array.from({length:8},(_,i)=>[.4*Math.cos(i*Math.PI/4),.4*Math.sin(i*Math.PI/4)])];
  const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES});
  const vector=createVectorPopulationPlan(plan), moving=new Set(selectMovingSouls(vector).map(p=>p.id));
  assert.equal(plan.total,4800);
  assert.equal(moving.size,48);
  let samples=0;
  for(const route of plan.routes){
    const xs=route.points.map(p=>p[0]),zs=route.points.map(p=>p[2]),pad=route.width+.4;
    const local=faces.filter(t=>t.maxX>=Math.min(...xs)-pad&&t.minX<=Math.max(...xs)+pad&&
      t.maxZ>=Math.min(...zs)-pad&&t.minZ<=Math.max(...zs)+pad);
    const probe=(pose,label)=>{
      for(const [dx,dz] of offsets){
        const x=pose.x+dx,z=pose.z+dz,base=landAt(x,z);
        assert.ok(Number.isFinite(base),label+' outside land or in hole');
        const gap=pose.y-topAt(x,z,base,local);
        assert.ok(gap>=-.00001&&gap<=.15001,label+' unsupported or buried root; gap='+gap);
        samples++;
      }
    };
    const period=circulationPeriod(route),steps=Math.ceil(period/.25);
    const {pairs,pitch}=route.circulation;
    for(let k=0;k<=steps;k++)for(let lane=0;lane<pairs;lane++)for(const phase of [-Math.PI/2,Math.PI/2]){
      const record={route,distance:period*k/steps,lateral:(lane-(pairs-1)/2)*pitch,speed:route.speed,phase};
      probe(soulPoseAt(record,0),route.id+' track '+lane+' sample '+k+' phase '+phase);
    }
    for(const p of vector.records.filter(p=>p.route===route)){
      probe(p,p.id+' baked');
      if(moving.has(p.id))for(const t of [20,45,90,145,86445,172945])probe(soulPoseAt(p,t),p.id+' t='+t);
    }
    // A deliberately buried root must be rejected by the same probe.
    if(route.id==='entrance-procession'){
      const p=soulPoseAt({route,distance:period/3,lateral:0,speed:route.speed,phase:0},0);
      assert.throws(()=>probe({...p,y:p.y-.3},'negative control'),/buried root/);
    }
  }
  assert.ok(samples>120000);
});
test('Entrance gait override is bounded and the other processions retain their existing amplitude',()=>{
  const input={id:'probe',points:[[0,0,0],[10,0,0]],width:4};
  for(const bobAmplitude of [-.01,.03,NaN,Infinity])
    assert.throws(()=>preparePopulationRoute({...input,bobAmplitude}),/amplitude/);
  const route=preparePopulationRoute(input);
  const record={route,distance:2,lateral:0,speed:1,phase:Math.PI/2};
  assert.equal(soulPoseAt(record,0).y,.025);
  assert.equal(PROCESSION_ROUTES.filter(r=>r.bobAmplitude!==undefined).length,1);
  assert.equal(PROCESSION_ROUTES.find(r=>r.id==='entrance-procession').bobAmplitude,.015);
});
