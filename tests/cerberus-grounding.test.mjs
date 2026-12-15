import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REGIONS, PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';
import { preparePopulationRoute, createPopulationPlan } from '../src/population-plan.js';
import { surveyPopulation } from '../scripts/population-architecture-audit.mjs';

// Execute actual production geometry, helpers and gate builder, without DOM.
function gateFixture(webgl) {
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  function block(a,b) {
    const start=source.indexOf(a),end=source.indexOf(b,start+1);
    assert.ok(start>=0&&end>start,'production gate extraction boundary');
    return source.slice(start,end);
  }
  const palette=source.match(/const PALETTE = [^\n]+;/)?.[0];assert.ok(palette);
  const world=new THREE.Group(),animations=[],materials=new Set();
  const scope={THREE,mergeGeometries,REGIONS,webgl,world,animations,materials,occluders:[],motionRoots:[],hitTargets:[]};
  const run=new Function('scope','const {'+Object.keys(scope).join(',')+'}=scope;\n'+palette+'\n'
    +block('  function mat(','  const world =')
    +block('  const regionGroups =','  function poplar(')
    +block("  addRegion('cerberus-gate',","  addRegion('judgement',")
    +"\nreturn regionGroups.get('cerberus-gate');");
  const gate=run(scope);
  return {world,gate,animations,dispose(){
    const resources=new Set(materials);
    world.traverse(object=>{if(object.geometry)resources.add(object.geometry);});
    resources.forEach(resource=>resource.dispose());
  }};
}
for(const webgl of [true,false])test('Cerberus has four grounded paws on the actual upper landing ('+(webgl?'WebGL':'SVG')+')',()=>{
  const env=gateFixture(webgl);
  try{
    const {gate,world,animations}=env;
    const dog=gate.moving.getObjectByName('three-headed-cerberus');assert.ok(dog);
    const paws=dog.children.filter(o=>/^cerberus-paw-[1-4]$/.test(o.name));
    assert.equal(paws.length,4);
    const floorY=gate.y+3*.22*gate.scale;
    const halfDepth=(5.3-2*.32)*gate.scale/2;
    const halfWidth=(10.1-2*.32)*gate.scale/2;
    const down=new THREE.Vector3(0,-1,0);
    function support(paw){
      const position=paw.geometry.getAttribute('position');
      let low=Infinity;const vertices=[];
      for(let i=0;i<position.count;i++){
        const p=paw.localToWorld(new THREE.Vector3().fromBufferAttribute(position,i));
        vertices.push(p);low=Math.min(low,p.y);
      }
      return vertices.filter(p=>Math.abs(p.y-low)<1e-5).map(p=>{
        const ray=new THREE.Raycaster(p.clone().add(new THREE.Vector3(0,.25,0)),down,0,.5);
        const hit=ray.intersectObject(gate.statics,true)[0];
        return {point:p,hit};
      });
    }
    world.updateMatrixWorld(true);
    // Negative control: the identical model at its former position.
    const corrected=dog.position.clone();dog.position.set(.35,.66+.1,3.15);world.updateMatrixWorld(true);
    assert.ok(paws.filter(paw=>support(paw).every(p=>!p.hit)).length>=2,'former front paws must reproduce missing support');
    dog.position.copy(corrected);
    for(const time of [0,25,100]){
      animations.forEach(update=>update(time));world.updateMatrixWorld(true);
      for(const paw of paws){
        const bounds=new THREE.Box3().setFromObject(paw,true);
        assert.ok(bounds.min.x>gate.x-halfWidth&&bounds.max.x<gate.x+halfWidth);
        assert.ok(bounds.min.z>gate.z-halfDepth&&bounds.max.z<gate.z+halfDepth,'whole footprint must be on the upper step');
        for(const {point,hit}of support(paw)){
          assert.ok(hit,'a lowest actual paw vertex must contact a physical floor mesh');
          assert.ok(Math.abs(hit.point.y-floorY)<1e-4,'support must be the upper landing');
          assert.ok(Math.abs(hit.point.y-point.y-.005*gate.scale)<1e-4,'only intended contact overlap, not floating or sunk');
        }
      }
    }
  }finally{env.dispose();}
});


