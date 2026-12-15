import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REGIONS} from '../src/world-layout.js';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
const region=REGIONS.threshold;
function triangles(){
  const start=source.indexOf('  function thresholdRoadVertices(entry, dock)');
  const end=source.indexOf('  function path(points,',start);
  assert.ok(start>=0&&end>start,'continuous threshold approach must exist');
  const build=new Function(source.slice(start,end)+'return thresholdRoadVertices;')();
  const values=build(region,REGIONS.acheron);
  assert.ok(values.every(Number.isFinite));
  const result=[];
  for(let i=0;i<values.length;i+=9)result.push([values.slice(i,i+3),values.slice(i+3,i+6),values.slice(i+6,i+9)]);
  return result;
}
const topFaces=faces=>faces.filter(([a,b,c])=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>1e-8);
test('Threshold approaches meet both stair edges and do not cover the treads',()=>{
  const faces=triangles(),tops=topFaces(faces);
  assert.equal(tops.length,10);
  const front=region.z+2.925*region.scale,rear=region.z-.325*region.scale;
  for(const [z,y] of [[front,region.y+.15*region.scale],[rear,region.y+.51*region.scale]]){
    const seam=tops.flat().filter(p=>near(p[2],z));
    assert.ok(seam.length&&seam.every(p=>near(p[1],y)));
    for(const sign of [-1,1])assert.ok(seam.some(p=>near(p[0],region.x+sign*3.7)));
  }
  for(const t of tops)assert.ok(Math.min(...t.map(p=>p[2]))>=front-1e-8||Math.max(...t.map(p=>p[2]))<=rear+1e-8);
  assert.ok(tops.flat().some(p=>near(p[0],region.x-3.7)&&near(p[1],.68)&&near(p[2],117)));
});
test('Threshold approach uses continuous top triangles and skirts below ground',()=>{
  const faces=triangles(),tops=topFaces(faces);
  assert.equal(faces.length,32);
  assert.ok(near(Math.min(...faces.flat().map(p=>p[1])),region.y-.01));
  const edges=new Map(),key=p=>p.map(v=>v.toFixed(8)).join(',');
  for(const t of tops)for(let i=0;i<3;i++){
    const e=[key(t[i]),key(t[(i+1)%3])].sort().join('|');
    edges.set(e,(edges.get(e)||0)+1);
  }
  assert.equal([...edges.values()].filter(n=>n===2).length,8);
  assert.ok([...edges.values()].every(n=>n<=2));
  assert.ok(!source.includes('path([[-130, 0.68, 117], [-128, 0.68, 91]'),'old overlapping paving must be absent');
});
test('Native road raycasts preserve both approach heights and southern terrain support',async()=>{
  const THREE=await import('three');
  const {WORLD_LANDFORMS}=await import('../src/world-geography.js');
  const land=WORLD_LANDFORMS.find(l=>l.id==='unified-southern-country');
  const shape=new THREE.Shape();
  const trace=(path,points)=>{points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath();};
  trace(shape,land.outline);
  for(const points of land.holes){const hole=new THREE.Path();trace(hole,points);shape.holes.push(hole);}
  const terrainGeometry=new THREE.ShapeGeometry(shape);terrainGeometry.rotateX(-Math.PI/2);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(triangles().flat(2),3));
  geometry.computeVertexNormals();
  const material=new THREE.MeshBasicMaterial();
  const road=new THREE.Mesh(geometry,material),ground=new THREE.Mesh(terrainGeometry,material);
  ground.position.y=land.top;ground.updateMatrixWorld(true);road.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  try{
    for(const face of topFaces(triangles())){
      for(const weights of [[1/3,1/3,1/3],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]]){
        const p=face[0].map((_,i)=>face.reduce((sum,v,j)=>sum+v[i]*weights[j],0));
        ray.set(new THREE.Vector3(p[0],p[1]+2,p[2]),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObject(road,false)[0],floor=ray.intersectObject(ground,false)[0];
        assert.ok(hit&&Math.abs(hit.point.y-p[1])<1e-4,'native road top must match the slope');
        assert.ok(floor&&floor.point.y<hit.point.y&&floor.point.y>region.y-.011,'southern country must support the road');
      }
    }
  }finally{geometry.dispose();terrainGeometry.dispose();material.dispose();}
});

