import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
const bottom=b=>b.y-b.h/2,top=b=>b.y+b.h/2;
function gate(code){
  const a=code.indexOf('  function steps('), b=code.indexOf('  function poplar(',a);
  const c=code.indexOf("  addRegion('cerberus-gate',"), d=code.indexOf('    // Keep all four paws',c);
  assert.ok(a>=0&&b>a&&c>b&&d>c);
  const boxes=[],cylinders=[],animations=[];
  new Function('addRegion','box','cylinder','M','animations',code.slice(a,b)+code.slice(c,d)+'  });')(
    (id,build)=>{assert.equal(id,'cerberus-gate');build({},{});},
    (_,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    (_,rt,rb,h,m,x,y,z)=>{const o={rt,rb,h,m,x,y,z,scale:{},rotation:{}};cylinders.push(o);return o;},
    new Proxy({},{get:(_,k)=>k}),animations);
  return {pedestals:boxes.filter(b=>b.m==='dark'&&near(b.w,2.4)),
    caps:boxes.filter(b=>b.m==='stone'&&near(b.w,2.65)),
    landing:boxes.filter(b=>b.x===0&&b.z===0&&near(b.h,.22)).at(-1),
    stems:cylinders.filter(b=>b.m==='shade'&&near(b.h,1.1)),animations};
}
test('Cerberus side pedestals bear on the mainland without moving their caps',()=>{
  const {pedestals,caps}=gate(source);
  assert.equal(pedestals.length,2);assert.equal(caps.length,2);
  for(const side of [-1,1]){
    const p=pedestals.find(b=>near(b.x,side*5.2)), c=caps.find(b=>near(b.x,side*5.2));
    assert.ok(p&&c&&near(p.z,-.7)&&near(p.d,1.25));
    assert.ok(near(bottom(p),-.01)&&near(top(p),2.6));
    assert.ok(near(c.y,2.69)&&near(top(p)-bottom(c),.01));
    assert.ok(Math.abs(p.x)-p.w/2>=4,'preserve central gateway width');
  }
});
test('Both Cerberus torch feet fit entirely on the upper landing and retain their animation',()=>{
  const {landing,stems,animations}=gate(source);
  assert.equal(stems.length,2);assert.equal(animations.length,2);
  for(const t of stems){
    assert.ok(near(Math.abs(t.x),4.2)&&near(t.z,2.1));
    assert.ok(near(bottom(t),top(landing)));
    assert.ok(landing.d/2-Math.abs(t.z)-t.rb>=.039);
    assert.ok(landing.w/2-Math.abs(t.x)-t.rb>=.339);
  }
});
test('Native mainland supports the full footprint of both Cerberus pedestals',async()=>{
  const THREE=await import('three');
  const {WORLD_LANDFORMS}=await import('../src/world-geography.js');
  const {REGIONS}=await import('../src/world-layout.js');
  const region=REGIONS['cerberus-gate'], land=WORLD_LANDFORMS.find(l=>l.id==='unified-mainland');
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
    const {pedestals}=gate(source);assert.equal(pedestals.length,2);
    for(const p of pedestals){
      const g=new THREE.BoxGeometry(p.w,p.h,p.d), mesh=new THREE.Mesh(g,material);
      try{
        mesh.scale.setScalar(region.scale);
        mesh.position.set(region.x+p.x*region.scale,region.y+p.y*region.scale,region.z+p.z*region.scale);
        mesh.updateMatrixWorld(true);
        const bounds=new THREE.Box3().setFromObject(mesh);
        for(const dx of [-.49,0,.49])for(const dz of [-.49,0,.49]){
          ray.set(new THREE.Vector3(mesh.position.x+dx*p.w*region.scale,bounds.max.y+1,mesh.position.z+dz*p.d*region.scale),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(ground,false)[0];
          assert.ok(hit,'mainland under each pedestal sample');
          assert.ok(bounds.min.y<hit.point.y&&hit.point.y<bounds.max.y,'pedestal intersects terrain');
        }
      }finally{g.dispose();}
    }
  }finally{geometry.dispose();material.dispose();}
});
