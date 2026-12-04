import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REGIONS} from '../src/world-layout.js';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
const region=REGIONS.threshold;
function triangles(){
  const start=source.indexOf('  function thresholdRoadVertices(entry)');
  const end=source.indexOf('  function path(points,',start);
  assert.ok(start>=0&&end>start,'continuous threshold approach must exist');
  const build=new Function(source.slice(start,end)+'return thresholdRoadVertices;')();
  const values=build(region);
  assert.ok(values.every(Number.isFinite));
  const result=[];
  for(let i=0;i<values.length;i+=9)result.push([values.slice(i,i+3),values.slice(i+3,i+6),values.slice(i+6,i+9)]);
  return result;
}
const topFaces=faces=>faces.filter(([a,b,c])=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>1e-8);
test('Threshold approaches meet both stair edges and do not cover the treads',()=>{
  const faces=triangles(),tops=topFaces(faces);
  assert.equal(tops.length,6);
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
  assert.equal(faces.length,22);
  assert.ok(near(Math.min(...faces.flat().map(p=>p[1])),region.y-.01));
  const edges=new Map(),key=p=>p.map(v=>v.toFixed(8)).join(',');
  for(const t of tops)for(let i=0;i<3;i++){
    const e=[key(t[i]),key(t[(i+1)%3])].sort().join('|');
    edges.set(e,(edges.get(e)||0)+1);
  }
  assert.equal([...edges.values()].filter(n=>n===2).length,4);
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
