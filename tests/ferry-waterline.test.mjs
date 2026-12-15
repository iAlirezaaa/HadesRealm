import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REGIONS, RIVER, riverCenterZ } from '../src/world-layout.js';
import { acheronSurfaceY, acheronHalfWidth } from '../src/world-geography.js';
import { ferryPose, ambientSeconds, ferryTransferTimeline, ferryTransferSample, ferryFarEgressTimeline, ferryFarEgressSample, ferryNearApproachTimeline, ferryNearApproachSample, ferryPassengerSamples } from '../src/living-clock.js';

// Exercise the actual batched hull and actual motion function, not a mock boat.
function fixture(webgl,withPassengers=false) {
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const block=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start+1);assert.ok(start>=0&&end>start,'production extraction boundary');return source.slice(start,end);};
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  // The isolated boat extraction omits the earlier road-building block.
  // Reconstruct its input from the same authored path call and real vertex
  // generator, rather than masking a missing dependency with an empty array.
  const roadLine=source.split('\n').find(line=>line.startsWith('  path([[REGIONS.acheron.x + 11,'));
  assert.ok(roadLine,'production far-bank road call');
  const roadVertices=new Function(block('  function northDockRoadVertices(','  // Retain the actual first upward triangle')+'\nreturn northDockRoadVertices;')();
  let farDockRoadSurface;
  new Function('path','REGIONS','M',roadLine)((points,width,material,dashed,shoreWidth)=>{
    assert.equal(dashed,false,'solid far-bank road');
    farDockRoadSurface=roadVertices(points,width,shoreWidth).slice(0,9);
  },REGIONS,{});
  assert.ok(farDockRoadSurface?.length===9&&farDockRoadSurface.every(Number.isFinite),'real far-bank triangle');
  const scene=new THREE.Scene(),materials=new Set();
  const scope={THREE,mergeGeometries,webgl,scene,materials,motionRoots:[],animations:[],waterY:RIVER.waterY,riverZ:riverCenterZ,ferryPose,ambientSeconds,ferryTransferTimeline,ferryTransferSample,ferryFarEgressTimeline,ferryFarEgressSample,ferryNearApproachTimeline,ferryNearApproachSample,ferryPassengerSamples,farDockRoadSurface};
  const run=new Function('scope','const {'+Object.keys(scope).join(',')+'}=scope;\n'+palette+'\n'
    +block('  function mat(','  const world =')
    +block('  const boat = new THREE.Group();','  const shadeMaterial =')
    +(withPassengers?block('  const shadeMaterial =','  const currents =')+block('  // Reuse the two eligible queue models',"  addRegion('cerberus-gate',"): '')
    +"\nreturn {boat,oar,updateFerry,crossingStart,crossingEnd,farGangwayRoot,farGangwayPivot,farGangwayDeck,gangwayLayout,nearGangwayRoot,nearGangwayPivot,nearGangwayDeck,nearLayout,blade:oar.children.find(o=>o.isMesh&&o.material===M.stone),hull:boat.children.find(o=>o.isMesh&&o.material===M.wood)"+(withPassengers?',shadePose,ferryPassengerActors,updateShadeQueue,updateFerryPassengers':'')+"};");
  const result=run(scope);
  assert.ok(result.hull,'actual batched hull');
  assert.equal(result.boat.userData.ferryFarRoadRoutes.length,2,'both road continuations use the actual triangle');
  return {...result,dispose(){scene.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());}};
}
const base=Date.UTC(2026,11,3);
for(const webgl of [true,false])test('Charon hull straddles the water surface throughout both crossing directions ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,hull,updateFerry}=env,points=hull.geometry.getAttribute('position');
    const samples=[20,45,90,115,145].map(s=>base+s*1000);
    for(const day of [-1,0,1])for(let s=0;s<180;s+=.5)samples.push(base+day*86400000+s*1000);
    function measure(){
      boat.updateMatrixWorld(true);let low=Infinity,high=-Infinity,maxBank=-Infinity;
      for(let i=0;i<points.count;i++){
        const p=hull.localToWorld(new THREE.Vector3().fromBufferAttribute(points,i));
        const clearance=p.y-acheronSurfaceY(p.x);
        low=Math.min(low,clearance);high=Math.max(high,clearance);
        maxBank=Math.max(maxBank,Math.abs(p.z-riverCenterZ(p.x))-acheronHalfWidth(p.x));
      }
      assert.ok(points.count>0&&[low,high,maxBank].every(Number.isFinite),'non-empty finite hull vertex measurements');
      return {low,high,maxBank};
    }
    let oldGap=false;
    for(const stamp of samples){
      updateFerry(stamp);const {low,high,maxBank}=measure();
      assert.ok(low<-.01,'the actual hull must penetrate the water, never float above it: '+stamp+' '+low);
      assert.ok(high>.10,'upper hull must remain above water: '+stamp+' '+high);
      assert.ok(maxBank<0,'actual hull must remain inside the river banks: '+stamp+' '+maxBank);
      // Reproduce the old +0.14 root elevation without changing any motion.
      boat.position.y+=.24;const old=measure();oldGap||=old.low>0;
    }
    assert.ok(oldGap,'old height must reproduce a physical floating hull');
  }finally{env.dispose();}
});

 
// The ferry route is linear in world space. A separating plane on each side
// of the entire swept sphere is stronger than a few non-intersecting frames.
// Derive dock extrema from the real authored primitive calls; use the actual
// batched Three.js vertices for the hull, rower, and independently hinged oar.
function dockLimits() {
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const start=source.indexOf("  addRegion('acheron', (s) => {");
  const end=source.indexOf('    // A long Greek portico',start);
  assert.ok(start>=0&&end>start,'extract exactly the two dock assemblies');
  const region=REGIONS.acheron;
  const limits=[-Infinity,Infinity],counts=[0,0];
  function include(x,radius) {
    const center=region.x+x*region.scale,extent=radius*region.scale;
    if(x<0){limits[0]=Math.max(limits[0],center+extent);counts[0]++;}
    else {limits[1]=Math.min(limits[1],center-extent);counts[1]++;}
  }
  const M={wood:'wood',woodEdge:'woodEdge',stone:'stone'};
  new Function('addRegion','box','cylinder','M',source.slice(start,end)+'\n});')(
    (id,build)=>{assert.equal(id,'acheron');build({});},
    (p,w,h,d,m,x)=>include(x,w/2),
    (p,rt,rb,h,m,x)=>include(x,Math.max(rt,rb)),M);
  assert.deepEqual(counts,[47,77],'include both complete dock assemblies, both low landings and supports');
  assert.ok(limits.every(Number.isFinite)&&limits[0]<limits[1]);
  return limits;
}
function radiusInRoot(root,exclude) {
  let radius=0,count=0;
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  root.traverse(object=>{
    if(!object.isMesh) return;
    for(let p=object;p;p=p.parent) if(p===exclude)return;
    const position=object.geometry.getAttribute('position');
    const matrix=new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld);
    const vertex=new THREE.Vector3();
    for(let i=0;i<position.count;i++){
      vertex.fromBufferAttribute(position,i).applyMatrix4(matrix);
      radius=Math.max(radius,vertex.length());count++;
    }
  });
  assert.ok(count>0&&Number.isFinite(radius)&&radius>0);
  return radius;
}
for(const webgl of [true,false])test('The complete ferry swept volume stays clear of both dock assemblies ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,oar,crossingStart,crossingEnd,updateFerry}=env;
    const [nearMax,farMin]=dockLimits();
    const radius=Math.max(radiusInRoot(boat,oar),oar.position.length()+radiusInRoot(oar));
    // Include the entire oar swing, all yaw turns and hull pitch/roll.
    // The old endpoints are negative controls for the separating corridor.
    assert.ok(-101-radius<=nearMax&&-77+radius>=farMin,'old route fails clearance');
    assert.ok(Math.min(crossingStart.x,crossingEnd.x)-radius>nearMax+.1,'positive near-dock clearance for every orientation');
    assert.ok(Math.max(crossingStart.x,crossingEnd.x)+radius<farMin-.1,'positive far-dock clearance for every orientation');
    assert.ok(crossingStart.z>riverCenterZ(crossingStart.x)&&crossingEnd.z<riverCenterZ(crossingEnd.x),'still crosses the river');
    for(const day of [-1,0,1])for(const sec of [20,45,90,115,145]){
      const stamp=base+day*86400000+sec*1000;
      updateFerry(stamp);
      const pose=ferryPose(stamp);
      const expected=new THREE.Vector3().lerpVectors(crossingStart,crossingEnd,pose.travel);
      assert.ok(Math.hypot(boat.position.x-expected.x,boat.position.z-expected.z)<1e-7,'UTC route follows the cleared corridor');
      boat.updateMatrixWorld(true);
      const swept=new THREE.Box3().setFromObject(boat,true);
      assert.ok(swept.min.x>nearMax+.1&&swept.max.x<farMin-.1,'actual transformed meshes remain clear: '+stamp);
    }
  }finally{env.dispose();}
});


