import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
function actual(s){
  const columnStart=s.indexOf('  function column('),columnEnd=s.indexOf('  function torch(',columnStart);
  const start=s.indexOf('  for (const [cx, cz, base]'),end=s.indexOf('  batch(horizon);',start);
  assert.ok(columnStart>=0&&columnEnd>columnStart&&start>=0&&end>start);
  const boxes=[],cylinders=[];
  new Function('horizon','box','cylinder','M',s.slice(columnStart,columnEnd)+s.slice(start,end))(
    {},(_,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    (_,rt,rb,h,m,x,y,z)=>cylinders.push({rt,rb,h,m,x,y,z}),
    {bone:'bone',light:'light',shade:'shade'});
  return {caps:boxes.filter(b=>b.m==='light'),beams:boxes.filter(b=>b.m==='shade'),cylinders};
}
function supportCheck(s){
  const {caps,beams,cylinders}=actual(s);
  assert.equal(caps.length,14);assert.equal(cylinders.length,28);
  for(const [cx,z] of [[-179,-60],[91,-157]]){
    const row=caps.filter(c=>c.z===z).sort((a,b)=>a.x-b.x);
    assert.equal(row.length,7);
    for(let i=0;i<7;i++){
      const c=row[i];
      assert.ok(near(c.x,cx+i*3.7)&&near(c.w,1.4)&&near(c.h,.14)&&near(c.d,1.4));
      assert.ok(near(c.y+c.h/2,3.4+(i===0?5.1:6.2)+.035),'capital top');
      const shaft=cylinders.find(v=>near(v.x,c.x)&&v.z===z&&v.m==='bone');
      assert.ok(shaft&&near(shaft.y-shaft.h/2,3.4),'shaft remains on ground');
      const covering=beams.filter(b=>b.z===z&&c.x>=b.x-b.w/2-1e-8&&c.x<=b.x+b.w/2+1e-8);
      assert.equal(covering.length,i===0?0:1,'one lintel per retained support; broken column stays isolated');
      for(const b of covering) assert.ok(near(c.y+c.h/2-(b.y-b.h/2),.085),'capital overlaps soffit by .085');
    }
  }
}
function spanCheck(s){
  const {beams}=actual(s);assert.equal(beams.length,4);
  for(const [cx,z] of [[-179,-60],[91,-157]]){
    const row=beams.filter(b=>b.z===z).sort((a,b)=>a.x-b.x);assert.equal(row.length,2);
    for(const [i,first] of [1,4].entries()){
      const b=row[i];assert.ok(near(b.x-b.w/2,cx+first*3.7-.1));
      assert.ok(near(b.x+b.w/2,cx+(first+2)*3.7));
      assert.ok(near(b.y,9.8)&&near(b.h,.5)&&near(b.d,1.7));
    }
    assert.ok(near(row[1].x-row[1].w/2-(row[0].x+row[0].w/2),3.6),'original broken span remains open');
  }
}
test('Ruined horizon porticoes retain every column and seat all surviving lintels on their capitals',()=>supportCheck(source));
test('Surviving lintel runs retain their exterior ends and open gap without coplanar overlap',()=>spanCheck(source));
test('Native Three.js rays confirm each surviving lintel meets three capital meshes',async()=>{
  const THREE=await import('three');
  const {caps,beams}=actual(source),material=new THREE.MeshBasicMaterial(),meshes=[];
  const make=b=>{const m=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.d),material);m.position.set(b.x,b.y,b.z);m.updateMatrixWorld(true);meshes.push(m);return m;};
  try{
    const capMeshes=caps.map(make),beamMeshes=beams.map(make);
    const ray=new THREE.Raycaster();
    for(const [i,b] of beams.entries()){
      const supports=caps.filter(c=>c.z===b.z&&c.x>=b.x-b.w/2-1e-8&&c.x<=b.x+b.w/2+1e-8);
      assert.equal(supports.length,3);
      for(const c of supports){
        // At the outer capital sample slightly inside the surviving beam.
        const x=Math.max(b.x-b.w/2+.1,Math.min(c.x,b.x+b.w/2-.1));
        ray.set(new THREE.Vector3(x,b.y+b.h/2+1,b.z),new THREE.Vector3(0,-1,0));
        const top=ray.intersectObject(beamMeshes[i],false)[0],cap=ray.intersectObject(capMeshes[caps.indexOf(c)],false)[0];
        assert.ok(top&&cap);
        assert.ok(Math.abs(top.point.y-(b.y+b.h/2))<1e-6);
        assert.ok(Math.abs(cap.point.y-(b.y-b.h/2)-.085)<1e-6,'physical capital contact');
      }
    }
  }finally{meshes.forEach(m=>m.geometry.dispose());material.dispose();}
});
