import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_BOUNDS, RIVER, riverCenterZ } from '../src/world-layout.js';
import { ACHEROUSIA_LAKE } from '../src/phase-four-layout.js';
import { WORLD_LANDFORMS, PIT_OUTLINE, ACHERON_CENTRELINE, ACHERON_EXTENT, acheronHalfWidth, acheronSurfaceY, TERRAIN_APRONS, RELIEF_HILLS, WORLD_CONNECTIONS, RIVER_REACHES, ATLAS_WATER_REACHES, bridgePierAllowed, atlasProjection, acheronOutline, hillOutline, riverTravel, sampleRiver, cocytusX, phlegethonX, amelesZ, stripSections, ringOutline, clearRelief } from '../src/world-geography.js';
import { stripVertices, reliefVertices, riverDeckVertices, rawRiverBankVertices, riverBankVertices } from '../src/world-relief.js';

const inside=(p,polygon)=>{
  let hit=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
  }return hit;
};
test('the enlarged continents are single surfaces with the original two holes',()=>{
  assert.equal(WORLD_LANDFORMS.length,2);
  const [north,south]=WORLD_LANDFORMS;
  assert.equal(north.holes[0],PIT_OUTLINE);assert.equal(south.holes[0],ACHEROUSIA_LAKE.outline);
  assert.equal(north.holeBottom,-68.6);assert.equal(south.holeBottom,null);
  for(const point of [[150,-190],[0,-220],[-150,-200],[290,-28],[340,-15]])assert.ok(inside(point,north.outline),String(point));
  for(const point of [[-100,125],[-30,120],[32,151],[170,120],[325,105],[-270,137]])assert.ok(inside(point,south.outline),String(point));
  for(const f of WORLD_LANDFORMS)for(const hole of f.holes)for(const p of hole)assert.ok(inside(p,f.outline),f.id+' hole outside country: '+p);
});
test('the Acheron connects to open water and narrows at the eastern source',()=>{
  assert.equal(ACHERON_CENTRELINE[0][0],ACHERON_EXTENT.minX);
  assert.equal(ACHERON_CENTRELINE.at(-1)[0],ACHERON_EXTENT.maxX);
  assert.equal(acheronSurfaceY(-410),-1.5);assert.equal(acheronSurfaceY(0),RIVER.waterY);
  assert.equal(acheronHalfWidth(0),15.3);assert.ok(acheronHalfWidth(368)<4);
  const [north,south]=WORLD_LANDFORMS;
  for(let x=-225;x<=365;x+=5){
    const z=riverCenterZ(x),w=acheronHalfWidth(x);
    assert.ok(!inside([x,z],north.outline)&&!inside([x,z],south.outline),'blocked river at '+x);
    assert.ok(inside([x,z+w+2],south.outline),'missing south bank at '+x);
    assert.ok(inside([x,z-w-2],north.outline),'missing north bank at '+x);
  }
});
test('regional water reaches meet their actual local water endpoints',()=>{
  const by=id=>RIVER_REACHES.find(r=>r.id===id).points;
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
  close(by('cocytus-headwaters').at(-1)[0],cocytusX(.015));
  close(by('cocytus-to-acheron')[1][0],cocytusX(1));close(by('cocytus-to-acheron')[1][2],-47);
  close(by('cocytus-to-acheron').at(-1)[1],RIVER.waterY+.04);
  close(by('phlegethon-downstream')[1][0],phlegethonX(1));
  close(by('ameles-headwaters').at(-1)[2],amelesZ(33.6));
  close(by('ameles-downstream')[1][2],amelesZ(-34));
  for(const r of RIVER_REACHES)assert.ok(r.points.every(p=>p.every(Number.isFinite)));
});
test('all connector ribbons are continuous and within the world envelope',()=>{
  for(const r of [...WORLD_CONNECTIONS,...RIVER_REACHES]){
    const sections=stripSections(r.points,r.width,2.5),tri=stripVertices(sections);
    assert.deepEqual(sections[0].center,r.points[0]);assert.deepEqual(sections.at(-1).center,r.points.at(-1));
    assert.equal(tri.length,(sections.length-1)*18);assert.ok(tri.every(Number.isFinite));
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1].center,b=sections[i].center;
      assert.ok(Math.hypot(a[0]-b[0],a[2]-b[2])<=2.5000001,r.id);
    }
    for(const p of r.points)assert.ok(p[0]>=WORLD_BOUNDS.minX&&p[0]<=WORLD_BOUNDS.maxX&&p[2]>=WORLD_BOUNDS.minZ&&p[2]<=WORLD_BOUNDS.maxZ,r.id);
  }
});
test('foothills taper to the regional floor and cut relief around road and river centers',()=>{
  for(const a of TERRAIN_APRONS){
    const v=reliefVertices(a.outline,a.reach,a.top,a.base);
    assert.ok(v.length>0&&v.every(Number.isFinite));
    assert.equal(ringOutline(a.outline,0).length,ringOutline(a.outline,a.reach).length);
    for(let i=1;i<v.length;i+=3)assert.ok(v[i]>=a.base-1e-8&&v[i]<=a.top+.00001);
  }
  for(const r of WORLD_CONNECTIONS.filter(r=>!r.bridge)){
    const [x,y,z]=r.points[0];assert.ok(clearRelief(x,y+20,z,r.base)<=Math.max(r.base,y)+.001,r.id);
  }
  assert.ok(RELIEF_HILLS.every(h=>h.top>h.base));
});

