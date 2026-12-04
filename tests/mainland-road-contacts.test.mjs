import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b,epsilon=1e-8)=>Math.abs(a-b)<epsilon;
function actualGeometry(source){
  const start=source.indexOf('  function groundedMainlandRoadVertices(');
  const end=source.indexOf('  const thresholdRoad = new THREE.BufferGeometry()',start);
  assert.ok(start>=0&&end>start,'grounded mainland road implementation exists');
  return source.slice(start,end);
}
const pathCalls=source.split('\n').filter(line=>/^  path\(\[/.test(line)).join('\n');
function authoredPaths(){
  const result=[];
  new Function('path','M','REGIONS',pathCalls)((points,width,material,dashed=false)=>result.push({points,width,material,dashed}),{pale:'pale',stone:'stone',shade:'shade'},{tartarus:{x:109,radius:24,z:-20}});
  return result;
}
function helper(){
  return new Function(actualGeometry(source)+'return groundedMainlandRoadVertices;')();
}
test('A continuous mainland road retains the full width and top, with grounded sides and no internal top overlaps',()=>{
  const curve={getPoint:t=>({x:12*t,y:3.48,z:0}),getTangent:()=>({x:1,y:0,z:0})};
  const vertices=helper()(curve,4,8);
  assert.equal(vertices.length,(6*4+4)*9);
  const faces=Array.from({length:vertices.length/9},(_,i)=>vertices.slice(i*9,i*9+9));
  const top=faces.filter(f=>[f[1],f[4],f[7]].every(y=>near(y,3.53)));
  assert.equal(top.length,8);
  let area=0;
  for(const f of top){
    const y=(f[5]-f[2])*(f[6]-f[0])-(f[3]-f[0])*(f[8]-f[2]);
    assert.ok(y>0,'upward top face');
    area+=y/2;
  }
  assert.ok(near(area,96),'exact projected top area, with no overlap on straight route');
  for(const f of faces){
    assert.ok(f.every(Number.isFinite));
    assert.ok([f[1],f[4],f[7]].every(y=>near(y,3.53)||near(y,3.39)));
  }
  for(let i=0;i<=4;i++){
    const x=i*3;
    for(const z of [-4,4])for(const y of [3.39,3.53])
      assert.ok(faces.some(f=>[0,3,6].some(k=>near(f[k],x)&&near(f[k+1],y)&&near(f[k+2],z))),'shared edge and grounded side at every sample');
  }
});
test('The authored mainland solid paths retain four routes and dashed markers remain separate',()=>{
  class Vector3 {constructor(x,y,z){Object.assign(this,{x,y,z});}}
  class CatmullRomCurve3 {
    constructor(points){this.points=points;}
    getPoint(t){const p=this.points[0],q=this.points.at(-1);return new Vector3(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t,p.z+(q.z-p.z)*t);}
    getTangent(){const p=this.points[0],q=this.points.at(-1);return new Vector3(q.x-p.x,q.y-p.y,q.z-p.z);}
    getLength(){const t=this.getTangent();return Math.hypot(t.x,t.y,t.z);}
  }
  class BufferGeometry {setAttribute(key,value){this[key]=value;}computeVertexNormals(){}}
  class Float32BufferAttribute {constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}}
  const THREE={Vector3,CatmullRomCurve3,BufferGeometry,Float32BufferAttribute};
  const calls=authoredPaths();
  assert.equal(calls.filter(r=>!r.dashed).length,4);
  assert.equal(calls.filter(r=>r.dashed).length,3);
  const result=collectWithRegions(THREE);
  assert.equal(result.roads.length,4);
  assert.ok(result.markers.length>0);
  assert.ok(result.markers.every(m=>m.h===.1&&m.d===1.2),'dashed markers remain boxes');
  assert.deepEqual(result.roads.map(r=>r.material),calls.filter(r=>!r.dashed).map(r=>r.material));
});
function collectWithRegions(THREE,REGIONS={tartarus:{x:109,radius:24,z:-20}}){
  const roads=[],markers=[];
  new Function('THREE','staticTerrain','M','mesh','box','REGIONS',actualGeometry(source)+pathCalls)(
    THREE,{}, {pale:'pale',stone:'stone',shade:'shade'},
    (_,geometry,material)=>roads.push({geometry,material}),
    (_,w,h,d,m,x,y,z,rotation)=>markers.push({w,h,d,m,x,y,z,rotation}),REGIONS);
  return {roads,markers};
}
test('Real Three.js road meshes and mainland raycasts cover center and both edges at every section',async()=>{
  const THREE=await import('three');
  const {REGIONS}=await import('../src/world-layout.js');
  const {WORLD_LANDFORMS}=await import('../src/world-geography.js');
  const {roads}=collectWithRegions(THREE,REGIONS);
  const routes=authoredPaths().filter(r=>!r.dashed);
  assert.equal(roads.length,routes.length);
  const land=WORLD_LANDFORMS.find(l=>l.id==='unified-mainland');
  const shape=new THREE.Shape();
  const trace=(path,points)=>{points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath();};
  trace(shape,land.outline);
  for(const points of land.holes){const hole=new THREE.Path();trace(hole,points);shape.holes.push(hole);}
  const terrainGeometry=new THREE.ShapeGeometry(shape);terrainGeometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial();
  const ground=new THREE.Mesh(terrainGeometry,material);ground.position.y=land.top;ground.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  try{
    for(let i=0;i<roads.length;i++){
      const {geometry}=roads[i],route=routes[i];
      const mesh=new THREE.Mesh(geometry,material);mesh.updateMatrixWorld(true);
      const curve=new THREE.CatmullRomCurve3(route.points.map(p=>new THREE.Vector3(...p)));
      const count=Math.max(8,Math.ceil(curve.getLength()/3));
      assert.equal(geometry.getAttribute('position').count,(6*count+4)*3);
      const edges=Array.from({length:count+1},(_,j)=>{
        const p=curve.getPoint(j/count),t=curve.getTangent(j/count),l=Math.hypot(t.x,t.z),half=route.width/2;
        return {p,ox:t.z/l*half,oz:-t.x/l*half};
      });
      for(let j=1;j<edges.length;j++)for(const fraction of [-.85,0,.85]){
        const a=edges[j-1],b=edges[j],x=(a.p.x+b.p.x+fraction*(a.ox+b.ox))/2,z=(a.p.z+b.p.z+fraction*(a.oz+b.oz))/2;
        ray.set(new THREE.Vector3(x,5,z),new THREE.Vector3(0,-1,0));
        const deck=ray.intersectObject(mesh,false)[0],floor=ray.intersectObject(ground,false)[0];
        assert.ok(deck&&near(deck.point.y,3.53,1e-5),'continuous road deck');
        assert.ok(floor&&near(floor.point.y,3.4,1e-5),'mainland beneath road');
      }
    }
  }finally{roads.forEach(r=>r.geometry.dispose());terrainGeometry.dispose();material.dispose();}
});
