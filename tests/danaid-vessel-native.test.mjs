import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoryExpansionEnvironments } from '../src/story-expansion-environments.js';
import { PHASE_FIVE_REGIONS } from '../src/phase-five-layout.js';

for(const webgl of [true,false])test('Danaid vessel seals wall joints but keeps mouth and drain openings '+(webgl?'WebGL':'SVG'),()=>{
  const parent=new THREE.Group();
  const env=createStoryExpansionEnvironments({parent,webgl});
  try{
    parent.updateMatrixWorld(true);
    const p=PHASE_FIVE_REGIONS['danaid-court'];
    const center=new THREE.Vector3(p.x,p.y+.05,p.z-3);
    for(let i=0;i<12;i++){
      const seam=(i+.5)*Math.PI/6;
      for(const delta of [-.001,.001]){
        const angle=seam+delta;
        const dir=new THREE.Vector3(Math.sin(angle),0,Math.cos(angle));
        const origin=center.clone().addScaledVector(dir,5);origin.y+=1.8;
        const hit=new THREE.Raycaster(origin,dir.clone().negate(),0,1.2).intersectObject(env.staticRoot,true)[0];
        const expected=5-4.24/Math.cos(Math.PI/12-Math.abs(delta));
        assert.ok(hit&&Math.abs(hit.distance-expected)<.001,`wall seam ${i} / ${delta} leaks or shifts`);
      }
      const dir=new THREE.Vector3(Math.sin(seam),0,Math.cos(seam));
      const origin=center.clone().addScaledVector(dir,4.8);origin.y+=.45;
      const hits=new THREE.Raycaster(origin,dir.clone().negate(),0,1).intersectObject(env.staticRoot,true);
      assert.equal(hits.length,0,`drain opening ${i} was closed`);
    }
    const mouth=center.clone();mouth.y+=4.4;
    const water=new THREE.Raycaster(mouth,new THREE.Vector3(0,-1,0)).intersectObject(env.staticRoot,true)[0];
    assert.ok(water&&Math.abs(water.point.y-(center.y+.36))<.001,'the open mouth must reveal the original water surface');
  }finally{env.dispose();}
});

for(const webgl of [true,false])test('Danaid drain flows clear masonry and end at water '+(webgl?'WebGL':'SVG'),()=>{
  const parent=new THREE.Group();
  const env=createStoryExpansionEnvironments({parent,webgl});
  try{
    const p=PHASE_FIVE_REGIONS['danaid-court'];
    const center=new THREE.Vector3(p.x,p.y+.05,p.z-3);
    for(const time of [0,3,17]){
      env.update(time);
      parent.updateMatrixWorld(true);
      for(let i=0;i<6;i++){
        const flow=env.root.getObjectByName('Danaid-drain-flow-'+i);
        assert.ok(flow?.isMesh);
        const from=flow.localToWorld(new THREE.Vector3(0,-.5,0));
        const to=flow.localToWorld(new THREE.Vector3(0,.5,0));
        assert.ok(Math.abs(from.y-center.y-.52)<.001);
        assert.ok(Math.abs(to.y-center.y-.36)<.001);
        const vector=to.clone().sub(from);
        const length=vector.length();
        const obstruction=new THREE.Raycaster(from,vector.normalize(),.005,length-.005).intersectObject(env.staticRoot,true);
        assert.equal(obstruction.length,0,'outlet axis intersects static masonry or water early');
        const hit=new THREE.Raycaster(to.clone().add(new THREE.Vector3(0,.03,0)),new THREE.Vector3(0,-1,0),0,.06).intersectObject(env.staticRoot,true)[0];
        assert.ok(hit&&Math.abs(hit.point.y-to.y)<.001,'outlet must reach actual water surface');
      }
    }
  }finally{env.dispose();}
});

for(const webgl of [true,false])test('Danaid supporting palms contact the tilted vessel throughout idle '+(webgl?'WebGL':'SVG'),()=>{
  const parent=new THREE.Group();
  const env=createStoryExpansionEnvironments({parent,webgl});
  try{
    const verify=()=>{
      parent.updateMatrixWorld(true);
      for(let i=0;i<5;i++){
        const actor=env.root.getObjectByName('Danaid-water-bearer-'+i);
        const arm=actor.getObjectByName(actor.name+'-arm-1');
        const hand=arm.children.find(o=>o.isMesh&&o.material.color.getHexString()==='c8bda5');
        const vessel=actor.getObjectByName('vessel');
        const base=vessel.children.find(o=>o.isMesh&&Math.abs(o.scale.x-.22)<1e-8&&Math.abs(o.scale.y-.1)<1e-8);
        const label=actor.name;
        assert.ok(hand&&base,label+' supporting palm and original base');
        assert.ok(vessel.position.distanceTo(new THREE.Vector3(.32,1.7,.28))<1e-8,label+' unchanged pouring position');
        assert.ok(Math.abs(vessel.scale.x-.72)<1e-8&&Math.abs(vessel.rotation.x+.8)<1e-8&&Math.abs(vessel.rotation.z+.46)<1e-8,label+' unchanged pouring scale and tilt');
        assert.ok(Math.abs(arm.scale.x-1)<1e-8&&Math.abs(arm.scale.y-1)<1e-8&&Math.abs(arm.scale.z-1)<1e-8,label+' no arm stretch');
        const center=vessel.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
        assert.ok(center.y<0,label+' palm below base');
        const hitY=(mesh,y,sign)=>{
          const origin=vessel.localToWorld(new THREE.Vector3(center.x,y,center.z));
          const direction=new THREE.Vector3(0,sign,0).transformDirection(vessel.matrixWorld);
          const hit=new THREE.Raycaster(origin,direction,0,10).intersectObject(mesh,false)[0];
          assert.ok(hit,label+' actual surface hit');
          return vessel.worldToLocal(hit.point.clone()).y;
        };
        const baseBottom=hitY(base,-1,1),palmTop=hitY(hand,1,-1);
        assert.ok(Math.abs(baseBottom)<1e-5,label+' original base plane');
        assert.ok(palmTop-baseBottom>.005,label+' palm must physically overlap the base');
      }
    };
    for(const time of [0,3,17,42,81]){env.update(time);verify();}
    env.update(120,0,false);verify();
  }finally{env.dispose();}
});