test('atlas traces include each full regional channel and connected approach junction',()=>{
  for(const kind of ['cocytus','styx','phlegethon','ameles'])assert.ok(ATLAS_WATER_REACHES.some(r=>r.kind===kind&&r.id.includes('local')),kind);
  const route=id=>WORLD_CONNECTIONS.find(r=>r.id===id);
  assert.deepEqual(route('night-approach').points.at(-1),route('northern-network-link').points[0]);
  assert.deepEqual(route('northern-network-link').points.at(-1),route('memory-approach').points[0]);
  assert.deepEqual(route('asphodel-network-link').points.at(-1),route('western-network-link').points[0]);
  assert.deepEqual(route('south-bank-link').points.at(-1),route('acherousia-approach').points[0]);
  assert.deepEqual(route('west-bank-link').points[0],route('taenarum-coast-road').points[0]);
});

test('the Cocytus bridge leaves its channel open and joins the raised approach',()=>{
  const road=WORLD_CONNECTIONS.find(r=>r.id==='western-network-link');
  const bridge=WORLD_CONNECTIONS.find(r=>r.id==='oceanus-shore-bridge');
  assert.deepEqual(road.points.at(-1),bridge.points[0]);assert.ok(bridge.bridge);
  assert.ok(bridge.points[0][1]>=5.8&&bridge.points[1][1]>=5.8);
  assert.equal(bridgePierAllowed(-218.65,-92.96),false);
  assert.equal(bridgePierAllowed(-210,-92),true);
});
test('atlas projection has equal axis scale and a tapered river outline',()=>{
  const p=atlasProjection(WORLD_BOUNDS,240,184,12);
  assert.ok(Math.abs((p.x(10)-p.x(0))-(p.y(10)-p.y(0)))<1e-10);
  const a=acheronOutline();assert.equal(a.length,ACHERON_CENTRELINE.length*2);
  assert.ok(a.every(q=>q.every(Number.isFinite)));
  assert.ok(p.x(WORLD_BOUNDS.minX)>=12-1e-8&&p.y(WORLD_BOUNDS.minZ)>=12-1e-8);
});
test('mounds retain both authored radii and river motion follows actual segment length',()=>{
  for(const h of RELIEF_HILLS){
    const outline=hillOutline(h),xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
    assert.ok(Math.abs((Math.max(...xs)-Math.min(...xs))/2-h.rx)<h.rx*.06);
    assert.ok(Math.abs((Math.max(...zs)-Math.min(...zs))/2-h.rz)<h.rz*.06);
  }
  const route=riverTravel([[0,6,0],[3,2,0],[3,2,7]]);
  assert.equal(route.length,12);assert.deepEqual(sampleRiver(route,5).position,[3,2,0]);
  assert.deepEqual(sampleRiver(route,8).position,[3,2,3]);assert.deepEqual(sampleRiver(route,12).position,[0,6,0]);
  for(const r of RIVER_REACHES){const travel=riverTravel(r.points);for(let i=0;i<20;i++){const p=sampleRiver(travel,travel.length*i/20);assert.ok(p.position.every(Number.isFinite));}}
});