// The dog has no translational gait: its body breathes and its three heads
// and tail rotate about fixed pivots. Reserve an intentionally oversized
// horizontal envelope, independently validated against the real vertices
// below. Ignore vertical separation for this crowd-only screen.
const dogSweepHalf=4;
function gateCrowdEnvelope(source) {
  const start=source.indexOf("  addRegion('cerberus-gate',");
  const end=source.indexOf("  addRegion('judgement',",start);
  assert.ok(start>=0&&end>start);
  const code=source.slice(start,end);
  const placement=code.match(/dog\.position\.set\(([-\d.]+), floor, ([-\d.]+)\)/);
  assert.ok(placement,'authored dog anchor');
  // Fail closed if a future animation changes the fixed-pivot motion law.
  const callback=code.slice(code.lastIndexOf('animations.push((time) => {'));
  assert.match(callback,/^animations\.push\(\(time\) => \{\s*torso\.scale\.y = 0\.85 \+ Math\.sin\(time \* 1\.7\) \* 0\.026;\s*heads\.forEach\(\(\{ head, side \}\) => \{ head\.rotation\.y = side \* 0\.24 \+ Math\.sin\(time \* 0\.51 \+ side \* 1\.8\) \* 0\.11; head\.rotation\.x = Math\.sin\(time \* 0\.72 \+ side \* 2\) \* 0\.045; \}\);\s*tail\.rotation\.z = Math\.sin\(time \* 0\.62\) \* 0\.075;\s*\}\);\s*\}\);\s*$/);
  const g=REGIONS['cerberus-gate'];
  return {region:'cerberus-gate',kind:'cerberus-sweep',
    x:g.x+Number(placement[1])*g.scale,z:g.z+Number(placement[2])*g.scale,
    w:2*dogSweepHalf*g.scale,d:2*dogSweepHalf*g.scale,bottom:-Infinity,top:Infinity};
}

function overlapsDogLane(route,b) {
  // Every interpolated lateral position lies within the four section
  // corners. A rectangle around them is a conservative continuous screen.
  for(let i=1;i<route.points.length;i++){
    const corners=[i-1,i].flatMap(j=>[-route.width*.44,route.width*.44].map(l=>[
      route.points[j][0]+route.laneNormals[j][0]*l,
      route.points[j][2]+route.laneNormals[j][1]*l]));
    const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
    if(Math.max(...xs)>=b.x-b.w/2-.4&&Math.min(...xs)<=b.x+b.w/2+.4&&
       Math.max(...zs)>=b.z-b.d/2-.4&&Math.min(...zs)<=b.z+b.d/2+.4)return true;
  }
  return false;
}

test('All procession lanes and sampled native/SVG crowds clear the reserved Cerberus motion envelope',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const b=gateCrowdEnvelope(source);
  let segments=0;
  for(const definition of PROCESSION_ROUTES){
    const route=preparePopulationRoute(definition);
    assert.equal(overlapsDogLane(route,b),false,route.id);
    const [x,,z]=route.points[0];
    assert.equal(overlapsDogLane(route,{...b,x,z}),true,'negative control '+route.id);
    segments+=route.points.length-1;
  }
  assert.equal(segments,17);
  for(const seed of [3173,1,42,112,20261208]){
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    const {report,examples}=surveyPopulation(plan,[b]);
    assert.deepEqual(examples,{});
    for(const [kind,row] of Object.entries(report)){
      assert.ok(row.checks>0,kind);
      assert.equal(row.hits,0,seed+' '+kind);
      assert.ok(row.min>0,kind);
    }
  }
});

for(const webgl of [true,false])test('Actual Cerberus vertices stay within the reserved full-pivot sweep ('+(webgl?'WebGL':'SVG')+')',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const b=gateCrowdEnvelope(source),env=gateFixture(webgl);
  try{
    const {gate,world,animations}=env,dog=gate.moving.getObjectByName('three-headed-cerberus');
    assert.ok(dog);
    world.updateMatrixWorld(true);
    const root=dog.getWorldPosition(new THREE.Vector3());
    assert.ok(Math.abs(root.x-b.x)<1e-8&&Math.abs(root.z-b.z)<1e-8);
    assert.equal(dog.children.filter(o=>o.isGroup).length,4,'three heads and tail');
    // A sphere around each direct child's pivot encloses any rotation of
    // that child. The only scale change is torso Y, at most .026; its
    // original unit-radius geometry needs less than .03 extra local units.
    // Compute the radius from actual (including batched) vertices.
    let vertexCount=0;
    const pivots=dog.children.map(child=>({child,position:child.position.clone()}));
    for(const {child,position} of pivots){
      let radius=0;
      child.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const vertices=mesh.geometry.getAttribute('position');
        for(let i=0;i<vertices.count;i++){
          const point=dog.worldToLocal(mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(vertices,i)));
          radius=Math.max(radius,point.distanceTo(position));vertexCount++;
        }
      });
      assert.ok(radius>0,'nonempty dog part');
      assert.ok(Math.abs(position.x)+radius+.03<dogSweepHalf,'full X pivot extent '+child.name);
      assert.ok(Math.abs(position.z)+radius+.03<dogSweepHalf,'full Z pivot extent '+child.name);
    }
    assert.ok(vertexCount>100,'actual mesh vertices');
    for(const time of [0,25,100,86400,1796342400,1796428800]){
      animations.forEach(update=>update(time));world.updateMatrixWorld(true);
      assert.ok(dog.getWorldPosition(new THREE.Vector3()).distanceTo(root)<1e-8);
      for(const {child,position} of pivots)assert.ok(child.position.distanceTo(position)<1e-8);
      const box=new THREE.Box3().setFromObject(dog,true);
      assert.ok(box.min.x>b.x-b.w/2&&box.max.x<b.x+b.w/2);
      assert.ok(box.min.z>b.z-b.d/2&&box.max.z<b.z+b.d/2);
    }
  }finally{env.dispose();}
});


