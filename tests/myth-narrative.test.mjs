import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MYTH_NARRATIVES, mythNarrative, mythBeatTime, sampleMythNarrative } from '../src/myth-narrative.js';
import { MYTH_EPISODES, MYTH_LAYOUTS } from '../src/myth-episodes.js';
import { createMythScenes } from '../src/myth-scenes.js';

const vector = () => new THREE.Vector3();
const position = object => object.getWorldPosition(vector());
const close = (actual, expected, tolerance = 1e-7) => assert.ok(Math.abs(actual-expected) <= tolerance, `${actual} differs from ${expected}`);
function withMyths(fn, webgl = false) {
  const myths = createMythScenes({parent:new THREE.Group(),webgl});
  try { fn(myths); } finally { myths.dispose(); }
}
function at(myths,id,beatId,progress) {
  const beat = mythNarrative(id).beats.find(item=>item.id===beatId);
  myths.update(0); myths.replay(id); myths.update(beat.start+beat.duration*progress);
  myths.root.updateMatrixWorld(true);
}
function vertices(object) {
  const result=[];
  object.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const points=mesh.geometry.getAttribute('position');
    for(let i=0;i<points.count;i++)result.push(vector().fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld));
  });
  return result;
}
function triangles(object,world=true) {
  const result=[];
  object.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const points=mesh.geometry.getAttribute('position'),indices=mesh.geometry.index;
    for(let i=0;i<(indices?.count||points.count);i+=3) {
      const points3=[0,1,2].map(j=>{
        const point=vector().fromBufferAttribute(points,indices?indices.getX(i+j):i+j);
        return world?point.applyMatrix4(mesh.matrixWorld):point;
      });
      result.push(new THREE.Triangle(...points3));
    }
  });
  return result;
}
function snapshot(root) {
  const values=[];root.traverse(object=>values.push([object.name,object.visible,...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray(),object.material?.opacity??1]));return values;
}
function skinMaterial(actor) { return actor.getObjectByName(actor.name+'-head').children.find(object=>object.isMesh).material; }

test('60 bilingual moments have exact boundary, held-cue and replay semantics across 42 independent cameras',()=>{
  assert.equal(Object.values(MYTH_NARRATIVES).flatMap(story=>story.beats).length,60);
  assert.equal(MYTH_EPISODES.flatMap(episode=>episode.shots).length,42);
  for(const episode of MYTH_EPISODES) {
    const story=mythNarrative(episode.id);assert.equal(episode.narrative,story);assert.ok(Object.isFrozen(story.beats));
    for(const beat of story.beats) {
      for(const label of[beat.title,beat.text])assert.ok(label.fa&&label.en);
      assert.ok(beat.duration>=1.5,'a moment needs time to be read');
      const cue=sampleMythNarrative(story.id,mythBeatTime(story.id,beat.id));
      assert.equal(cue.beatId,beat.id);assert.ok(cue.beatProgress>0&&cue.beatProgress<1);
      assert.equal(sampleMythNarrative(story.id,beat.start).beatId,beat.id);
      assert.equal(sampleMythNarrative(story.id,beat.end-1e-6).beatId,beat.id);
    }
    const loop=sampleMythNarrative(story.id,story.duration);
    assert.equal(loop.time,0);assert.equal(loop.cycle,1);assert.equal(loop.beatIndex,0);
    for(const bad of[-5,NaN,Infinity])assert.equal(sampleMythNarrative(story.id,bad).time,0);
    for(const bad of[-1,999,1.2,'missing',undefined])assert.equal(mythBeatTime(story.id,bad),null);
  }
  for(const id of['missing','toString','__proto__'])assert.equal(mythNarrative(id),null);
  const order=mythNarrative('persephone').beats.map(beat=>beat.id);
  assert.ok(order.indexOf('barren')<order.indexOf('seed'),'the Hymn’s withheld growth precedes the seed');
});

