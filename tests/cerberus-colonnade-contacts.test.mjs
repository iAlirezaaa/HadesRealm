import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
function actualColonnade(){
  const region=source.indexOf("  addRegion('cerberus-gate',");
  const start=source.indexOf('    for (const side of [-1, 1]) {',region);
  const end=source.indexOf('    for (const x of [-3.5, 3.5])',start);
  assert.ok(region>=0&&start>region&&end>start);
  const boxes=[],columns=[];
  new Function('s','M','box','column',source.slice(start,end))({},
    {stone:'stone',rock:'rock',bone:'bone'},
    (_,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    (_,x,z,base,height,radius)=>columns.push({x,z,base,height,radius}));
  return {beams:boxes.filter(b=>b.y===4.55),plinths:boxes.filter(b=>b.d===3.5&&b.m==='rock'),columns,piers:boxes.filter(b=>b.m==='rock'&&near(b.w,1.8))};
}
test('Cerberus side colonnades have continuous nonoverlapping beams and grounded plinths',()=>{
  const {beams,plinths}=actualColonnade();
  for(const group of [beams,plinths]){
    assert.equal(group.length,2);
    for(const side of [-1,1]){
      const b=group.find(b=>Math.sign(b.x)===side);
      assert.ok(b&&near(Math.abs(b.x)-b.w/2,5.275)&&near(Math.abs(b.x)+b.w/2,13.4));
    }
    assert.ok(group[0].x+group[0].w/2<group[1].x-group[1].w/2);
  }
  assert.ok(plinths.every(b=>near(b.y-b.h/2,-.01)&&near(b.y+b.h/2,.235)));
  assert.ok(beams.every(b=>near(b.y-b.h/2,4.37)&&near(b.y+b.h/2,4.73)));
});
test('All ten existing Cerberus side columns retain even spacing and contact both support bands',()=>{
  const {beams,plinths,columns}=actualColonnade();
  assert.equal(columns.length,10);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const c=columns.find(c=>near(c.x,side*(6.2+i*1.65)));
    assert.ok(c&&near(c.z,-2.1)&&near(c.base,.2)&&near(c.height,4.2)&&near(c.radius,.31));
    assert.ok(plinths.some(p=>Math.abs(c.x-p.x)+c.radius<=p.w/2&&c.base<=p.y+p.h/2&&p.y-p.h/2<=0));
    assert.ok(beams.some(p=>Math.abs(c.x-p.x)+c.radius*1.4<=p.w/2&&c.base+c.height+.035>=p.y-p.h/2));
  }
});

test('Cerberus end piers meet the two bands without volume overlap and clear every column capital',()=>{
  const {beams,plinths,columns,piers}=actualColonnade();
  assert.equal(piers.length,2);
  for(const side of [-1,1]){
    const pier=piers.find(b=>Math.sign(b.x)===side);
    assert.ok(pier&&near(Math.abs(pier.x),14.3)&&near(pier.y-pier.h/2,-.01)&&near(pier.y+pier.h/2,6.3));
    const face=Math.abs(pier.x)-pier.w/2;
    for(const group of [beams,plinths]){
      const b=group.find(b=>Math.sign(b.x)===side);
      assert.ok(near(Math.abs(b.x)+b.w/2,face),'flush end joint');
      assert.ok(Math.min(b.z+b.d/2,pier.z+pier.d/2)>Math.max(b.z-b.d/2,pier.z-pier.d/2),'joint shares depth');
    }
    for(const c of columns.filter(c=>Math.sign(c.x)===side)){
      assert.ok(face-Math.abs(c.x)-c.radius*1.4>=.16,'full capital clear of pier');
    }
  }
});
test('Native Three.js end joints have zero intersection volume and the pier footprint is grounded',async()=>{
  const THREE=await import('three');
  const {WORLD_LANDFORMS}=await import('../src/world-geography.js');
  const {REGIONS}=await import('../src/world-layout.js');
  const {beams,plinths,piers}=actualColonnade(),region=REGIONS['cerberus-gate'];
  const land=WORLD_LANDFORMS.find(l=>l.id==='unified-mainland');
  assert.ok(land&&near(land.top,region.y));
  const shape=new THREE.Shape();
  const trace=(path,points)=>{points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath();};
  trace(shape,land.outline);
  for(const points of land.holes){const hole=new THREE.Path();trace(hole,points);shape.holes.push(hole);}
  const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial(),ground=new THREE.Mesh(geometry,material);
  ground.position.y=land.top;ground.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  const make=b=>{const m=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.d),material);m.scale.setScalar(region.scale);m.position.set(region.x+b.x*region.scale,region.y+b.y*region.scale,region.z+b.z*region.scale);m.updateMatrixWorld(true);return m;};
  try{
    for(const p of piers){
      const pier=make(p),bounds=new THREE.Box3().setFromObject(pier);
      try{
        for(const b of [...beams,...plinths].filter(b=>Math.sign(b.x)===Math.sign(p.x))){
          const mesh=make(b);
          try{
            const bb=new THREE.Box3().setFromObject(mesh);
            const gap=p.x>0?bounds.min.x-bb.max.x:bb.min.x-bounds.max.x;
            assert.ok(Math.abs(gap)<1e-5,'native flush joint');
          }finally{mesh.geometry.dispose();}
        }
        for(const dx of [-.49,0,.49])for(const dz of [-.49,0,.49]){
          ray.set(new THREE.Vector3(pier.position.x+dx*p.w*region.scale,bounds.max.y+1,pier.position.z+dz*p.d*region.scale),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(ground,false)[0];
          assert.ok(hit&&bounds.min.y<hit.point.y&&hit.point.y<bounds.max.y,'end pier terrain support');
        }
      }finally{pier.geometry.dispose();}
    }
  }finally{geometry.dispose();material.dispose();}
});