// The crowd envelope is deliberately too wide for the gate's own columns.
// Instead test each dog's actual part in its neutral pose, padded by an upper
// bound on its complete angular excursion. A vertex at radius r moves at
// most r*|angle|, and the sum of the two head angles bounds their composition.
// The four paws may touch the upper landing; no other part may go below it.
function gateObstacleTriangles(statics, floorY) {
  const triangles = [];
  statics.traverse(mesh => {
    if (!mesh.isMesh) return;
    const positions = mesh.geometry.getAttribute('position'), index = mesh.geometry.index;
    for (let i = 0; i < (index ? index.count : positions.count); i += 3) {
      const vertices = [0,1,2].map(j => mesh.localToWorld(new THREE.Vector3()
        .fromBufferAttribute(positions, index ? index.getX(i+j) : i+j)));
      // The support steps are tested independently by the paw raycasts.
      // Keep all architectural triangles extending above the upper landing.
      if (Math.max(...vertices.map(v => v.y)) > floorY + 1e-5)
        triangles.push(new THREE.Triangle(...vertices));
    }
  });
  return triangles;
}

function dogPartSweeps(dog, scale) {
  const torso = dog.children[0];
  assert.equal(torso.geometry.type, 'IcosahedronGeometry');
  assert.equal(torso.geometry.parameters.radius, 1);
  assert.equal(torso.scale.y, .85);
  assert.equal(dog.children.filter(child => child.isGroup).length, 4);
  return dog.children.map(child => {
    const bound = new THREE.Box3().setFromObject(child, true);
    let pad = child === torso ? .026 * scale : 0;
    if (child.isGroup) {
      const pivot = child.getWorldPosition(new THREE.Vector3());
      let radius = 0;
      child.traverse(mesh => {
        if (!mesh.isMesh) return;
        const vertices = mesh.geometry.getAttribute('position');
        for (let i = 0; i < vertices.count; i++)
          radius = Math.max(radius, pivot.distanceTo(mesh.localToWorld(
            new THREE.Vector3().fromBufferAttribute(vertices, i))));
      });
      assert.ok(radius > 0);
      pad = radius * (child.name.startsWith('cerberus-head-') ? .11 + .045 : .075);
    }
    return { child, bound: bound.expandByScalar(pad + 1e-7) };
  });
}

for (const webgl of [true,false]) test('Cerberus full angular motion clears the actual gate architecture ('+(webgl?'WebGL':'SVG')+')', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  // Fail closed if the authored motion law changes (including amplitudes).
  gateCrowdEnvelope(source);
  const env = gateFixture(webgl);
  try {
    const {gate,world,animations} = env;
    const dog = gate.moving.getObjectByName('three-headed-cerberus');
    assert.ok(dog);
    world.updateMatrixWorld(true);
    const floorY = gate.y + 3*.22*gate.scale;
    const triangles = gateObstacleTriangles(gate.statics, floorY);
    assert.ok(triangles.length > 1000, 'nonempty real gate triangle set');
    const sweeps = dogPartSweeps(dog, gate.scale);
    assert.equal(sweeps.length, 14, 'all original dog parts');
    for (const {child,bound} of sweeps) {
      const paw = /^cerberus-paw-[1-4]$/.test(child.name);
      assert.ok(bound.min.y >= floorY - (paw ? .005*gate.scale + 1e-6 : 0), 'only paws may touch the landing');
      assert.ok(!triangles.some(triangle => bound.intersectsTriangle(triangle)),
        'animated part may not intersect an above-landing architectural triangle: '+(child.name || child.id));
    }
    // Negative control: translate the same reserved geometry to the real
    // front column's axis, not an artificial obstacle or a disabled check.
    const intoColumn = new THREE.Vector3((3.5-dog.position.x)*gate.scale,0,0);
    assert.ok(sweeps.some(({bound}) => triangles.some(triangle =>
      bound.clone().translate(intoColumn).intersectsTriangle(triangle))), 'front column must be detected');
    // Spot-check actual transforms in addition to the continuous bound.
    for (const time of [0,.25,1.7,25,100,86400,1796342400,1796428800]) {
      animations.forEach(update => update(time)); world.updateMatrixWorld(true);
      for (const {child,bound} of sweeps)
        assert.ok(bound.containsBox(new THREE.Box3().setFromObject(child,true)), 'actual pose escaped its sweep');
    }
  } finally { env.dispose(); }
});