test('moment seeks and replay are isolated from other myths and do not consume shared elapsed time',()=>withMyths(myths=>{
  myths.update(107.25);
  const other=myths.motionRoots.filter(root=>!root.name.startsWith('myth-orpheus-')).map(snapshot);
  assert.equal(myths.seekBeat('orpheus','loss'),true);
  close(myths.getNarrativeState('orpheus').time,mythBeatTime('orpheus','loss'));
  assert.deepEqual(myths.motionRoots.filter(root=>!root.name.startsWith('myth-orpheus-')).map(snapshot),other);
  const paused=snapshot(myths.root);myths.update(107.25);assert.deepEqual(snapshot(myths.root),paused);
  for(const invalid of[-1,999,'missing'])assert.equal(myths.seekBeat('orpheus',invalid),false);
  assert.deepEqual(snapshot(myths.root),paused);
  assert.equal(myths.replay('orpheus'),true);assert.equal(myths.getNarrativeState('orpheus').time,0);
  assert.deepEqual(myths.motionRoots.filter(root=>!root.name.startsWith('myth-orpheus-')).map(snapshot),other);
  myths.update(107.75);close(myths.getNarrativeState('orpheus').time,.5);
  assert.equal(myths.seekBeat('toString',0),false);assert.equal(myths.replay('missing'),false);
}));

test('sovereign gestures keep their props attached and their seated support fixed',()=>withMyths(myths=>{
  const hades=myths.root.getObjectByName('Hades-Plouton'),queen=myths.root.getObjectByName('Persephone-enthroned');
  const support=[hades,queen].flatMap(actor=>[actor,actor.getObjectByName(actor.name+'-left-foot'),actor.getObjectByName(actor.name+'-right-foot')]);
  at(myths,'plouton','court',.5);const initial=support.map(position),horn=position(myths.root.getObjectByName('Hades-cornucopia'));
  const queenHand=position(queen.getObjectByName('Persephone-enthroned-right-hand'));
  at(myths,'plouton','wealth',.8);assert.ok(position(myths.root.getObjectByName('Hades-cornucopia')).distanceTo(horn)>.35);
  at(myths,'plouton','queen',.8);assert.ok(position(queen.getObjectByName('Persephone-enthroned-right-hand')).y>queenHand.y+.4);
  support.forEach((object,i)=>close(position(object).distanceTo(initial[i]),0));
  assert.equal(myths.root.getObjectByName('Hades-cornucopia').parent.name,'Hades-Plouton-left-hand');
}));

