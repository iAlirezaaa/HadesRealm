import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
const top=b=>b.y+b.h/2, bottom=b=>b.y-b.h/2;
function treads(code) {
  const a=code.indexOf("  addRegion('threshold', (s, a) => {");
  const b=code.indexOf("  addRegion('acheron'",a);
  assert.ok(a>=0&&b>a,'threshold fixture must be present');
  const boxes=[];
  new Function('addRegion','stone','poplar','box','torch','M',code.slice(a,b))(
    (id,build)=>{assert.equal(id,'threshold');build({},{});},
    ()=>{},()=>{},(p,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),()=>{},
    new Proxy({},{get:(_,key)=>key}));
  return boxes.filter(b=>near(b.w,3.3)&&near(b.d,.65));
}
test('Threshold treads are solid from the ground to the original walking profile',()=>{
  const rows=treads(source);
  assert.equal(rows.length,5);
  for(const [i,b] of rows.entries()){
    assert.ok(near(bottom(b),-.01),'tread bottom must penetrate local ground');
    assert.ok(near(top(b),.15+i*.09));
    assert.ok(near(b.x,0)&&near(b.z,2.6-i*.65));
    assert.equal(b.m,i%2?'stone':'pale');
  }
});
test('Threshold treads keep the continuous run and original rises without volume overlap',()=>{
  const rows=treads(source);
  assert.equal(rows.length,5);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    assert.ok(near(a.z-a.d/2,b.z+b.d/2),'adjacent treads must touch');
    assert.ok(near(top(b)-top(a),.09));
  }
  assert.ok(near(rows[0].z+rows[0].d/2,2.925));
  assert.ok(near(rows.at(-1).z-rows.at(-1).d/2,-.325));
});
test('Native southern country surface supports all five threshold tread footprints',async()=>{
  const THREE=await import('three');
  const {WORLD_LANDFORMS}=await import('../src/world-geography.js');
  const {REGIONS}=await import('../src/world-layout.js');
  const region=REGIONS.threshold,land=WORLD_LANDFORMS.find(l=>l.id==='unified-southern-country');
  assert.ok(land&&near(land.top,region.y));
  const shape=new THREE.Shape();
  const trace=(path,points)=>{points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath();};
  trace(shape,land.outline);
  for(const points of land.holes){const hole=new THREE.Path();trace(hole,points);shape.holes.push(hole);}
  const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial(),ground=new THREE.Mesh(geometry,material);
  ground.position.y=land.top;ground.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  try{
    for(const b of treads(source)){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.d),material);
      try{
        mesh.scale.setScalar(region.scale);
        mesh.position.set(region.x+b.x*region.scale,region.y+b.y*region.scale,region.z+b.z*region.scale);
        mesh.updateMatrixWorld(true);
        const bounds=new THREE.Box3().setFromObject(mesh);
        for(const dx of [-.49,0,.49])for(const dz of [-.49,0,.49]){
          ray.set(new THREE.Vector3(mesh.position.x+dx*b.w*region.scale,bounds.max.y+1,mesh.position.z+dz*b.d*region.scale),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(ground,false)[0];
          assert.ok(hit,'southern land must exist under every sampled tread');
          assert.ok(bounds.min.y<hit.point.y&&hit.point.y<bounds.max.y,'tread must intersect land surface');
        }
      }finally{mesh.geometry.dispose();}
    }
  }finally{geometry.dispose();material.dispose();}
});