// Moving torches are not part of gate.statics. Screen their entire
// authored height/lean range against the dog's independently proven sweeps.
for (const webgl of [true,false]) test('Cerberus clears both animated gate flames throughout their full motion ('+(webgl?'WebGL':'SVG')+')', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  gateCrowdEnvelope(source);
  const torch = source.slice(source.indexOf('  function torch('), source.indexOf('  function poplar('));
  assert.match(torch,/const scale = 0\.86 \+ Math\.sin\(time \* 5\.2 \+ phase\) \* 0\.15;/);
  assert.match(torch,/const lean = Math\.sin\(time \* 2\.8 \+ phase\) \* 0\.09;/);
  assert.match(torch,/flame\.scale\.y = scale; flame\.rotation\.z = lean;\s*const halfHeight = 0\.36 \* scale;\s*flame\.position\.x = x - halfHeight \* Math\.sin\(lean\);\s*flame\.position\.y = y \+ 1\.21 \+ halfHeight \* Math\.cos\(lean\);/);
  const env = gateFixture(webgl);
  try {
    const {gate,world,animations} = env;
    const dog = gate.moving.getObjectByName('three-headed-cerberus');
    assert.ok(dog);
    const flames = gate.moving.children.filter(o => o.isMesh && o.material.emissiveIntensity === .55);
    assert.equal(flames.length, 2);
    world.updateMatrixWorld(true);
    const sweeps = dogPartSweeps(dog, gate.scale);
    const floor = 3*.22;
    const bounds = flames.map(flame => {
      const {radiusTop,radiusBottom,height} = flame.geometry.parameters;
      assert.equal(height,.72);
      assert.equal(radiusTop,.01);
      assert.equal(radiusBottom,.2);
      assert.equal(Math.abs(flame.position.x),4.2);
      assert.equal(flame.position.z,2.1);
      assert.ok(Math.abs(flame.position.y - (floor+1.57)) < 1e-9);
      // Every point is at most radius from the centerline; its base is
      // anchored at the bowl. Include the unanimated initial pose too.
      const radius = Math.max(radiusTop,radiusBottom);
      const reach = height*1.01*Math.sin(.09)+radius;
      const bottom = floor+1.21-radius*Math.sin(.09);
      const top = floor+1.21+height*1.01+radius*Math.sin(.09);
      const a = gate.group.localToWorld(new THREE.Vector3(flame.position.x-reach,bottom,flame.position.z-radius));
      const b = gate.group.localToWorld(new THREE.Vector3(flame.position.x+reach,top,flame.position.z+radius));
      const bound = new THREE.Box3().setFromPoints([a,b]).expandByScalar(1e-6);
      assert.ok(!sweeps.some(sweep => sweep.bound.intersectsBox(bound)), 'continuous flame/dog envelopes overlap');
      // Negative control: move the same flame envelope to a dog part.
      const offset = sweeps[0].bound.getCenter(new THREE.Vector3()).sub(bound.getCenter(new THREE.Vector3()));
      assert.ok(sweeps.some(sweep => sweep.bound.intersectsBox(bound.clone().translate(offset))));
      return bound;
    });
    for (const time of [0,.25,1.7,25,100,86400,1796342400,1796428800]) {
      animations.forEach(update => update(time)); world.updateMatrixWorld(true);
      flames.forEach((flame,i) => {
        const pose = new THREE.Box3().setFromObject(flame,true);
        assert.ok(bounds[i].containsBox(pose), 'actual flame escaped its full-motion envelope');
        assert.ok(!sweeps.some(sweep => sweep.bound.intersectsBox(pose)));
      });
    }
  } finally { env.dispose(); }
});