function dockStructure(){
  const start=source.indexOf("  addRegion('acheron', (s) => {");
  const end=source.indexOf('  // Test the ferry',start);
  assert.ok(start>=0&&end>start);
  const boxes=[],columns=[];
  new Function('addRegion','box','cylinder','column','M',source.slice(start,end))(
    (_,build)=>build({}),(_s,w,h,d,m,x,y,z)=>boxes.push({w,h,d,x,y,z}),()=>{},
    (_s,x,z,base,height,r)=>columns.push({x,z,r}),{});
  return {boxes,columns};
}
const cross2=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
function distanceToTriangleXZ(p,t){
  const signs=t.map((a,i)=>cross2(a,t[(i+1)%3],p));
  if(signs.every(v=>v>=-1e-9)||signs.every(v=>v<=1e-9))return 0;
  return Math.min(...t.map((a,i)=>{
    const b=t[(i+1)%3],dx=b[0]-a[0],dz=b[2]-a[2];
    const u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[2]-a[2])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(p[0]-a[0]-u*dx,p[2]-a[2]-u*dz);
  }));
}
test('Southern approach meets the actual shore threshold through a clear portico bay',()=>{
  const dock=REGIONS.acheron,{boxes,columns}=dockStructure();
  const landing=boxes.find(b=>b.x===-13&&b.w===5.6&&b.h===.30&&b.d===1.2);
  assert.ok(landing,'existing near shore threshold');
  const seamZ=dock.z+landing.z+landing.d/2,top=dock.y+landing.y+landing.h/2;
  const tops=topFaces(triangles());
  const seam=tops.flat().filter(p=>near(p[2],seamZ));
  assert.ok(seam.length>=2&&seam.every(p=>near(p[1],top)),'road meets existing landing outer edge at its true top');
  const minX=Math.min(...seam.map(p=>p[0])),maxX=Math.max(...seam.map(p=>p[0]));
  assert.ok(near(maxX-minX,1.8),'clear lane width');
  assert.ok(minX>=dock.x+landing.x-landing.w/2&&maxX<=dock.x+landing.x+landing.w/2,'lane lies inside landing');
  assert.equal(columns.length,9);
  for(const c of columns){
    const p=[dock.x+c.x,0,dock.z+c.z];
    const clearance=Math.min(...tops.map(t=>distanceToTriangleXZ(p,t)))-c.r;
    assert.ok(clearance>=.1-1e-8,'walking deck clears the actual shaft footprint');
  }
});


// Both exact sill timestamps showed the road interrupted by a dark surface
// in SVG, while WebGL showed its continuous pale top. This fixture isolates
// the low foundation from the columns; it does not certify the full frame.
test('Acheron SVG portico foundation is painted below the supported approach without changing its geometry',()=>{
  const dock=REGIONS.acheron;
  const start=source.indexOf("  addRegion('acheron', (s) => {");
  const end=source.indexOf('  // Test the ferry',start);
  assert.ok(start>=0&&end>start);
  const build=new Function('addRegion','box','cylinder','column','M','webgl',source.slice(start,end));
  function plinth(webgl){
    let found;
    build((_,make)=>make({}),(_p,w,h,d,m,x,y,z)=>{
      if(w===29&&h===.25&&d===5.6&&x===-19.3&&z===21){
        found={isMesh:true,renderOrder:0,userData:{},w,h,d,x,y,z};
        return found;
      }
    },()=>{},()=>{},{},webgl);
    assert.ok(found);
    return found;
  }
  const svg=plinth(false),gl=plinth(true);
  assert.equal(svg.renderOrder,-1);
  assert.equal(svg.userData.preserveRenderOrder,true);
  assert.equal(gl.renderOrder,0);
  assert.equal(gl.userData.preserveRenderOrder,undefined);
  for(const k of ['w','h','d','x','y','z'])assert.equal(svg[k],gl[k]);
  const top=dock.y+svg.y+svg.h/2;
  const road=topFaces(triangles());
  let checked=0;
  for(const face of road){
    // Dense barycentric probes of the actual road top over the plinth.
    for(let i=1;i<40;i++)for(let j=1;j<40-i;j++){
      const p=face[0].map((_,k)=>(face[0][k]*i+face[1][k]*j+face[2][k]*(40-i-j))/40);
      if(Math.abs(p[0]-dock.x-svg.x)>=svg.w/2||Math.abs(p[2]-dock.z-svg.z)>=svg.d/2)continue;
      assert.ok(p[1]>top+.08,'foundation must be below the traversable deck');
      checked++;
    }
  }
  assert.ok(checked>20,'actual road overlaps foundation footprint');
  assert.ok(source.includes('object.userData.preserveRenderOrder'),'batch retains explicit order');
});