// Verify the actual batched blade through wet power strokes and dry recovery.
for(const webgl of [true,false])test('Charon blade enters water and recovers in both directions ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,blade,updateFerry}=env;
    assert.ok(blade,'actual batched blade');
    const points=blade.geometry.getAttribute('position');
    assert.ok(points.count>0);
    const counts={outbound:{wet:0,dry:0},returning:{wet:0,dry:0}};
    for(const day of [-1,0,1])for(let tick=0;tick<5400;tick++){
      const stamp=base+day*86400000+tick*100;
      updateFerry(stamp);boat.updateMatrixWorld(true);
      let low=Infinity;
      for(let i=0;i<points.count;i++){
        const p=blade.localToWorld(new THREE.Vector3().fromBufferAttribute(points,i));
        low=Math.min(low,p.y-acheronSurfaceY(p.x));
        assert.ok(Math.abs(p.z-riverCenterZ(p.x))<acheronHalfWidth(p.x),'blade stays between banks');
      }
      assert.ok(Number.isFinite(low)&&low>-.7,'bounded blade immersion: '+stamp+' '+low);
      const state=ferryPose(stamp).state;
      if(counts[state]){
        if(low<-.03)counts[state].wet++;
        if(low>.05)counts[state].dry++;
      }else assert.ok(low>.05,'blade lifted at either dock');
    }
    for(const [state,count] of Object.entries(counts)){
      assert.ok(count.wet>100,state+' has repeated wet strokes');
      assert.ok(count.dry>100,state+' has repeated dry recovery');
    }
  }finally{env.dispose();}
});