// Prove that the animated model's anatomical joints remain connected, not
// merely that the whole model clears the architecture. A vertex lying inside
// a convex receiving part with spare depth greater than both motion bounds
// stays inside it for the entire authored angular/scale excursion.
function jointReserve(part, target, angle, targetMotion = 0) {
  const positions = target.geometry.getAttribute('position'), index = target.geometry.index;
  const planes = [];
  for (let i = 0; i < (index ? index.count : positions.count); i += 3) {
    const points = [0,1,2].map(j => target.localToWorld(new THREE.Vector3()
      .fromBufferAttribute(positions, index ? index.getX(i+j) : i+j)));
    planes.push(new THREE.Plane().setFromCoplanarPoints(...points));
  }
  // This proof is valid for the closed convex body and leg meshes only.
  const center = target.getWorldPosition(new THREE.Vector3());
  assert.ok(planes.length >= 12 && planes.every(p => p.distanceToPoint(center) < 0),
    'receiving joint must have outward-facing planes around its center');
  for (let i = 0; i < positions.count; i++) {
    const v = target.localToWorld(new THREE.Vector3().fromBufferAttribute(positions,i));
    assert.ok(planes.every(p => p.distanceToPoint(v) < 1e-5), 'receiving mesh must be convex');
  }
  const pivot = part.getWorldPosition(new THREE.Vector3());
  let best = -Infinity;
  part.traverse(mesh => {
    if (!mesh.isMesh) return;
    const vertices = mesh.geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const v = mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(vertices,i));
      const depth = -Math.max(...planes.map(p => p.distanceToPoint(v)));
      best = Math.max(best, depth - v.distanceTo(pivot)*angle - targetMotion);
    }
  });
  return best;
}

for (const webgl of [true,false]) test('Cerberus anatomical joints remain connected throughout breathing and angular motion ('+(webgl?'WebGL':'SVG')+')', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  gateCrowdEnvelope(source); // fail closed on changes to authored amplitudes
  const env = gateFixture(webgl);
  try {
    const {gate,world,animations} = env;
    const dog = gate.moving.getObjectByName('three-headed-cerberus');
    assert.ok(dog);
    const [torso,haunch,...limbs] = dog.children;
    assert.equal(dog.children.length,14);
    assert.equal(torso.geometry.parameters.radius,1);
    assert.equal(torso.scale.y,.85);
    assert.equal(haunch.geometry.type,'IcosahedronGeometry');
    const joints = [{part:haunch,targets:[torso],angle:0,label:'haunch'}];
    for (let i = 0; i < 4; i++) {
      const leg=limbs[2*i], paw=limbs[2*i+1];
      assert.equal(leg.geometry.type,'BoxGeometry');
      assert.equal(paw.name,'cerberus-paw-'+(i+1));
      joints.push({part:leg,targets:[torso,haunch],angle:0,label:'leg '+(i+1)});
      joints.push({part:paw,targets:[leg],angle:0,label:'paw '+(i+1)});
    }
    for (let i = 0; i < 3; i++) {
      const head=limbs[8+i];
      assert.equal(head.name,'cerberus-head-'+i);
      joints.push({part:head,targets:[torso,haunch],angle:.11+.045,label:head.name});
    }
    const tail=limbs[11];
    assert.ok(tail.isGroup);
    joints.push({part:tail,targets:[torso,haunch],angle:.075,label:'tail'});
    assert.equal(joints.length,13);
    world.updateMatrixWorld(true);
    // The torso's maximum vertex displacement is .026*scale. Its convex
    // support planes cannot retreat farther than this Hausdorff bound.
    // Head and tail point displacement is bounded by radius times angle.
    const reserve = (joint,continuous) => Math.max(...joint.targets.map(target =>
      jointReserve(joint.part,target,continuous?joint.angle:0,
        continuous&&target===torso?.026*gate.scale:0)));
    for (const joint of joints) {
      const margin=reserve(joint,true);
      assert.ok(margin>.01, joint.label+' continuous attachment reserve '+margin);
      const original=joint.part.position.clone();
      joint.part.position.x+=20; world.updateMatrixWorld(true);
      assert.ok(reserve(joint,true)<0, joint.label+' detached negative control');
      joint.part.position.copy(original); world.updateMatrixWorld(true);
    }
    for (const time of [0,.25,1.7,25,100,86400,1796342400,1796428800]) {
      animations.forEach(update=>update(time)); world.updateMatrixWorld(true);
      for (const joint of joints)
        assert.ok(reserve(joint,false)>.01, joint.label+' actual pose attachment at '+time);
    }
  } finally { env.dispose(); }
});
