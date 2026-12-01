import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HERO_MYTH_LAYOUTS } from './hero-myth-episodes.js';

export const HERO_MYTH_CUES = Object.freeze({
  'odysseus-nekyia':[2,11,21],
  'hermes-procession':[2,11,19],
  'heracles-cerberus':[2,8.5,24],
  'chair-forgetfulness':[2,10.5,20],
});

// Every pose is a function of the caller's elapsed time. A paused world holds
// these poses, and seeking one story never restarts another story's clock.
export function createHeroMythScenes({parent,webgl=true}={}) {
  if(!parent?.isObject3D)throw new TypeError('Hero myths need a Three.js parent.');
  const root=new THREE.Group();root.name='hero-myth-tableaux';parent.add(root);
  const staticRoot=new THREE.Group();staticRoot.name='hero-myth-static';root.add(staticRoot);
  const geometries=new Set(),materials=new Set(),motionRoots=[],occluders=[],supportRecords=[];
  const updates=new Map(),offsets=new Map();let disposed=false,lastElapsed=0;
  const own=g=>(geometries.add(g),g);
  const material=(color,extra={})=>{
    const props={color,flatShading:true,...extra};
    const m=webgl?new THREE.MeshStandardMaterial({roughness:.88,...props}):new THREE.MeshLambertMaterial(props);
    materials.add(m);return m;
  };
  const M={rock:material('#292c29'),stone:material('#797566'),bone:material('#d5cbb6'),face:material('#c7bda7'),
    cloak:material('#555e4c'),red:material('#a44c39'),gold:material('#b19458'),bronze:material('#8f7955'),
    dark:material('#30332f'),leaf:material('#6d7555'),shade:material('#a7afa1',{transparent:true,opacity:.76})};
  const G={box:own(new THREE.BoxGeometry()),cylinder:own(new THREE.CylinderGeometry(1,1,1,7)),
    robe:own(new THREE.CylinderGeometry(.34,.49,1,7)),ico:own(new THREE.IcosahedronGeometry(1,0)),
    leaf:own(new THREE.OctahedronGeometry(1,0)),cone:own(new THREE.ConeGeometry(1,1,6))};
  const group=(p,name,position=[0,0,0])=>{const g=new THREE.Group();g.name=name;g.position.set(...position);p.add(g);return g;};
  const mesh=(p,g,m,position=[0,0,0],scale=[1,1,1],order=.4)=>{
    const o=new THREE.Mesh(g,m);o.position.set(...position);o.scale.set(...scale);o.castShadow=o.receiveShadow=webgl;
    o.renderOrder=order;o.userData.preserveRenderOrder=true;p.add(o);return o;
  };
  const box=(p,w,h,d,m,x=0,y=0,z=0,order=.4)=>mesh(p,G.box,m,[x,y,z],[w,h,d],order);
  const cylinder=(p,r,h,m,x=0,y=0,z=0,order=.4)=>mesh(p,G.cylinder,m,[x,y,z],[r,h,r],order);
  const orb=(p,m,x,y,z,size)=>mesh(p,G.ico,m,[x,y,z],size);
  function beam(p,a,b,r,m){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);
    const o=cylinder(p,r,delta.length(),m);o.position.copy(A).add(B).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;
  }
  function tube(p,name,points,r,m){
    const g=own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v))),points.length*3,r,4,false));
    const o=mesh(p,g,m);o.name=name;return o;
  }
  function stage(id){
    const layout=HERO_MYTH_LAYOUTS[id],g=group(staticRoot,'hero-stage-'+id,layout.position);
    const [w,d]=layout.footprint;
    // Bottom meets the host's actual ground top; no vertical gap is concealed.
    // The .30 base also encloses the existing .24-high approach paving. The
    // positive SVG layers prevent that hidden road from painting over the deck.
    box(g,w,.30,d,M.stone,0,.15,0,.1);
    box(g,w-.12,.025,d-.12,M.dark,0,.3125,0,.2);
    supportRecords.push({id,top:layout.position[1]+.325,bottom:layout.position[1],footprint:[w,d]});
    for(const side of[-1,1])box(g,w-.7,.035,.09,M.bone,0,.3425,side*(d/2-.35),.3);
    const motion=group(root,'myth-'+id+'-actors',layout.position);motion.userData.dynamic=true;motion.userData.episodeId=id;motionRoots.push(motion);
    return {static:g,motion,floor:.325};
  }

  function person(p,name,height=2.35,robe=M.cloak,{shade=false,beard=false}={}){
    const a=group(p,name),s=height/1.7;a.scale.setScalar(s);
    const skin=shade?M.shade:M.face,cloth=shade?M.shade:robe;
    const hips=group(a,name+'-hips',[0,.85,0]);
    const torso=group(hips,name+'-torso');
    mesh(torso,G.robe,cloth,[0,.25,0],[.84,.63,.72]);
    box(torso,.57,.16,.36,cloth,0,.48,0);box(torso,.40,.065,.31,M.bronze,0,.02,0);
    const head=group(torso,name+'-head',[0,.69,0]);orb(head,skin,0,0,0,[.16,.20,.155]);
    orb(head,shade?M.shade:M.dark,0,.065,-.065,[.18,.18,.14]);box(head,.055,.09,.08,skin,0,-.015,.14);
    if(beard)mesh(head,G.cone,M.dark,[0,-.17,.06],[.14,.22,.10]).rotation.z=Math.PI;
    const arms=[-1,1].map(side=>{
      const arm=group(torso,name+'-arm-'+side,[side*.31,.47,0]);
      cylinder(arm,.068,.47,cloth,0,-.225,0);orb(arm,skin,0,-.49,.02,[.075,.10,.075]);return arm;
    });
    const legs=[-1,1].map(side=>{
      const thigh=group(hips,name+'-thigh-'+side,[side*.14,0,0]);cylinder(thigh,.09,.40,cloth,0,-.20,0);
      const shin=group(thigh,name+'-shin-'+side,[0,-.40,0]);cylinder(shin,.078,.35,cloth,0,-.175,0);
      box(shin,.19,.10,.32,M.dark,0,-.40,.075);return{thigh,shin};
    });
    const actor={root:a,hips,torso,head,arms,legs,height};pose(actor,0);return actor;
  }
  function pose(a,seated=0){
    const angle=seated*Math.PI/2;a.hips.position.y=.45+.4*Math.cos(angle);
    a.legs.forEach(({thigh,shin})=>{thigh.rotation.x=-angle;shin.rotation.x=angle;});
    a.root.userData.seated=seated;
  }
  function walk(a,time,strength=1){
    a.legs.forEach(({thigh,shin},i)=>{thigh.rotation.x=Math.sin(time*4+i*Math.PI)*.24*strength;shin.rotation.x=Math.max(0,-Math.sin(time*4+i*Math.PI))*.22*strength;});
    a.arms.forEach((arm,i)=>arm.rotation.x=Math.sin(time*4+(i+1)*Math.PI)*.23*strength);
    // No vertical bob: the actor keeps a stable foot level on the authored path.
  }
  function staff(a,name){
    const wand=group(a.arms[1],name,[0,-.46,.08]);
    cylinder(wand,.026,1.58,M.gold,0,.56,0);orb(wand,M.gold,0,1.40,0,[.08,.10,.065]);
    return wand;
  }
  function isolatedOpacity(p){
    const clones=new Map();p.traverse(o=>{if(!o.isMesh)return;if(!clones.has(o.material)){const m=o.material.clone();m.transparent=true;materials.add(m);clones.set(o.material,m);}o.material=clones.get(o.material);});
    const entries=[...clones].map(([source,copy])=>[copy,source.opacity]);
    return opacity=>entries.forEach(([m,base])=>m.opacity=base*opacity);
  }
  const ease=t=>{const v=THREE.MathUtils.clamp(t,0,1);return v*v*(3-2*v);};
  const interval=(t,a,b)=>ease((t-a)/(b-a));
  // Replay at absolute time zero is also the reduced-motion opening pose.
  // Show that first cycle immediately; later loops keep the original brief
  // fade through their reset, so restarting a paused story never hides actors.
  const fade=(time,duration)=>{
    const t=time%duration;
    return Math.min(1,time<duration?1:t/.65,(duration-t)/.65);
  };

  // ODYSSEUS: the seer approaches, speaks with a raised hand, then withdraws.
  {
    const id='odysseus-nekyia',{static:s,motion,floor}=stage(id);
    for(const x of[-1.4,1.4])box(s,.4,.28,3.1,M.stone,x,floor+.14,0);
    for(const z of[-1.35,1.35])box(s,2.4,.28,.4,M.stone,0,floor+.14,z);
    box(s,2.4,.03,2.3,M.rock,0,floor+.015,0,.3);
    for(const[x,z]of[[-8,-3],[7,-4],[-6,4]])orb(s,M.rock,x,floor+.34,z,[.8,.48,.65]);
    const odysseus=person(motion,'Nekyia-Odysseus',2.4,M.cloak,{beard:true});
    const tiresias=person(motion,'Nekyia-Tiresias',2.5,M.bone,{shade:true,beard:true});staff(tiresias,'Tiresias-story-golden-staff');
    const shadeOpacity=isolatedOpacity(tiresias.root);
    updates.set(id,time=>{
      const t=time%28,arrive=interval(t,1,7),leave=interval(t,18,25);
      odysseus.root.position.set(6.5-3*arrive+3.2*leave,floor,1.8);
      odysseus.root.rotation.y=-Math.PI/2+Math.PI*interval(t,17.5,19);
      pose(odysseus);walk(odysseus,t,(t<7||t>18)?.65:0);
      odysseus.head.rotation.y=t<18?-.15:0;
      tiresias.root.position.set(-6.8+3.8*arrive-3.8*leave,floor,-.2);
      tiresias.root.rotation.y=Math.PI/2-Math.PI*interval(t,17.5,19);pose(tiresias);
      walk(tiresias,t,(t<7||t>18)?.4:0);
      tiresias.arms[1].rotation.x=-.26;
      tiresias.arms[0].rotation.x=-(.1+.82*(interval(t,7,9)-interval(t,16,18)));
      tiresias.head.rotation.x=-.03+Math.sin(t*.4)*.025;
      shadeOpacity(Math.max(0,Math.min(fade(time,28),1-.68*leave)));
    });
  }

  // HERMES: one finite group forms, travels together and settles. The plants
  // at its destination are an explicit stage allusion, not another map region.
  {
    const id='hermes-procession',{static:s,motion,floor}=stage(id);
    for(let i=0;i<12;i++)box(s,1.05,.025,2.5,i%2?M.stone:M.bone,-6.8+i*1.2,floor+.0125,0,.3);
    for(let i=0;i<9;i++){
      const x=5.3+(i%3)*.8,z=(i<5?-1:1)*(2.1+i%2*.55);
      beam(s,[x,floor,z],[x+.08,floor+.6,z],.023,M.leaf);
      mesh(s,G.leaf,M.bone,[x+.08,floor+.65,z],[.17,.09,.17]);
    }
    const hermes=person(motion,'Procession-Hermes',2.55,M.bone);staff(hermes,'Hermes-story-golden-wand');
    const hat=cylinder(hermes.head,.22,.05,M.bronze,0,.15,0);hat.name='Hermes-story-petasos';
    const shadesGroup=group(motion,'Procession-shades');
    const shades=Array.from({length:6},(_,i)=>person(shadesGroup,'Procession-shade-'+i,1.65+i%3*.08,M.shade,{shade:true}));
    const opacity=isolatedOpacity(motion);
    updates.set(id,time=>{
      const t=time%26,travel=interval(t,5,18),x=-3.5+9.5*travel;
      hermes.root.position.set(x,floor+.025,0);hermes.root.rotation.y=Math.PI/2;pose(hermes);
      walk(hermes,t,t>5&&t<18?.65:0);hermes.arms[1].rotation.x=-.30;
      hermes.arms[0].rotation.x=-.12-.85*(interval(t,1,3)-interval(t,5,7));
      hermes.head.rotation.y=t<5?-.6*(1-interval(t,3,5)):0;
      shades.forEach((shade,i)=>{
        const row=Math.floor(i/2),start=-4.9-row*1.35,target=x-1.6-row*1.35;
        shade.root.position.set(THREE.MathUtils.lerp(start,target,interval(t,5+row*.25,8+row*.25)),floor+.025,(i%2?1:-1)*(.75+row*.18));
        shade.root.rotation.y=Math.PI/2;pose(shade);walk(shade,t-i*.19,t>5+row*.25&&t<18?.48:0);
        shade.head.rotation.y=t<5?.16:0;
      });
      opacity(Math.max(0,fade(time,26)));
    });
  }

  function dog(p){
    const d=group(p,'Labour-Cerberus'),body=group(d,'Cerberus-story-body',[0,.95,0]);
    orb(body,M.dark,0,0,0,[.82,.62,1.33]);orb(body,M.rock,0,.35,-.4,[.72,.40,.9]);
    const legs=[];
    for(const x of[-.55,.55])for(const z of[-.82,.82]){
      const leg=group(d,'Cerberus-story-leg-'+legs.length,[x,.80,z]);cylinder(leg,.13,.64,M.dark,0,-.30,0);
      orb(leg,M.rock,0,-.67,.13,[.19,.13,.30]);legs.push(leg);
    }
    const heads=[];
    for(let i=0;i<3;i++){
      const head=group(d,'Cerberus-story-head-'+i,[(i-1)*.62,1.39,1.15]);
      orb(head,M.dark,0,0,0,[.39,.41,.46]);orb(head,M.stone,0,-.14,.37,[.29,.20,.37]);
      orb(head,M.rock,0,-.10,.65,[.19,.12,.12]);
      for(const side of[-1,1]){
        mesh(head,G.cone,M.dark,[side*.27,.38,-.08],[.17,.39,.16]);
        orb(head,M.gold,side*.22,.06,.35,[.048,.045,.045]);
      }
      heads.push(head);
    }
    const tail=group(d,'Cerberus-story-serpent-tail',[0,1,-1.15]);
    tube(tail,'Cerberus-story-tail-curve',[[0,0,0],[.35,.20,-.65],[.6,.6,-1.0],[.4,.95,-1.1]],.09,M.bronze);
    orb(tail,M.bronze,.4,.96,-1.1,[.17,.12,.21]);
    return{root:d,body,legs,heads,tail};
  }
  // HERACLES: the arms alone restrain the dog; it leaves temporarily and returns.
  {
    const id='heracles-cerberus',{static:s,motion,floor}=stage(id);
    for(const side of[-1,1]){
      orb(s,M.rock,side*7.5,floor+.45,-3.8,[1.1,.55,.7]);
      box(s,1.0,.025,3.6,M.stone,side*6.8,floor+.0125,0,.3);
    }
    const hero=person(motion,'Labour-Heracles',2.85,M.bone,{beard:true});
    // The lion mantle is an identifying garment, never a weapon in this labour.
    orb(hero.torso,M.gold,0,.48,-.16,[.36,.28,.23]);
    const cerberus=dog(motion),opacity=isolatedOpacity(motion);
    updates.set(id,time=>{
      const t=time%28,approach=interval(t,1,7),outward=interval(t,10,17),back=interval(t,18,24);
      const dogX=2.6-7.0*outward+7.0*back;
      cerberus.root.position.set(dogX,floor,0);
      cerberus.root.rotation.y=-Math.PI/2+Math.PI*interval(t,17,18);
      const moving=(t>10&&t<17)||(t>18&&t<24);
      cerberus.legs.forEach((leg,i)=>leg.rotation.x=moving?Math.sin(t*4.2+(i%3)*Math.PI)*.20:0);
      cerberus.heads.forEach((head,i)=>{head.rotation.x=-.12*(interval(t,6,8)-interval(t,10,12))+Math.sin(t*.4+i)*.035;head.rotation.y=Math.sin(t*.3+i)*.06;});
      cerberus.tail.rotation.z=Math.sin(t*.7)*.09;
      const hold=interval(t,6,8)-interval(t,10,12),heroX=t<10?-4.8+6*approach:dogX-1.75;
      // Keep the hero on the far flank during the hold and return. His arms
      // reach the nearest neck while the three heads retain a clear silhouette.
      hero.root.position.set(heroX,floor,1.5-2.6*interval(t,5,8)+2.6*interval(t,24,26));
      hero.root.rotation.y=Math.PI/2-Math.PI*interval(t,9.5,11)+Math.PI*interval(t,17,18);
      pose(hero);walk(hero,t,(t<7||moving)?.65:0);
      hero.torso.rotation.x=hold*.25;
      hero.arms.forEach((arm,i)=>{arm.rotation.x=hold?-.95*hold:arm.rotation.x;arm.rotation.z=(i?1:-1)*hold*.12;});
      opacity(Math.max(0,fade(time,28)));
    });
  }

  function chair(p,name,x,z,height=2.35){
    const scale=height/1.7,seat=.37*scale,g=group(p,name,[x,.325,z]);
    box(g,1.35*scale,.12,1.1*scale,M.stone,0,seat-.06,.23*scale);
    for(const side of[-1,1])for(const zz of[-.19,.63])box(g,.14*scale,seat-.12,.14*scale,M.rock,side*.49*scale,(seat-.12)/2,zz*scale);
    box(g,1.16*scale,1.30*scale,.16*scale,M.rock,0,.85*scale,-.25*scale);
    box(g,1.3*scale,.12*scale,.22*scale,M.bone,0,1.52*scale,-.25*scale);
    return g;
  }
  // CHAIRS: one body rises; one remains seated. The vacant seat is an outcome,
  // and no visitor state, memory or access condition is attached to the myth.
  {
    const id='chair-forgetfulness',{static:s,motion,floor}=stage(id),height=2.45;
    chair(s,'Theseus-story-seat',-3.4,-1,height);chair(s,'Pirithous-story-seat',3.4,-1,height);
    const theseus=person(motion,'Seats-Theseus',height,M.cloak),pirithous=person(motion,'Seats-Pirithous',height,M.dark);
    const hero=person(motion,'Seats-Heracles',2.75,M.bone,{beard:true});orb(hero.torso,M.gold,0,.48,-.16,[.36,.28,.23]);
    const bonds=group(motion,'Theseus-story-bindings',[-3.4,floor,-1]);
    const fixedBonds=group(motion,'Pirithous-story-bindings',[3.4,floor,-1]);
    for(const parent of[bonds,fixedBonds])for(let i=0;i<2;i++){
      tube(parent,'serpent-binding-'+i,[[-.8,.2+i*.4,-.3],[-.9,.9+i*.30,.3],[0,1.0+i*.30,.82],[.9,.9+i*.3,.3],[.8,.2+i*.4,-.3]],.07,M.bronze);
    }
    const opacity=isolatedOpacity(motion);
    updates.set(id,time=>{
      const t=time%28,rise=interval(t,7,13),departure=interval(t,14,22);
      theseus.root.position.set(-3.4-2.6*departure,floor,-1+1.2*rise+2.2*departure);
      theseus.root.rotation.y=-.65*interval(t,13,15);pose(theseus,1-rise);
      theseus.arms[0].rotation.z=-.2-.6*(interval(t,6,8)-interval(t,12,14));
      theseus.arms[0].rotation.x=-.25;
      theseus.arms[1].rotation.x=-.2;
      if(departure>0&&departure<1)walk(theseus,t,.42);
      hero.root.position.set(-6.4+1.7*interval(t,1,6)-2.1*departure,floor,1.0+1.6*departure);
      hero.root.rotation.y=2.0-2.65*interval(t,13,15);pose(hero);
      walk(hero,t,(t<6||departure>0&&departure<1)?.45:0);
      hero.arms[1].rotation.x=-.2-.85*(interval(t,5,7)-interval(t,12,14));
      hero.arms[1].rotation.z=-.25;
      pirithous.root.position.set(3.4,floor,-1);pirithous.root.rotation.y=0;pose(pirithous,1);
      pirithous.arms.forEach(arm=>arm.rotation.x=-.28);pirithous.head.rotation.x=.18;
      bonds.scale.setScalar(1-.65*rise);bonds.position.y=floor+.15*rise;bonds.visible=rise<.96;
      fixedBonds.visible=true;
      opacity(Math.max(0,fade(time,28)));
    });
  }

  // Retain one batch per stage and painter layer. Named moving actors stay
  // articulated, so vector fallback includes their actual skeletal poses.
  for(const stageRoot of staticRoot.children){
    stageRoot.updateWorldMatrix(true,true);const inverse=stageRoot.matrixWorld.clone().invert(),buckets=new Map(),originals=[];
    stageRoot.traverse(o=>{
      if(!o.isMesh)return;let g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
      if(g.index){const indexed=g;g=g.toNonIndexed();indexed.dispose();}
      for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name);
      const key=o.material.uuid+'/'+o.renderOrder;
      if(!buckets.has(key))buckets.set(key,{material:o.material,order:o.renderOrder,parts:[]});
      buckets.get(key).parts.push(g);originals.push(o);
    });
    originals.forEach(o=>o.removeFromParent());
    for(const{material:m,order,parts}of buckets.values()){
      const joined=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
      if(joined)mesh(stageRoot,own(joined),m,[0,0,0],[1,1,1],order);
    }
    occluders.push(stageRoot);
  }
  function update(elapsed=0){
    if(disposed)return;lastElapsed=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    for(const[id,fn]of updates)fn(Math.max(0,lastElapsed+(offsets.get(id)||0)));
  }
  function seek(id,chapter=0){
    if(disposed||!HERO_MYTH_CUES[id])return false;
    const selected=Math.max(0,Math.min(2,Math.trunc(Number(chapter)||0)));
    offsets.set(id,HERO_MYTH_CUES[id][selected]-lastElapsed);update(lastElapsed);return true;
  }
  function seekTime(id,time){
    if(disposed||!HERO_MYTH_CUES[id]||!Number.isFinite(time)||time<0)return false;
    offsets.set(id,time-lastElapsed);update(lastElapsed);return true;
  }
  function getInfo(){
    let meshes=0,triangles=0;root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;}});
    return{tableaux:4,meshes,triangles,movingRoots:motionRoots.length,disposed};
  }
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());updates.clear();}
  update(0);
  return{root,staticRoot,motionRoots,occluders,supportRecords,update,seek,seekTime,getInfo,dispose};
}