// Verify the articulated working arm on the actual moving batched shaft.
// The old model has two fixed arms and no connected hand.
for(const webgl of [true,false])test('Charon working hand follows the shaft with rigid arm links ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,oar,updateFerry}=env;
    const upper=boat.getObjectByName('charon-grip-upper');
    const lower=boat.getObjectByName('charon-grip-lower');
    const hand=boat.getObjectByName('charon-grip-hand');
    assert.ok(upper?.isMesh&&lower?.isMesh&&hand?.isMesh,'articulated working arm is present');
    const shaft=oar.children.find(o=>o.isMesh&&o.material!==env.blade.material);
    assert.ok(shaft?.isMesh,'actual batched shaft');
    shaft.geometry.computeBoundingBox();
    const point=new THREE.Vector3(0,0,-.9).applyEuler(new THREE.Euler(.18,.6,-.15)).add(new THREE.Vector3(.08,-.25,.5));
    const center=new THREE.Vector3(.08,-.25,.5);
    const localCenter=shaft.worldToLocal(oar.localToWorld(center.clone()));
    assert.ok(shaft.geometry.boundingBox.containsPoint(localCenter),'shaft has real geometry around authored center');
    const shoulder=new THREE.Vector3(.22,1.53,.8);
    const end=(mesh,sign)=>boat.worldToLocal(mesh.localToWorld(new THREE.Vector3(0,sign*.145,0)));
    function measure(stamp){
      updateFerry(stamp);boat.updateMatrixWorld(true);
      const target=boat.worldToLocal(oar.localToWorld(point.clone()));
      const actual=boat.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
      assert.ok(actual.distanceTo(target)<1e-7,'hand remains on the shaft: '+stamp);
      assert.ok(end(upper,-1).distanceTo(shoulder)<1e-7,'shoulder connection');
      assert.ok(end(upper,1).distanceTo(end(lower,-1))<1e-7,'elbow connection');
      assert.ok(end(lower,1).distanceTo(actual)<1e-7,'wrist connection');
      const pointOnMesh=shaft.worldToLocal(oar.localToWorld(point.clone()));
      assert.ok(shaft.geometry.boundingBox.containsPoint(pointOnMesh),'grip lies inside actual shaft bounds');
      return [upper.position.toArray(),upper.quaternion.toArray(),lower.position.toArray(),lower.quaternion.toArray(),hand.position.toArray()];
    }
    const counts={};
    for(const day of [-1,0,1])for(let tick=0;tick<540;tick++){
      const stamp=base+day*86400000+tick*1000;
      measure(stamp);const state=ferryPose(stamp).state;counts[state]=(counts[state]||0)+1;
    }
    for(const state of ['outbound','returning','near-dock','far-dock'])assert.ok(counts[state]>0,state);
    for(const stamp of [Date.parse('2026-12-03T00:06:51.200Z'),Date.parse('2026-12-03T00:01:52.000Z'),base+20000]){
      const first=measure(stamp);measure(stamp+72000);
      assert.deepEqual(measure(stamp),first,'same held UTC reconstructs identical arm pose');
    }
  }finally{env.dispose();}
});