test('Orpheus anticipates with his head, completes the glance before loss, and holds the empty reach',()=>withMyths(myths=>{
  const singer=myths.root.getObjectByName('Orpheus'),beloved=myths.root.getObjectByName('Eurydice');
  const head=singer.getObjectByName('Orpheus-head'),waist=singer.getObjectByName('Orpheus-waist');
  const untouched=myths.root.getObjectByName('Tantalus'),otherOpacity=skinMaterial(untouched).opacity;
  assert.notEqual(skinMaterial(singer),skinMaterial(untouched));assert.notEqual(skinMaterial(beloved),skinMaterial(singer));
  at(myths,'orpheus','look',.12);assert.ok(Math.abs(head.rotation.y)>.15);close(waist.rotation.y,0);
  at(myths,'orpheus','look',.92);assert.equal(beloved.visible,true);close(skinMaterial(beloved).opacity,.78);
  const facing=new THREE.Vector3(0,0,1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
  assert.ok(facing.dot(position(beloved.getObjectByName('Eurydice-head')).sub(position(head)).normalize())>.97,'his eyeline reaches the actual follower');
  at(myths,'orpheus','loss',.25);assert.ok(skinMaterial(beloved).opacity>0&&skinMaterial(beloved).opacity<.78);close(skinMaterial(singer).opacity,1);
  at(myths,'orpheus','silence',.1);assert.equal(beloved.visible,false);const held=position(singer.getObjectByName('Orpheus-right-hand'));
  at(myths,'orpheus','silence',.9);close(position(singer.getObjectByName('Orpheus-right-hand')).distanceTo(held),0);
  close(skinMaterial(untouched).opacity,otherOpacity);
  at(myths,'orpheus','reset',.49);const before=position(singer);assert.equal(singer.visible,false);assert.equal(beloved.visible,false);
  at(myths,'orpheus','reset',.51);assert.ok(position(singer).distanceTo(before)>15);assert.equal(singer.visible,false);assert.equal(beloved.visible,false);
}));

test('Sisyphus has physical stone, palm and sole contacts throughout the climb and clears the returning stone',()=>withMyths(myths=>{
  const actor=myths.root.getObjectByName('Sisyphus'),rock=myths.root.getObjectByName('sisyphus-boulder');
  myths.root.updateMatrixWorld(true);
  const slope=triangles(myths.staticRoot.getObjectByName('stage-sisyphus')).find(face=>face.getArea()>80&&face.getNormal(vector()).y>.8&&face.getNormal(vector()).x<-.3);
  assert.ok(slope,'sample the actual authored incline, not a duplicate height formula');
  const ramp=new THREE.Plane().setFromCoplanarPoints(slope.a,slope.b,slope.c);
  const planes=triangles(rock,false).map(face=>{const p=new THREE.Plane().setFromCoplanarPoints(face.a,face.b,face.c);if(p.distanceToPoint(vector())>0)p.negate();return p;});
  const handRadius=actor.scale.x*.16,nearest=vector();let minimumHandGap=Infinity,maximumHandGap=0;
  myths.update(0);myths.replay('sisyphus');
  for(let time=0;time<28;time+=.2) {
    myths.update(time);myths.root.updateMatrixWorld(true);
    close(Math.min(...vertices(rock).map(point=>ramp.distanceToPoint(point))),0,1e-6);
    const soles=['left','right'].map(side=>Math.min(...vertices(actor.getObjectByName(`Sisyphus-${side}-foot`)).map(point=>ramp.distanceToPoint(point))));
    assert.ok(soles.every(distance=>distance>=-1e-6),'neither sole enters the incline');
    close(Math.min(...soles),0,1e-6);
    const inverse=rock.matrixWorld.clone().invert();
    assert.ok(vertices(actor).every(point=>!planes.every(plane=>plane.distanceToPoint(point.clone().applyMatrix4(inverse))<-.003)),`body enters stone at ${time}`);
    const beat=myths.getNarrativeState('sisyphus').beatId;
    if(beat==='push'||beat==='crest') {
      const faces=triangles(rock);
      for(const side of['left','right']) {
        const palm=position(actor.getObjectByName(`Sisyphus-${side}-hand`));
        const gap=Math.min(...faces.map(face=>face.closestPointToPoint(palm,nearest).distanceTo(palm)));
        minimumHandGap=Math.min(minimumHandGap,gap);maximumHandGap=Math.max(maximumHandGap,gap);
      }
    }
    if(beat==='fall')assert.ok(Math.abs(actor.position.z-rock.position.z)>2.5,'the body steps aside before the independent return');
  }
  close(minimumHandGap,handRadius,1e-5);close(maximumHandGap,handRadius,1e-5);
  assert.ok(mythNarrative('sisyphus').beats.find(beat=>beat.id==='push').duration>mythNarrative('sisyphus').beats.find(beat=>beat.id==='fall').duration*3);
}));

test('Persephone reaches the seed, holds the barren garden, and walks around the actual altar before growth',()=>withMyths(myths=>{
  const queen=myths.root.getObjectByName('Persephone-returning'),head=queen.getObjectByName('Persephone-returning-head'),seed=myths.root.getObjectByName('Persephone-seed');
  const garden=myths.root.getObjectByName('myth-persephone-garden-cycle');
  at(myths,'persephone','barren',.98);const barrenHeight=new THREE.Box3().setFromObject(garden).max.y;
  const leaves=garden.children.filter(group=>group.children.length>1);assert.equal(leaves.length,8);assert.ok(leaves.every(group=>group.scale.x<.11));
  at(myths,'persephone','seed',.5);assert.equal(seed.visible,true);
  close(position(queen.getObjectByName('Persephone-returning-right-hand')).distanceTo(head.localToWorld(new THREE.Vector3(0,.025,.43))),0,1e-6);
  at(myths,'persephone','seed',.7);assert.equal(seed.visible,false);
  at(myths,'persephone','waiting',.8);assert.ok(leaves.every(group=>group.scale.x<.11));
  const origin=new THREE.Vector3(...MYTH_LAYOUTS.persephone.position);
  // Test the two physical support solids, not one broad box that fills the
  // empty air around the small fruit with imaginary stone.
  const altar=[[[ -1.4,.325,.1],[1.4,1.375,2.9]],[[-1.55,1.38,-.05],[1.55,1.56,3.05]]]
    .map(([low,high])=>new THREE.Box3(new THREE.Vector3(...low).add(origin),new THREE.Vector3(...high).add(origin)));
  for(let p=0;p<1;p+=.025) {
    at(myths,'persephone','return',p);
    assert.ok(triangles(queen).every(face=>altar.every(solid=>!solid.intersectsTriangle(face))),`queen intersects altar at ${p}`);
  }
  at(myths,'persephone','growth',.98);assert.ok(leaves.every(group=>group.scale.x>.99));
  assert.ok(new THREE.Box3().setFromObject(garden).max.y>barrenHeight+.5);assert.ok(queen.position.z<-3.8);
}));

test('Tantalus acts before withdrawal, the pool exposes dry ground, and the fruit leaves his reach at a fixed hinge',()=>withMyths(myths=>{
  const actor=myths.root.getObjectByName('Tantalus'),waist=actor.getObjectByName('Tantalus-waist'),water=myths.root.getObjectByName('Tantalus-water');
  const branch=myths.root.getObjectByName('Tantalus-fruit-branch'),fruit=myths.root.getObjectByName('Tantalus-near-fruit');
  at(myths,'tantalus','abundance',.5);const full=water.position.y,hinge=position(branch);
  at(myths,'tantalus','drink',.2);assert.ok(waist.rotation.x>.15);close(water.position.y,full);
  at(myths,'tantalus','water-loss',.5);
  const waterTop=Math.max(...vertices(water).map(point=>point.y));
  const groundY=MYTH_LAYOUTS.tantalus.position[1]+.37;
  assert.ok(waterTop<groundY,'water physically drops below the basin floor');
  at(myths,'tantalus','fruit',.65);const near=position(fruit).distanceTo(position(actor.getObjectByName('Tantalus-right-hand'))),nearHeight=position(fruit).y;
  assert.ok(near<.85,'the raised hand reaches toward a genuinely nearby fruit');
  at(myths,'tantalus','branch-loss',.8);assert.ok(position(fruit).y>nearHeight+2);
  assert.ok(position(fruit).distanceTo(position(actor.getObjectByName('Tantalus-right-hand')))>near+2);
  close(position(branch).distanceTo(hinge),0);
}));

test('Ixion’s actual rope endpoints remain on wrists and feet while the wheel rotates about a fixed center',()=>withMyths(myths=>{
  const wheel=myths.root.getObjectByName('ixion-wheel');myths.root.updateMatrixWorld(true);const center=position(wheel);
  for(const p of[0,.17,.5,.91]) {
    myths.update(32*p);myths.root.updateMatrixWorld(true);close(position(wheel).distanceTo(center),0);
    for(const side of['left','right'])for(const part of['wrist','foot']) {
      const rope=myths.root.getObjectByName(`Ixion-binding-${side}-${part}`),joint=myths.root.getObjectByName(`Ixion-${side}-${part==='wrist'?'hand':'foot'}`);
      const endpoint=new THREE.Vector3(0,-.5,0).applyMatrix4(rope.matrixWorld);
      close(endpoint.distanceTo(position(joint)),0,1e-6);
    }
  }
}));

test('native and SVG actors agree at every authored cue and cloned fading materials are released once',()=>{
  const native=createMythScenes({parent:new THREE.Group(),webgl:true}),svg=createMythScenes({parent:new THREE.Group(),webgl:false});
  try {
    for(const story of Object.values(MYTH_NARRATIVES))for(const beat of story.beats) {
      native.seekBeat(story.id,beat.id);svg.seekBeat(story.id,beat.id);
      // SVG splits only the hollow wheel rims into visibility arcs. Their
      // exact native surface and motion parity has its own regression; every
      // figure, joint, binding and other descendant remains compared here.
      const actorSnapshot=root=>snapshot(root).filter(row=>!row[0].startsWith('Ixion-rim-'));
      assert.deepEqual(native.motionRoots.map(actorSnapshot),svg.motionRoots.map(actorSnapshot));
    }
    const owned=new Set();svg.root.traverse(object=>{if(object.material)owned.add(object.material);});
    const counts=new Map([...owned].map(material=>[material,0]));
    owned.forEach(material=>material.addEventListener('dispose',()=>counts.set(material,counts.get(material)+1)));
    svg.dispose();svg.dispose();assert.ok([...counts.values()].every(count=>count===1));
    assert.equal(svg.getNarrativeState('orpheus'),null);assert.equal(svg.replay('orpheus'),false);
  }finally{native.dispose();svg.dispose();}
});
