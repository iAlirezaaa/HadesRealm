import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
function calls(source){
  const start=source.indexOf('  for (let i = 0; i < 14; i++)');
  const end=source.indexOf('  for (let i = 0; i < 24; i++)',start);
  assert.ok(start>=0&&end>start,'avenue geometry exists');
  const result=[];
  new Function('box','cylinder','staticTerrain','M',source.slice(start,end))(
    (_,w,h,d,m,x,y,z)=>result.push({kind:'box',w,h,d,m,x,y,z}),
    (_,rt,rb,h,m,x,y,z,segments)=>result.push({kind:'shaft',rt,rb,h,m,x,y,z,segments}),
    {},{shade:'shade',stone:'stone',pale:'pale'});
  return result;
}
test('All processional plinths reach mainland and every shaft reaches its capital',()=>{
  const records=calls(source);
  assert.equal(records.length,84);
  for(let i=0;i<28;i++){
    const [base,shaft,cap]=records.slice(i*3,i*3+3);
    assert.ok(near(base.y-base.h/2,3.39),'plinth embeds into mainland');
    assert.ok(near(base.y+base.h/2,3.79));
    assert.ok(near(shaft.y-shaft.h/2,3.7),'shaft foot remains seated');
    assert.ok(near(shaft.y+shaft.h/2-(cap.y-cap.h/2),.01),'shaft embeds in capital');
    assert.ok(base.x===shaft.x&&shaft.x===cap.x&&base.z===shaft.z&&shaft.z===cap.z);
  }
});
test('Avenue retains both rows, all materials and original capital profiles',()=>{
  const records=calls(source);
  assert.equal(records.length,84);
  for(let i=0;i<14;i++)for(let j=0;j<2;j++){
    const [base,shaft,cap]=records.slice((i*2+j)*3,(i*2+j+1)*3);
    assert.ok(near(base.x,-27+i*4.1)&&near(base.z,16-i*1.45+(j?1:-1)*7));
    assert.ok(base.kind==='box'&&base.w===1.4&&base.d===1.4&&base.m==='shade');
    assert.ok(shaft.kind==='shaft'&&shaft.rt===.33&&shaft.rb===.48&&shaft.m==='stone'&&shaft.segments===6);
    assert.ok(cap.kind==='box'&&cap.w===1.1&&cap.d===1.1&&cap.h===.22&&cap.m==='pale');
    assert.ok(near(cap.y,7.61+(i%3)*.25));
  }
});
test('Mainland raycasts support each avenue plinth footprint',async()=>{
  const THREE=await import('three');
  const {WORLD_LANDFORMS}=await import('../src/world-geography.js');
  const land=WORLD_LANDFORMS.find(l=>l.id==='unified-mainland');
  const shape=new THREE.Shape();
  const trace=(path,points)=>{points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath();};
  trace(shape,land.outline);
  for(const points of land.holes){const hole=new THREE.Path();trace(hole,points);shape.holes.push(hole);}
  const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial();
  const ground=new THREE.Mesh(geometry,material);
  ground.position.y=land.top;ground.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  try{
    for(const base of calls(source).filter((_,i)=>i%3===0)){
      for(const dx of [-.65,0,.65])for(const dz of [-.65,0,.65]){
        ray.set(new THREE.Vector3(base.x+dx,base.y+1,base.z+dz),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObject(ground,false)[0];
        assert.ok(hit&&near(hit.point.y,3.4)&&hit.point.y>base.y-base.h/2&&hit.point.y<base.y+base.h/2,'plinth footprint has mainland support');
      }
    }
  }finally{geometry.dispose();material.dispose();}
});