for(const webgl of [true,false])test('Actual ferry settles on both banks before future boarding ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,updateFerry,crossingStart,crossingEnd}=env;
    let oldWouldMove=false;
    for(const day of [-1,0,1]){
      const start=base+day*86400000,p=ferryPose(start);
      for(const sec of [1,3,p.far+15,p.far+17,p.home+15,p.home+17]){
        const stamp=start+sec*1000,pose=ferryPose(stamp);
        assert.ok(pose.moored);
        updateFerry(stamp);
        const expected=pose.travel===0?crossingStart:crossingEnd;
        assert.ok(boat.position.distanceTo(expected)<1e-9,'settled hull at authored endpoint');
        assert.ok(Math.abs(boat.rotation.x)<1e-9&&Math.abs(boat.rotation.z)<1e-9,'settled pitch and roll');
        oldWouldMove||=Math.abs(Math.sin(ambientSeconds(stamp)*1.15)*.055)>.01;
      }
    }
    assert.ok(oldWouldMove,'negative control: old continuous bob moves at these docking times');
  }finally{env.dispose();}
});


// Check the actual batched walking surface in both renderer modes and at
// both settled banks. This is not a gangway or passenger transfer test.
for(const webgl of [true,false])test('Ferry boarding sill is continuous and the remaining gunwales stay intact ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,updateFerry}=env;
    const p=ferryPose(base);
    for(const stamp of [base+1000,base+(p.far+15)*1000]){
      assert.ok(ferryPose(stamp).moored);
      updateFerry(stamp);boat.updateMatrixWorld(true);
      function top(x,z) {
        const origin=boat.localToWorld(new THREE.Vector3(x,.90,z));
        const ray=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0),0,1);
        const hits=ray.intersectObject(boat,true);
        assert.ok(hits.length,'real walking surface at '+x+','+z);
        return boat.worldToLocal(hits[0].point.clone()).y;
      }
      for(const z of [-.8,-.48,-.15]){
        assert.ok(Math.abs(top(.60,z)-.49)<1e-5,'main deck');
        for(const x of [.65,.72,.8])assert.ok(Math.abs(top(x,z)-.485)<1e-5,'continuous sill at '+x+','+z);
        assert.ok(Math.abs(top(-.8,z)-.56)<1e-5,'opposite gunwale stays intact');
      }
      for(const z of [-1.5,.3])assert.ok(Math.abs(top(.8,z)-.56)<1e-5,'remaining gunwale');
    }
  }finally{env.dispose();}
});