test('Phlegethon downstream joins the local sheet without duplicate coplanar water or a dry seam',()=>{
  const reach=RIVER_REACHES.find(r=>r.id==='phlegethon-downstream');
  const local=ATLAS_WATER_REACHES.find(r=>r.id==='phlegethon-local');
  const raw=stripVertices(stripSections(reach.points,reach.width,2));
  const mask=stripVertices(local.points.map(([x,y,z])=>({
    left:[x-local.width/2,y,z],right:[x+local.width/2,y,z],
  })));
  const deck=riverDeckVertices(reach);
  const triangles=v=>Array.from({length:v.length/9},(_,i)=>[
    v.slice(i*9,i*9+3),v.slice(i*9+3,i*9+6),v.slice(i*9+6,i*9+9)
  ]);
  const cross=(a,b,x,z)=>(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
  const faces=[raw,mask,deck].map(v=>triangles(v).filter(([a,b,c])=>
    Math.abs(cross(a,b,c[0],c[2]))>1e-9));
  const contains=(faces,x,z)=>faces.some(([a,b,c])=>{
    const p=cross(a,b,x,z),q=cross(b,c,x,z),r=cross(c,a,x,z);
    return (p>=-1e-9&&q>=-1e-9&&r>=-1e-9)||(p<=1e-9&&q<=1e-9&&r<=1e-9);
  });
  let overlap=0;
  for(let i=0;i<120;i++)for(let j=0;j<90;j++){
    const x=203+(i+.371)*.125,z=31+(j+.619)*.125;
    const [original,localWater,extension]=faces.map(f=>contains(f,x,z));
    if(original&&localWater)overlap++;
    assert.equal(localWater||extension,localWater||original,'water union must remain continuous');
    assert.ok(!(localWater&&extension),'the local and downstream decks must not overlap');
    assert.ok(!extension||original,'no new water outside the authored reach');
  }
  assert.ok(overlap>100,'fixture must exercise the original overlap');
  assert.ok(deck.length>0&&deck.length<=raw.length+360,'bounded triangle increase');
  for(const other of RIVER_REACHES.filter(r=>r.id!==reach.id)){
    assert.deepEqual(riverDeckVertices(other),stripVertices(stripSections(other.points,other.width,2)));
  }
});

test('Phlegethon downstream banks leave the local inlet open without changing outside elevations',()=>{
  const reach=RIVER_REACHES.find(r=>r.id==='phlegethon-downstream');
  const local=ATLAS_WATER_REACHES.find(r=>r.id==='phlegethon-local');
  const raw=rawRiverBankVertices(reach),clipped=riverBankVertices(reach);
  const mask=stripVertices(local.points.map(([x,y,z])=>({
    left:[x-local.width/2,y,z],right:[x+local.width/2,y,z],
  })));
  const hits=(v,x,z)=>{
    const heights=[];
    for(let i=0;i<v.length;i+=9){
      const [a,b,c,d,e,f,g,h,j]=v.slice(i,i+9);
      const den=(f-j)*(a-g)+(g-d)*(c-j);
      if(Math.abs(den)<1e-10)continue;
      const u=((f-j)*(x-g)+(g-d)*(z-j))/den,q=((j-c)*(x-g)+(a-g)*(z-j))/den;
      if(u>=-1e-9&&q>=-1e-9&&u+q<=1+1e-9)heights.push(u*b+q*e+(1-u-q)*h);
    }
    return heights;
  };
  let overlap=0;
  for(let i=0;i<120;i++)for(let j=0;j<90;j++){
    const x=203+(i+.371)*.125,z=31+(j+.619)*.125;
    const original=hits(raw,x,z),bank=hits(clipped,x,z),water=hits(mask,x,z);
    if(water.length){
      if(original.length)overlap++;
      assert.equal(bank.length,0,'no downstream bank over local water');
    }else{
      assert.equal(bank.length,original.length,'preserve bank outside the local inlet');
      assert.ok(original.every(h=>bank.some(q=>Math.abs(q-h)<1e-7)),'preserve outside bank elevation');
    }
  }
  assert.ok(overlap>100,'fixture must exercise the original bank obstruction');
  assert.ok(clipped.length>0&&clipped.length<=raw.length+360,'bounded triangle increase');
  for(const other of RIVER_REACHES.filter(r=>r.id!==reach.id))
    assert.deepEqual(riverBankVertices(other),rawRiverBankVertices(other));
});
