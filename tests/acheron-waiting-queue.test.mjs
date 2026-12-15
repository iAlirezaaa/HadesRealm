import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { riverCenterZ } from '../src/world-layout.js';
import { acheronHalfWidth, WORLD_LANDFORMS } from '../src/world-geography.js';
import { ambientSeconds } from '../src/living-clock.js';

const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const block=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start+1);assert.ok(start>=0&&end>start,'production extraction boundary');return source.slice(start,end);};
const queuePose=new Function('riverZ',block('  function queueShadePose(','  const shadePose =')+';return queueShadePose')(riverCenterZ);
const base=Date.UTC(2026,11,3);
function inside(x,z,points) {
  let result=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [xi,zi]=points[i],[xj,zj]=points[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)result=!result;
  }
  return result;
}
test('Acheron waiting group stays in twelve separated slots on the southern bank over UTC replay',()=>{
  const land=WORLD_LANDFORMS.find(l=>l.id==='unified-southern-country');
  assert.ok(land);
  for(let day=-1;day<=1;day++)for(let sec=0;sec<180;sec+=.5){
    const stamp=base+day*86400000+sec*1000,time=ambientSeconds(stamp);
    let last;
    for(let i=0;i<12;i++){
      const p=queuePose(i,time);
      assert.deepEqual(p,queuePose(i,time));
      assert.ok(p.z-riverCenterZ(p.x)>acheronHalfWidth(p.x)+1.2);
      assert.ok(p.x-.75>-92.8,'east of the portico footprint');
      assert.ok(Math.abs(p.y+.195*p.scale-land.top)<1e-8);
      for(const dx of [-.75,.75])for(const dz of [-.75,.75]){
        assert.ok(inside(p.x+dx,p.z+dz,land.outline));
        assert.ok(!land.holes.some(h=>inside(p.x+dx,p.z+dz,h)));
      }
      if(last)assert.ok(Math.hypot(p.x-last.x,p.z-last.z)>1.15);
      last=p;
    }
  }
});
for(const webgl of [true,false])test('Actual batched waiting shades are grounded and keep their spacing ('+(webgl?'WebGL':'SVG')+')',()=>{
  const scene=new THREE.Scene(),materials=new Set(),animations=[],motionRoots=[];
  const scope={THREE,mergeGeometries,webgl,scene,materials,animations,motionRoots,riverZ:riverCenterZ};
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const run=new Function('scope','const {'+Object.keys(scope).join(',')+'}=scope;\n'+palette+'\n'
    +block('  function mat(','  const world =')+block('  const shadeMaterial =','  const currents =')
    +'\nreturn {shadePose,updateShadeQueue};');
  const {shadePose,updateShadeQueue}=run(scope);
  try{
    assert.equal(shadePose.length,12);
    for(const sec of [0,20,45,90,112,145,411.2]){
      const time=ambientSeconds(base+sec*1000);updateShadeQueue(time);scene.updateMatrixWorld(true);
      const boxes=shadePose.map(({shade,index})=>{
        assert.equal(shade.name,'acheron-shade-'+(index+1));
        const b=new THREE.Box3().setFromObject(shade,true);
        assert.ok(Math.abs(b.min.y-.6)<.01,'robe/fold meets ground');
        assert.ok(b.min.x>-92.8);
        assert.ok(b.min.z>riverCenterZ(shade.position.x)+acheronHalfWidth(shade.position.x));
        return b;
      });
      for(let i=0;i<boxes.length-1;i++)assert.ok(boxes[i].max.x<boxes[i+1].min.x,'no overlap between adjacent shade bounds');
      // Measure every actual batched vertex, not a nominal cylinder width.
      // Radial clearance holds for any orientation on the .62-wide plank.
      let eligible=0;
      for(const {shade,index} of shadePose){
        const p=queuePose(index,time);
        assert.equal(shade.userData.boardingCandidate,p.boardingCandidate);
        assert.equal(shade.scale.y,p.scale);
        assert.equal(shade.scale.x,p.horizontalScale);
        assert.equal(shade.scale.z,p.horizontalScale);
        let radius=0,vertices=0;
        shade.traverse(mesh=>{
          if(!mesh.isMesh)return;
          const position=mesh.geometry.getAttribute('position');
          for(let i=0;i<position.count;i++){
            const v=mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(position,i));
            radius=Math.max(radius,Math.hypot(v.x-shade.position.x,v.z-shade.position.z));
            vertices++;
          }
        });
        assert.ok(vertices>0&&Number.isFinite(radius));
        if(p.boardingCandidate){
          eligible++;
          assert.ok(radius<=.25,'at least .06 clearance on each side of the .62 plank');
          assert.ok(radius/.60>.31,'old unmodified silhouette fails the plank width');
        }else{
          assert.equal(p.horizontalScale,p.scale,'other nine silhouettes unchanged');
          assert.ok(radius>.31,'do not classify wider shades as eligible');
        }
      }
      assert.equal(eligible,3);
    }
  }finally{scene.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());}
});

test('Only three narrow-robed shades are designated for future single-file transfer',()=>{
  const candidates=[];
  for(let i=0;i<12;i++){
    const p=queuePose(i,0);
    if(p.boardingCandidate)candidates.push(i);
    assert.equal(p.scale,.78+i%4*.085,'original height scale');
    assert.equal(p.horizontalScale,p.scale*(p.boardingCandidate?.60:1));
    assert.equal(p.y,.6-.195*p.scale,'unchanged ground contact');
    for(const time of [0,20,90,180,411.2,86400]){
      const q=queuePose(i,time);
      assert.equal(q.horizontalScale,p.horizontalScale);
      assert.equal(q.boardingCandidate,p.boardingCandidate);
    }
  }
  assert.deepEqual(candidates,[0,4,8]);
});