// Actual dynamic mesh: a closed rail covers the opening while travelling;
// when raised, the hinge stays attached and the sill remains unobstructed.
for(const webgl of [true,false])test('Ferry boarding gate closes in transit and clears the sill only at settled docks ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,updateFerry}=env,gate=boat.getObjectByName('charon-boarding-gate');
    assert.ok(gate&&gate.children.some(o=>o.isMesh),'real hinged rail mesh');
    const p=ferryPose(base);
    for(const [sec,open] of [[1,true],[p.depart-.5,false],[p.depart+1,false],[p.far+6,false],[p.far+16,true],[p.leave+1,false],[p.home+6,false],[p.home+16,true]]){
      const stamp=base+sec*1000,q=ferryPose(stamp);
      updateFerry(stamp);boat.updateMatrixWorld(true);
      assert.ok(Math.abs(gate.rotation.x+Math.PI/2*q.gateOpen)<1e-8,'hinge follows UTC');
      assert.ok(gate.position.distanceTo(new THREE.Vector3(.8,.47,-.94))<1e-8,'fixed hinge bearing');
      if(open||q.gateOpen===0){
        const origin=boat.localToWorld(new THREE.Vector3(.8,1.8,-.48));
        const direction=new THREE.Vector3(0,-1,0).transformDirection(boat.matrixWorld);
        const ray=new THREE.Raycaster(origin,direction,0,2);
        const hits=ray.intersectObject(gate,true);
        assert.equal(hits.length>0,!open,'closed rail covers sill center, raised rail clears it');
      }
    }
  }finally{env.dispose();}
});

for(const webgl of [true,false])test('Far gangway reaches the sill only at the settled far dock ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,updateFerry,farGangwayRoot,farGangwayPivot,farGangwayDeck,gangwayLayout}=env;
    const p=ferryPose(base),at=s=>base+s*1000;
    const endPoint=()=>{
      farGangwayRoot.updateMatrixWorld(true);
      return farGangwayDeck.localToWorld(new THREE.Vector3(0,gangwayLayout.thickness/2,gangwayLayout.length/2));
    };
    updateFerry(at(p.far+16.1));boat.updateMatrixWorld(true);
    const tip=boat.worldToLocal(endPoint());
    assert.ok(tip.x>.60&&tip.x<.84&&Math.abs(tip.z+.48)<.01,'tip overlaps actual sill');
    assert.ok(tip.y>.485&&tip.y<.51,'small positive step, no coplanar paving');
    const hinge=farGangwayDeck.localToWorld(new THREE.Vector3(0,gangwayLayout.thickness/2,-gangwayLayout.length/2));
    const region=REGIONS.acheron;
    assert.ok(Math.abs(hinge.x-(region.x+11-3.12-.30))<.01);
    assert.ok(Math.abs(hinge.z-(region.z-16+13-14*.24-.45))<.01);
    assert.ok(hinge.y>region.y+4.7-1.82-14*.175&&hinge.y<region.y+4.7-1.82-14*.175+.025);
    for(const s of [0,p.depart+3,p.far+6,p.leave-.5,p.leave+3,p.home+6]){
      updateFerry(at(s));const point=endPoint();
      assert.ok(Math.abs(farGangwayPivot.rotation.x+Math.PI/2)<1e-9,'stowed outside deployed window');
      assert.ok(point.y>gangwayLayout.hinge[1]+gangwayLayout.length-.001,'upright deck');
      assert.ok(Math.hypot(point.x-gangwayLayout.hinge[0],point.z-gangwayLayout.hinge[2])<.051);
    }
  }finally{env.dispose();}
});

 
for(const webgl of [true,false])test('Near gangway reaches the boarding deck across the UTC slot boundary ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,updateFerry,nearGangwayRoot,nearGangwayPivot,nearGangwayDeck,nearLayout}=env;
    const p=ferryPose(base),at=s=>base+s*1000;
    for(const s of [1,p.depart-2.1,p.home+16.1,179.99,180]){
      updateFerry(at(s));boat.updateMatrixWorld(true);nearGangwayRoot.updateMatrixWorld(true);
      assert.equal(ferryPose(at(s)).nearGangway,1);
      for(const x of [-nearLayout.width/2,0,nearLayout.width/2]){
        const tip=boat.worldToLocal(nearGangwayDeck.localToWorld(new THREE.Vector3(x,nearLayout.thickness/2,nearLayout.length/2)));
        assert.ok(tip.x>.50&&tip.x<.84&&tip.z>-.94&&tip.z<-.02,'both walking edges reach actual deck/sill inside opening');
        assert.ok(tip.y>.49&&tip.y<.51,'tip remains above deck without coplanar surface');
      }
    }
    for(const s of [p.depart-.5,p.depart+3,p.far+16.1,p.leave+3,p.home+6,p.home+14.5]){
      updateFerry(at(s));assert.equal(ferryPose(at(s)).nearGangway,0);
      assert.ok(Math.abs(nearGangwayPivot.rotation.x+Math.PI/2)<1e-9,'stowed when not moored with gate raised');
    }
  }finally{env.dispose();}
});

 // Verify the authored passenger paths on the actual batched deck in both
 // renderer modes. Do not infer a shore connection from these raycasts.
