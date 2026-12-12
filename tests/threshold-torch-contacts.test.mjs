import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
const top=b=>b.y+b.h/2, bottom=b=>b.y-b.h/2;
function fixtures(code){
  const a=code.indexOf("  function torch("), b=code.indexOf("  function poplar(",a);
  const c=code.indexOf("  addRegion('threshold', (s, a) => {"), d=code.indexOf("  addRegion('acheron'",c);
  assert.ok(a>=0&&b>a&&c>b&&d>c);
  const boxes=[],cylinders=[],animations=[], statics={},moving={};
  new Function('addRegion','stone','poplar','box','cylinder','animations','M',code.slice(a,b)+code.slice(c,d))(
    (id,build)=>{assert.equal(id,'threshold');build(statics,moving);},()=>{},()=>{},
    (p,w,h,d,m,x,y,z)=>boxes.push({p,w,h,d,m,x,y,z}),
    (p,rt,rb,h,m,x,y,z,n)=>{const o={p,rt,rb,h,m,x,y,z,n,position:{x,y,z},scale:{},rotation:{}};cylinders.push(o);return o;},
    animations,new Proxy({},{get:(_,key)=>key}));
  return {bases:boxes.filter(b=>near(b.w,.56)&&near(b.d,.56)),boxes,cylinders,animations,statics,moving};
}
test('Threshold torch stems have grounded masonry and no unsupported gap',()=>{
  const f=fixtures(source);
  assert.equal(f.bases.length,2);
  for(const side of [-1,1]){
    const x=side*2.35, base=f.bases.find(b=>near(b.x,x));
    const stem=f.cylinders.find(b=>near(b.x,x)&&b.m==='shade');
    assert.ok(base&&stem&&base.p===f.statics);
    assert.ok(near(base.z,stem.z)&&near(base.z,1.1));
    assert.ok(near(bottom(base),-.01));
    assert.ok(top(base)>bottom(stem)&&near(top(base)-bottom(stem),.02));
    assert.ok(base.w/2>stem.rb&&base.d/2>stem.rb);
    assert.ok(Math.abs(base.x)-base.w/2>3.3/2,'keep tread corridor clear');
  }
});
test('Threshold torch bowls, flames, and phase motion retain the original positions',()=>{
  const f=fixtures(source);
  assert.equal(f.cylinders.length,6);
  assert.equal(f.animations.length,2);
  for(const [i,side] of [-1,1].entries()){
    const rows=f.cylinders.filter(b=>near(b.x,side*2.35));
    const [stem,bowl,flame]=rows;
    assert.ok(near(stem.y,.65)&&near(stem.h,1.1)&&near(bowl.y,1.23)&&near(flame.y,1.67));
    assert.equal(flame.p,f.moving);
    f.animations[i](2);
    const phase=i?2.1:.4;
    assert.ok(near(flame.scale.y,.86+Math.sin(2*5.2+phase)*.15));
    assert.ok(near(flame.rotation.z,Math.sin(2*2.8+phase)*.09));
  }
});
test('Torch flame base remains seated in its bowl through flicker and lean',()=>{
  const f=fixtures(source);
  for(const [i,side] of [-1,1].entries()){
    const [,bowl,flame]=f.cylinders.filter(b=>near(b.x,side*2.35));
    for(let j=0;j<=1200;j++){
      f.animations[i](j/24);
      const a=flame.rotation.z, h=flame.h/2*flame.scale.y;
      const baseX=flame.position.x+h*Math.sin(a);
      const baseY=flame.position.y-h*Math.cos(a);
      assert.ok(near(baseX,bowl.x)&&near(baseY,top(bowl)-.02),'base center anchored inside bowl');
      assert.ok(baseY+flame.rb*Math.abs(Math.sin(a))<top(bowl),'tilted base rim cannot float above bowl');
      assert.ok(Math.abs(baseX-bowl.x)+flame.rb<=bowl.rt,'base stays within bowl radius');
    }
  }
});
test('Native southern land supports both threshold torch plinth footprints',async()=>{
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
    const {bases}=fixtures(source);
    assert.equal(bases.length,2);
    for(const b of bases){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.d),material);
      try{
        mesh.scale.setScalar(region.scale);
        mesh.position.set(region.x+b.x*region.scale,region.y+b.y*region.scale,region.z+b.z*region.scale);
        mesh.updateMatrixWorld(true);
        const bounds=new THREE.Box3().setFromObject(mesh);
        for(const dx of [-.49,0,.49])for(const dz of [-.49,0,.49]){
          ray.set(new THREE.Vector3(mesh.position.x+dx*b.w*region.scale,bounds.max.y+1,mesh.position.z+dz*b.d*region.scale),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(ground,false)[0];
          assert.ok(hit,'land must exist under torch plinth');
          assert.ok(bounds.min.y<hit.point.y&&hit.point.y<bounds.max.y,'plinth must intersect ground');
        }
      }finally{mesh.geometry.dispose();}
    }
  }finally{geometry.dispose();material.dispose();}
});
