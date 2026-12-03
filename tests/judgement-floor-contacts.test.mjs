import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
const bottom=b=>b.y-b.h/2, top=b=>b.y+b.h/2;
function precinct(code) {
  const a=code.indexOf('  function steps('), b=code.indexOf('  function torch(',a);
  const c=code.indexOf("  addRegion('judgement', (s, a) => {"), d=code.indexOf('  function flower(',c);
  assert.ok(a>=0&&b>a&&c>b&&d>c);
  const boxes=[],columns=[],torches=[];
  new Function('addRegion','box','cylinder','stone','torch','M',code.slice(a,b)+code.slice(c,d))(
    (id,build)=>{assert.equal(id,'judgement');build({},{});},
    (p,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    (p,rt,rb,h,m,x,y,z)=>columns.push({rt,rb,h,m,x,y,z}),
    ()=>{},(s,a,x,y,z)=>torches.push({x,y,z}),new Proxy({},{get:(_,k)=>k}));
  return {boxes,columns,torches};
}
const markers=code=>precinct(code).boxes.filter(b=>b.m==='pale'&&b.w===.55&&b.d===1.1);
test('Judgement route markers retain their visible top and footprint and reach the mainland',()=>{
  const rows=markers(source);
  assert.deepEqual(rows.map(b=>b.x),[-2.3,0,2.3]);
  for(const b of rows){
    assert.ok(near(b.z,4.2)&&near(top(b),.115));
    assert.ok(near(bottom(b),-.01),'marker must penetrate the local ground by .01 instead of floating');
    assert.ok(b.z-b.d/2>=3.65-1e-8,'marker stays outside the stair footprint');
  }
});
test('Judgement steps support the raised colonnade and torches while side benches bear on the ground',()=>{
  const {boxes,columns,torches}=precinct(source);
  const slabs=boxes.filter(b=>b.x===0&&b.z===0&&near(b.h,.22));
  assert.equal(slabs.length,3);
  assert.ok(near(bottom(slabs[0]),0));
  for(let i=1;i<3;i++)assert.ok(near(bottom(slabs[i]),top(slabs[i-1])));
  const upper=slabs[2];
  const shafts=columns.filter(b=>b.m==='bone'&&near(b.h,3.8));
  assert.equal(shafts.length,4);
  for(const b of shafts){
    assert.ok(near(bottom(b),top(upper)));
    assert.ok(Math.abs(b.x)+b.rb<=upper.w/2&&Math.abs(b.z)+b.rb<=upper.d/2);
  }
  assert.equal(torches.length,2);
  for(const t of torches){
    assert.ok(near(t.y,top(upper)));
    assert.ok(Math.abs(t.x)+.19<=upper.w/2&&Math.abs(t.z)+.19<=upper.d/2);
  }
  const benches=boxes.filter(b=>b.m==='shade'&&b.d===8.4);
  assert.equal(benches.length,6);
  for(const b of benches)assert.ok(near(bottom(b),0));
});
test('native mainland surface intersects the actual marker footprints in world coordinates',async()=>{
  const THREE=await import('three');
  const {WORLD_LANDFORMS}=await import('../src/world-geography.js');
  const {REGIONS}=await import('../src/world-layout.js');
  const region=REGIONS.judgement,land=WORLD_LANDFORMS.find(l=>l.id==='unified-mainland');
  assert.ok(land&&near(land.top,region.y));
  const shape=new THREE.Shape();
  const trace=(path,points)=>{points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath();};
  trace(shape,land.outline);
  for(const points of land.holes){const hole=new THREE.Path();trace(hole,points);shape.holes.push(hole);}
  const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial();
  const ground=new THREE.Mesh(geometry,material);ground.position.y=land.top;ground.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  try{
    for(const b of markers(source)){
      const marker=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.d),material);
      try{
        marker.scale.setScalar(region.scale);
        marker.position.set(region.x+b.x*region.scale,region.y+b.y*region.scale,region.z+b.z*region.scale);
        marker.updateMatrixWorld(true);
        const bounds=new THREE.Box3().setFromObject(marker);
        for(const dx of [-.49,0,.49])for(const dz of [-.49,0,.49]){
          ray.set(new THREE.Vector3(marker.position.x+dx*b.w*region.scale,bounds.max.y+1,marker.position.z+dz*b.d*region.scale),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(ground,false)[0];
          assert.ok(hit,'every marker footprint sample must have native mainland below');
          assert.ok(bounds.min.y<hit.point.y&&hit.point.y<bounds.max.y,'the marker crosses the actual terrain surface');
        }
      }finally{marker.geometry.dispose();}
    }
  }finally{geometry.dispose();material.dispose();}
});