for(const webgl of [true,false])test('Ferry passenger footprints meet the actual deck ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl);
  try{
    const {boat,updateFerry}=env,p=boat.userData.ferryPassengerPlan;
    assert.deepEqual(p.berths.map(b=>b.candidateIndex),[0,4]);
    assert.deepEqual(p.reserve,[8]);
    const sample=(center)=>{
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        const x=center[0]+p.radius*Math.cos(a),z=center[2]+p.radius*Math.sin(a);
        const origin=boat.localToWorld(new THREE.Vector3(x,center[1]+p.height+.1,z));
        const down=new THREE.Vector3(0,-1,0).transformDirection(boat.matrixWorld);
        const ray=new THREE.Raycaster(origin,down,0,p.height+.2);
        const hit=ray.intersectObject(boat,true)[0];
        assert.ok(hit,'actual deck under footprint');
        assert.ok(Math.abs(boat.worldToLocal(hit.point.clone()).y-center[1])<1e-5,'unobstructed walking surface');
      }
    };
    const schedule=ferryPose(base);
    for(const s of [1,schedule.far+16.1]){
      updateFerry(base+s*1000);boat.updateMatrixWorld(true);
      for(const berth of p.berths)for(let j=1;j<berth.path.length;j++)for(let k=0;k<=20;k++){
        const a=berth.path[j-1],b=berth.path[j];
        sample(a.map((v,i)=>v+(b[i]-v)*k/20));
      }
    }
    for(const day of [-1,0,1])for(let s=0;s<180;s+=2){
      updateFerry(base+day*86400000+s*1000);boat.updateMatrixWorld(true);
      for(const berth of p.berths)sample(berth.path.at(-1));
    }
  }finally{env.dispose();}
});

for(const webgl of [true,false])test('Real ferry shade models consume UTC contacts without aliasing or overriding cutaway visibility ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl,true);
  try{
    const {boat,shadePose,ferryPassengerActors,updateShadeQueue,updateFerry,updateFerryPassengers}=env;
    assert.equal(ferryPassengerActors.size,4);
    const reserve=shadePose.find(s=>s.index===8).shade;
    const base=Date.UTC(2026,11,8,20,15);
    const identities=new Map(),phases=new Set();
    let overlap=false,hidden=false,partial=false;
    const stamps=[];
    for(let t=-16;t<180;t+=.125)stamps.push(base+t*1000);
    stamps.push(base-1,base,base+1,Date.parse('2026-12-08T20:16:19.225Z'),Date.parse('2026-12-08T20:16:29.027Z'),Date.parse('2026-12-08T20:16:29.527Z'));
    // Exact near-road and sill frames where the SVG actor was absent despite gain=1.
    for(const t of ['20:14:44.156','20:14:45.885','20:14:48.259','20:14:49.988'])
      stamps.push(Date.parse(`2026-12-08T${t}Z`));
    const root=[...ferryPassengerActors.values()][0].actor;
    root.visible=false;
    for(const stamp of stamps){
      updateShadeQueue(ambientSeconds(stamp));
      const reservePosition=reserve.position.clone();
      updateFerry(stamp);updateFerryPassengers();
      assert.equal(root.visible,false,'cutaway owns root visibility');
      assert.ok(reserve.position.equals(reservePosition),'reserve stays in the original queue');
      assert.ok(reserve.children.every(c=>c.visible),'reserve stays visible');
      const samples=boat.userData.ferryPassengerSamples;
      assert.ok(samples.length===2||samples.length===4);
      const assigned=new Set();
      for(const p of samples){
        const key=((p.slot%2+2)%2)+':'+p.candidateIndex;
        const entry=ferryPassengerActors.get(key);
        assert.ok(entry&&!assigned.has(entry.actor));
        assigned.add(entry.actor);
        assert.equal(entry.actor.userData.ferryTripId,p.id);
        assert.equal(entry.actor.userData.motionRadius,
          ['approach','waiting','egress','arrived'].includes(p.phase)?0:.75,
          'both shore approaches use mesh occlusion; gangways and deck retain whole-root probes');
        if(identities.has(p.id))assert.equal(identities.get(p.id),entry.actor);
        identities.set(p.id,entry.actor);
        phases.add(p.phase);
        for(const {part,opacity} of entry.parts){
          assert.equal(part.visible,p.gain>0);
          assert.ok(Math.abs(part.material.opacity-opacity*p.gain)<1e-10);
        }
        if(p.gain===0){hidden=true;continue;}
        if(p.gain<1)partial=true;
        const contact=new THREE.Vector3(...p.position);
        if(p.frame==='boat')boat.localToWorld(contact);
        const body=entry.actor;
        body.updateWorldMatrix(true,true);
        const bounds=new THREE.Box3().setFromObject(body,true);
        assert.ok(Math.abs(body.position.x-contact.x)<1e-8&&Math.abs(body.position.z-contact.z)<1e-8);
        assert.ok(Math.abs(bounds.min.y-contact.y)<.01,'actual robe hem follows sampled contact');
        assert.ok(Number.isFinite(body.rotation.y));
      }
      for(const {actor,parts} of ferryPassengerActors.values()){
        if(!assigned.has(actor)){
          assert.ok(parts.every(({part})=>!part.visible),'unassigned actor is hidden');
          assert.equal(actor.userData.motionRadius,.75,'idle pool resets occlusion policy');
        }
      }
      if(samples.length===4)overlap=true;
    }
    assert.ok(overlap&&hidden&&partial);
    for(const phase of ['waiting','approach','boarding','aboard','disembarking','egress','arrived'])assert.ok(phases.has(phase),phase);
    assert.equal(new Set([...ferryPassengerActors.values()].flatMap(e=>e.parts.map(p=>p.part.material))).size,
      [...ferryPassengerActors.values()].reduce((n,e)=>n+e.parts.length,0),'each actor owns its fade materials');
  }finally{env.dispose();}
});


for(const webgl of [true,false])test('Actual ferry actor yaw is continuous at both berth handoffs ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=fixture(webgl,true);
  try{
    const {boat,ferryPassengerActors,updateFerry,updateFerryPassengers}=env;
    const stamp=Date.UTC(2026,11,8,20,15);
    updateFerry(stamp);
    const timing=boat.userData.ferryTransferTiming;
    assert.ok(timing);
    const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
    const read=(id,t,phase)=>{
      updateFerry(t);updateFerryPassengers();
      const sample=boat.userData.ferryPassengerSamples.find(p=>p.candidateIndex===id&&p.slot===timing.slot);
      assert.ok(sample&&sample.phase===phase&&sample.gain===1,phase);
      const actor=ferryPassengerActors.get(((sample.slot%2+2)%2)+':'+id).actor;
      assert.equal(actor.userData.ferryTripId,sample.id);
      return {yaw:actor.rotation.y,contact:actor.position.clone(),actor};
    };
    for(const id of [0,4]){
      const b=timing.boarding.find(j=>j.candidateIndex===id),d=timing.disembarking.find(j=>j.candidateIndex===id);
      for(const [time,from,to] of [[b.end,'boarding','aboard'],[d.start,'aboard','disembarking']]){
        const a=read(id,stamp+time*1000-1,from),z=read(id,stamp+time*1000+1,to);
        assert.equal(a.actor,z.actor);
        assert.ok(angle(a.yaw,z.yaw)<.03,from+' -> '+to+' '+id);
        assert.ok(a.contact.distanceTo(z.contact)<.01,'no jump in actual model contact');
        assert.equal(read(id,stamp+time*1000-1,from).yaw,a.yaw,'deterministic replay');
      }
    }
  }finally{env.dispose();}
});
