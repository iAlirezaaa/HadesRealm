import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PHASE_FIVE_REGIONS } from './phase-five-layout.js';
import { ROYAL_EXPANSION_FOOTPRINTS, ROYAL_EXPANSION_VIEWS } from './royal-expansion-cameras.js';
export { ROYAL_EXPANSION_FOOTPRINTS, ROYAL_EXPANSION_VIEWS } from './royal-expansion-cameras.js';

// Seven different working landscapes. Architecture, props and local actions
// are authored interpretations; no scene replaces the retained royal tableau,
// ferry, population or Odyssey 24's quite separate Gates of the Sun.
export function createRoyalExpansionEnvironments({parent,webgl=true}={}) {
  if (!parent?.isObject3D) throw new TypeError('Royal expansion needs a Three.js parent.');
  const root=new THREE.Group();root.name='royal-expansion-environments';parent.add(root);
  const staticRoot=new THREE.Group();staticRoot.name='royal-expansion-static';root.add(staticRoot);
  const geometries=new Set(),materials=new Set(),boxMaterials=new Map(),motionRoots=[],occluders=[],animations=[],anchors={};
  const counts={landforms:0,namedCharacters:0,authoredResidents:0,cattle:0,trees:0,boats:0};
  let disposed=false,clock=0;
  const own=g=>{geometries.add(g);return g;};
  const material=(color,extra={})=>{
    const options={color,side:THREE.DoubleSide,...extra};
    const m=webgl?new THREE.MeshStandardMaterial({roughness:.94,flatShading:true,...options}):new THREE.MeshLambertMaterial(options);
    materials.add(m);return m;
  };
  const M={
    rock:material('#34332f'),dark:material('#1c1c1b'),cut:material('#615b50'),stone:material('#8e8370'),
    bone:material('#d6c9b2'),ivory:material('#e6d9c4'),gold:material('#ae8b4b'),bronze:material('#806341'),
    soil:material('#68644c'),moss:material('#777b54'),leaf:material('#586345'),leafLight:material('#92966a'),
    red:material('#ef4b32'),bark:material('#5b4e3c'),wood:material('#8c7352'),woodDark:material('#51412e'),
    rope:material('#ab9774'),grain:material('#c5b284'),robe:material('#b9b1a0'),robeDark:material('#79766d'),
    cattle:material('#69655b'),cattleLight:material('#b0a58b'),horn:material('#8d7452'),water:material('#667c72'),
    dream:material('#b8b5a5',{transparent:true,opacity:.22,depthWrite:false}),
  };
  const G={
    box:own(new THREE.BoxGeometry()),cylinder:own(new THREE.CylinderGeometry(1,1,1,8)),
    taper:own(new THREE.CylinderGeometry(.65,1,1,8)),rock:own(new THREE.IcosahedronGeometry(1,0)),
    head:own(new THREE.OctahedronGeometry(1,0)),robe:own(new THREE.CylinderGeometry(.32,.57,1,7)),
    ring:own(new THREE.TorusGeometry(1,.12,4,12)),
  };
  const group=(name,p=staticRoot,position=[0,0,0])=>{const g=new THREE.Group();g.name=name;g.position.set(...position);p.add(g);return g;};
  const region=id=>{const p=PHASE_FIVE_REGIONS[id],g=group('royal-region-'+id,staticRoot,[p.x,p.y,p.z]);g.userData.regionId=id;return g;};
  const moving=(id,name)=>{const p=PHASE_FIVE_REGIONS[id],g=group(name,root,[p.x,p.y,p.z]);g.userData.regionId=id;g.userData.dynamic=true;motionRoots.push(g);return g;};
  const landmark=(p,name,position=[0,0,0],kind='landmark')=>{const g=group(name,p,position);g.userData.regionId=p.userData.regionId;anchors[name]={regionId:p.userData.regionId,kind};return g;};
  function mesh(p,g,m,x=0,y=0,z=0,scale=[1,1,1],order=0){
    const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(...scale);o.renderOrder=order;o.userData.preserveRenderOrder=true;
    o.castShadow=o.receiveShadow=webgl;p.add(o);return o;
  }
  // A closed box needs only its outward faces. In SVG, DoubleSide allows the
  // underside of a shallow water/slab box to sort over its top as a dark
  // diagonal. Keep deliberate open hulls and sheet surfaces double-sided.
  const boxMaterial=m=>{
    if(!boxMaterials.has(m)){const front=m.clone();front.side=THREE.FrontSide;materials.add(front);boxMaterials.set(m,front);}
    return boxMaterials.get(m);
  };
  const box=(p,w,h,d,m,x=0,y=0,z=0,order=0)=>mesh(p,G.box,boxMaterial(m),x,y,z,[w,h,d],order);
  const cylinder=(p,r,h,m,x=0,y=0,z=0,order=0)=>mesh(p,G.cylinder,m,x,y,z,[r,h,r],order);
  const rock=(p,m,x,y,z,size,order=0)=>mesh(p,G.rock,m,x,y,z,size,order);
  function beam(p,a,b,r,m,order=0){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);
    const o=mesh(p,G.cylinder,m,0,0,0,[r,d.length(),r],order);o.position.copy(A).add(B).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;
  }
  function polygon(p,points,y,m,order=-3.4){
    const s=new THREE.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();
    const g=own(new THREE.ShapeGeometry(s));g.rotateX(-Math.PI/2);return mesh(p,g,m,0,y,0,[1,1,1],order);
  }
  function support(p,id,m=M.soil){
    counts.landforms++;const {outline,top}=ROYAL_EXPANSION_FOOTPRINTS[id],r=PHASE_FIVE_REGIONS[id];
    polygon(p,outline,top,m,-3.4);
    const bottom=(id==='charon-dock'||id==='waystation'?.6:3.4)-r.y-.2,vertices=[];
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length],A=[a[0],top,a[1]],B=[b[0],top,b[1]],C=[a[0],bottom,a[1]],D=[b[0],bottom,b[1]];
      vertices.push(...A,...B,...C,...B,...D,...C);
    }
    const g=own(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
    mesh(p,g,M.rock,0,0,0,[1,1,1],-5.3);
  }
  function paving(p,points,width,m=M.stone){
    for(let i=1;i<points.length;i++){
      const a=new THREE.Vector3(...points[i-1]),b=new THREE.Vector3(...points[i]),d=b.clone().sub(a),n=Math.ceil(d.length()/2.7);
      for(let j=0;j<n;j++){const q=a.clone().lerp(b,(j+.5)/n);box(p,width,.1,d.length()/n*.93,m,q.x,q.y,q.z,-3.1).rotation.y=Math.atan2(d.x,d.z);}
    }
  }
  function batch(container,occluder=true){
    container.updateWorldMatrix(true,true);
    container.traverse(o=>{if(anchors[o.name]){const b=new THREE.Box3().setFromObject(o);if(!b.isEmpty())anchors[o.name].bounds=[b.min.toArray(),b.max.toArray()];}});
    const inverse=container.matrixWorld.clone().invert(),buckets=new Map(),originals=[];
    container.traverse(o=>{
      if(!o.isMesh)return;
      let g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
      if(g.index){const indexed=g;g=indexed.toNonIndexed();indexed.dispose();}
      for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name);
      if(!g.getAttribute('normal'))g.computeVertexNormals();
      const key=o.material.uuid+'/'+o.renderOrder;
      if(!buckets.has(key))buckets.set(key,{mat:o.material,order:o.renderOrder,parts:[]});buckets.get(key).parts.push(g);originals.push(o);
    });
    originals.forEach(o=>o.removeFromParent());
    for(const{mat,order,parts}of buckets.values()){const g=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(g)mesh(container,own(g),mat,0,0,0,[1,1,1],order);}
    if(occluder)occluders.push(container);
  }
  function person(p,name,[x,y,z],height=1.7,m=M.robe,facing=0,named=false){
    counts[named?'namedCharacters':'authoredResidents']++;
    const actor=group(name,p,[x,y,z]);actor.rotation.y=facing;actor.scale.setScalar(height/1.7);
    const body=group(name+'-body',actor);mesh(body,G.robe,m,0,.60,0,[.55,1.1,.46]);box(body,.62,.24,.4,m,0,1.13,0);
    for(const s of[-1,1])box(body,.16,.11,.28,M.dark,s*.14,.055,.06);
    const head=group(name+'-head',actor,[0,1.46,0]);mesh(head,G.head,M.bone,0,0,0,[.20,.245,.19]);box(head,.06,.09,.08,M.bone,0,0,.18);
    const arms=[-1,1].map(s=>{const a=group(name+'-arm-'+s,actor,[s*.3,1.12,0]);beam(a,[0,0,0],[s*.07,-.45,.05],.074,m);rock(a,M.bone,s*.07,-.49,.06,[.075,.10,.075]);return a;});
    anchors[name]={regionId:p.userData.regionId,kind:named?'named-character':'resident',height};return{actor,body,head,arms};
  }
  function vessel(p,x,y,z,r=.7,m=M.wood){
    mesh(p,G.taper,m,x,y+r*.65,z,[r,r*1.3,r]);cylinder(p,r*.64,r*.16,M.dark,x,y+r*1.33,z);
    mesh(p,G.ring,m,x,y+r*1.4,z,[r*.69,r*.69,r*.69]).rotation.x=Math.PI/2;
  }
  function tree(p,x,z,height,fruit=false){
    counts.trees++;beam(p,[x,.05,z],[x,height*.69,z],.3,M.bark);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5,dx=Math.cos(a)*height*.22,dz=Math.sin(a)*height*.22,y=height*(.62+i%2*.09);
      beam(p,[x,height*.42,z],[x+dx,y,z+dz],.12,M.bark);
      rock(p,i%2?M.leafLight:M.leaf,x+dx,y,z+dz,[height*.24,height*.31,height*.25]);
      if(fruit)for(let j=0;j<3;j++)rock(p,M.red,x+dx+Math.sin(j*3+i)*.65,y-height*.2,z+dz+Math.cos(j*2+i)*.6,[.18,.21,.18]);
    }
  }
  function ashlar(p,x,z,w,h,d,m=M.cut){
    box(p,w,h,d,m,x,h/2+.06,z);
    const rows=Math.ceil(h/3);
    for(let i=1;i<rows;i++)box(p,w+.015,.09,.06,M.dark,x,.06+h*i/rows,z+d/2+.02);
    for(let row=0;row<rows;row++)for(let col=1;col<3;col++){
      const sx=x-w/2+w*(col+(row%2?-.3:0))/3;
      box(p,.07,h/rows-.1,.06,M.dark,sx,.06+h*(row+.5)/rows,z+d/2+.024);
    }
  }
  function column(p,x,z,height,m=M.stone){
    box(p,3.5,.42,3.5,M.cut,x,.26,z);cylinder(p,1.34,.55,m,x,.75,z);
    mesh(p,G.taper,m,x,height/2+1,z,[1.06,height-1.8,1.06]);
    cylinder(p,1.35,.4,M.bone,x,height+.12,z);box(p,3.2,.5,3.2,m,x,height+.56,z);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;beam(p,[x+Math.sin(a)*1.02,1.4,z+Math.cos(a)*1.02],[x+Math.sin(a)*.72,height-.4,z+Math.cos(a)*.72],.055,M.cut);}
  }

  // TREASURY: the richness of earth is visible in a cut vein, grain jars and
  // a mine store. Its working plan is ours; ancient texts supply no mine map.
  {
    const id='hades-treasury',land=region(id);support(land,id,M.cut);
    paving(land,[[0,.16,28],[0,.16,12],[0,.16,-13]],5.8);
    const mine=landmark(land,'Treasury-rock-cut-mine');
    for(const[x,z,s]of[[-27,-22,10],[-17,-25,9],[18,-25,10],[28,-20,10]]){
      rock(mine,M.rock,x,10,z,[s,14,s*.75]);rock(mine,M.cut,x+1,7,z+3,[s*.75,10,s*.62]);
    }
    box(mine,19,18,1.2,M.dark,0,9,-23);ashlar(mine,-11,-18,4,20,7);ashlar(mine,11,-18,4,20,7);
    box(mine,25,3.7,7,M.rock,0,21,-18);box(mine,21,.28,5.5,M.bronze,0,18.9,-16.7);
    for(const s of[-1,1]){
      beam(mine,[s*10.6,3,-14.3],[s*13,7,-13.4],.12,M.gold);
      beam(mine,[s*13,7,-13.4],[s*18.5,10,-14.6],.1,M.gold);
      beam(mine,[s*18.5,10,-14.6],[s*21,15,-17],.07,M.gold);
    }
    const store=landmark(land,'Treasury-grain-and-mineral-store',[-24,0,4]);
    ashlar(store,-6,-3,2,9,16);ashlar(store,6,-3,2,9,16);box(store,14,9,1.3,M.cut,0,4.55,-10);
    for(const x of[-3,0,3])for(const z of[-6,-2,2])vessel(store,x,.1,z,.8,M.wood);
    for(const x of[-3,0,3])cylinder(store,.58,.12,M.grain,x,1.22,2);
    const ingots=landmark(land,'Treasury-limited-gold-ingots',[24,0,-4]);
    for(let i=0;i<5;i++){box(ingots,4,.5,3,M.stone,0,.3+i*.52,-5+i*3.7);for(let j=0;j<3;j++)box(ingots,.8,.23,.55,M.gold,-1+j,.66+i*.52,-5+i*3.7);}
    const work=moving(id,'treasury-workers');
    const worker=person(work,'Treasury-ore-worker',[4,.12,7],1.74,M.robeDark,-.35);
    beam(worker.arms[1],[.07,-.5,.1],[.10,.28,.3],.038,M.wood);beam(worker.arms[1],[-.27,.26,.3],[.40,.26,.3],.035,M.stone);
    rock(land,M.cut,5,.6,6.5,[1.1,.7,.9]);
    animations.push(t=>{worker.arms[1].rotation.x=-.6+Math.sin(t*.62)*.25;worker.head.rotation.x=.15+Math.sin(t*.62)*.05;});
    for(const[i,x,z]of[[0,-16,13],[1,18,12],[2,-3,19],[3,20,-13]])person(land,'Treasury-resident-'+i,[x,.13,z],1.64+i*.04,i%2?M.robe:M.robeDark,i*.8);
    // Rope hoist and an ore basket have one shared, bounded lift motion.
    for(const x of[13,20])box(land,.65,10,.65,M.woodDark,x,5.08,7);box(land,9,.65,.7,M.wood,16.5,10,7);
    const lift=moving(id,'treasury-rope-hoist');const basket=group('Treasury-ore-basket',lift,[16.5,2,7]);
    vessel(basket,0,0,0,1,M.woodDark);beam(basket,[0,1.4,0],[0,7.5,0],.045,M.rope);
    animations.push(t=>{basket.position.y=2+Math.sin(t*.2)*.6;});batch(land);
  }

  // PALACE HALLS: a roofless cutaway makes the equal seats, aisles and quiet
  // attendants readable from both the desktop and portrait approach cameras.
  {
    const id='palace-halls',land=region(id);support(land,id,M.cut);
    box(land,56,.22,48,M.stone,0,.18,-1,-3.15);paving(land,[[0,.34,27],[0,.34,12],[0,.34,-18]],8,M.bone);
    const hall=landmark(land,'Palace-open-cutaway-hall');
    ashlar(hall,-29,-7,2,19,36);ashlar(hall,29,-7,2,19,36);box(hall,60,22,2,M.cut,0,11.05,-25.5);
    for(const side of[-1,1])for(const z of[-16,-4,8])column(hall,side*19,z,19);
    for(const side of[-1,1])box(hall,5,1.6,36,M.stone,side*19,21.5,-4);
    box(hall,40,1.6,4,M.stone,0,24,-19);box(hall,39,.25,.2,M.gold,0,23.4,-16.92);
    for(let i=0;i<9;i++)box(hall,1.0,1.2,.18,M.bone,-16+i*4,23.5,-16.8);
    const seats=landmark(land,'Palace-equal-royal-seats');
    for(const side of[-1,1]){
      const throne=group(side<0?'Hades-empty-inner-seat':'Persephone-empty-inner-seat',seats,[side*10,.3,-13]);
      box(throne,5.8,.7,5.6,M.bone,0,.35,0);box(throne,4.3,1.8,3.7,M.cut,0,1.6,-.3);
      box(throne,4.3,5.6,.8,M.stone,0,3.7,-2.1);box(throne,5.0,.55,1.0,M.gold,0,6.75,-2.1);
      for(const s of[-1,1]){box(throne,.55,2.3,3.8,M.stone,s*2.25,2.0,-.3);cylinder(throne,.3,1.1,M.gold,s*2.25,3.6,.5);}
      if(side<0){cylinder(throne,.55,.7,M.bronze,-1,.98,1.3);for(let j=0;j<4;j++)rock(throne,M.grain,-1+j*.2,1.35+j*.12,1.3,[.24,.19,.22]);}
      else {vessel(throne,1,.75,1.3,.35,M.bone);rock(throne,M.red,1,1.35,1.3,[.24,.28,.24]);}
    }
    // Inlaid stone, runners and side work tables articulate the entire hall.
    for(const side of[-1,1]){
      box(land,4,.035,28,side<0?M.bronze:M.leaf,side*11,.33,4,-3.05);
      for(let z=-7;z<17;z+=4)box(land,3.1,.03,.18,M.bone,side*11,.36,z,-3.04);
      box(land,6,1.4,2.4,M.woodDark,side*24,.98,5);for(let j=0;j<3;j++)vessel(land,side*24-1.8+j*1.8,1.7,5,.35,M.bronze);
    }
    const attendance=moving(id,'palace-inner-attendance');
    const steward=person(attendance,'Palace-inner-steward',[-6,.34,7],1.73,M.robe,-.2);
    animations.push(t=>{steward.head.rotation.y=Math.sin(t*.17)*.13;steward.arms[0].rotation.z=.22+Math.sin(t*.21)*.08;});
    for(const[i,x,z]of[[0,-23,-12],[1,23,-12],[2,7,15],[3,-8,19]])person(land,'Palace-inner-resident-'+i,[x,.34,z],1.68+i%2*.06,M.robeDark,i*.5);
    batch(land);
  }

  // HARBOUR: a dry forecourt, two open jetties, an empty boat and a working
  // crane. The existing crossing keeps its one moving boat and Charon.
  {
    const id='charon-dock',land=region(id);support(land,id,M.cut);
    paving(land,[[0,.16,23],[0,.16,7],[8,.16,-6]],5.4);
    const harbour=landmark(land,'Charon-harbour-open-jetties');
    for(const x of[-17,4]){
      for(let z=-11;z>=-31;z-=1.2)box(harbour,4.2,.3,1.08,M.wood,x,.18,z);
      for(const side of[-1,1])for(const z of[-12,-20,-29]){cylinder(harbour,.22,3.2,M.woodDark,x+side*1.7,-1.2,z);box(harbour,.4,.6,.4,M.wood,x+side*1.7,.57,z);}
      beam(harbour,[x-1.7,.85,-13],[x-1.7,.85,-28],.045,M.rope);
    }
    // Hull side strips are open above, allowing water to remain visible.
    const boatMotion=moving(id,'harbour-moored-boat-motion'),boat=landmark(boatMotion,'Harbour-empty-moored-boat',[-10,-2.05,-26]);counts.boats++;
    const hull=[[-.25,-6.5],[-1.65,-4.6],[-1.8,3.9],[-.8,6.2],[.8,6.2],[1.8,3.9],[1.65,-4.6],[.25,-6.5]];
    for(let i=0;i<hull.length;i++){
      const a=hull[i],b=hull[(i+1)%hull.length];beam(boat,[a[0],.9,a[1]],[b[0],.9,b[1]],.14,M.wood);
      const v=[a[0]*.50,0,a[1]*.92,b[0]*.50,0,b[1]*.92,a[0],.9,a[1],b[0]*.50,0,b[1]*.92,b[0],.9,b[1],a[0],.9,a[1]];
      const g=own(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();mesh(boat,g,i%2?M.woodDark:M.wood);
    }
    box(boat,1.5,.15,10,M.woodDark,0,.1,0);for(const z of[-3.5,-.2,3.3])box(boat,2.8,.13,.6,M.wood,0,.77,z);
    beam(boat,[.6,.9,-4],[1.1,1.2,4],.055,M.woodDark);
    animations.push(t=>{boat.position.y=-2.05+Math.sin(t*.7)*.045;boat.rotation.z=Math.sin(t*.4)*.018;});
    const crane=landmark(land,'Harbour-timber-crane',[18,0,-4]);
    for(const x of[-1.8,1.8])beam(crane,[x,.05,0],[0,11,0],.35,M.woodDark);
    beam(crane,[0,10.7,0],[-7,10.7,-4],.35,M.wood);beam(crane,[0,6,0],[-6,10.5,-3.4],.2,M.woodDark);
    beam(crane,[-6.8,10.6,-3.8],[-6.8,2.2,-3.8],.045,M.rope);cylinder(crane,1.15,1.6,M.wood,-6.8,1.5,-3.8);
    const workshop=landmark(land,'Harbour-boatwright-yard',[-18,0,13]);
    for(const z of[-3,3]){box(workshop,12,.28,.65,M.wood,0,2.7,z);for(const x of[-5,5])box(workshop,.45,2.7,.45,M.woodDark,x,1.4,z);}
    for(let i=0;i<7;i++)box(workshop,.5,.3,9,M.wood,-3+i,2.9,0).rotation.y=.16;
    for(let i=0;i<5;i++){vessel(land,20+i%2*2,.1,13+Math.floor(i/2)*2,.65,M.woodDark);box(land,3,.5,.8,M.wood,-23,1+i*.6,-3);}
    const work=moving(id,'harbour-workers');const worker=person(work,'Harbour-rope-worker',[8,.13,-6],1.76,M.robeDark,.2);
    mesh(worker.arms[0],G.ring,M.rope,-.1,-.45,.1,[.36,.36,.36]);
    animations.push(t=>{worker.arms[0].rotation.x=-.35+Math.sin(t*.42)*.15;worker.head.rotation.y=Math.sin(t*.2)*.1;});
    for(let i=0;i<11;i++)person(land,'Harbour-waiting-shade-'+i,[-4+i%4*2.2,.13,7+Math.floor(i/4)*2.4],1.62+i%3*.05,i%2?M.robeDark:M.robe,Math.PI+.15*(i%3));
    batch(land);
  }

  // ASCALAPHUS: stone, fruit and the owl refer to related but distinct Greek
  // and Roman accounts. No job title or simultaneous transformation is added.
  {
    const id='ascalaphus-orchard',land=region(id);support(land,id,M.soil);
    paving(land,[[0,.16,22],[1,.16,12],[7,.16,5]],3.5);
    const fallen=landmark(land,'Ascalaphus-removed-stone',[-10,0,-2]);
    rock(fallen,M.rock,0,2.6,0,[7,3.3,5.8]);rock(fallen,M.cut,-1,3.1,-1,[5.4,3.2,4.3]);
    box(fallen,5,.16,4,M.dark,3,.15,1,-3.1);
    for(const[x,z,h]of[[-15,-16,10],[0,-15,12],[15,-14,11],[18,8,9]])tree(land,x,z,h,true);
    for(let i=0;i<12;i++)rock(land,i%2?M.leaf:M.leafLight,-19+i%5*8,.45,17-Math.floor(i/5)*10,[1.3,.5,1.1],-3.1);
    const stump=landmark(land,'Ascalaphus-owl-perch',[8,0,3]);cylinder(stump,.55,3.9,M.bark,0,2.0,0);beam(stump,[0,2.9,0],[1,4,0],.16,M.bark);
    const wings=moving(id,'ascalaphus-owl-watch'),owl=landmark(wings,'Ascalaphus-as-owl',[8,4.1,3],'named-character');counts.namedCharacters++;
    rock(owl,M.wood,0,.65,0,[.56,.8,.44]);const owlHead=group('Ascalaphus-owl-head',owl,[0,1.22,.02]);
    rock(owlHead,M.bone,0,0,0,[.46,.42,.36]);for(const side of[-1,1]){rock(owlHead,M.dark,side*.19,.03,.28,[.15,.15,.055]);rock(owlHead,M.gold,side*.19,.03,.33,[.065,.065,.03]);}
    rock(owlHead,M.bronze,0,-.12,.39,[.09,.14,.13]);
    for(const side of[-1,1]){rock(owl,M.woodDark,side*.43,.62,-.02,[.18,.65,.37]);beam(owl,[side*.18,0,0],[side*.18,-.17,.1],.05,M.bronze);}
    animations.push(t=>{owlHead.rotation.y=Math.sin(t*.27)*.42;owl.scale.y=1+Math.sin(t*.4)*.018;});
    person(land,'Ascalaphus-orchard-reader',[-1,.13,10],1.7,M.robe,-.4);person(land,'Ascalaphus-orchard-companion',[-4,.13,12],1.65,M.robeDark,.3);
    batch(land);
  }

  // MENOETES: actual cattle, a trough and a herdsman's gesture establish the
  // pastoral scale. This keeper is not the similarly named Titan.
  {
    const id='menoetes-pasture',land=region(id);support(land,id,M.soil);
    paving(land,[[0,.16,31],[3,.16,17],[4,.16,8]],4.0);
    for(let i=0;i<9;i++){
      const x=-33+(i%3)*28,z=-23+Math.floor(i/3)*21;
      polygon(land,[[x-7,z-4],[x+6,z-5],[x+9,z+3],[x-5,z+6]],.07,i%2?M.moss:M.leafLight,-3.3);
    }
    const enclosure=landmark(land,'Menoetes-open-cattle-enclosure');
    for(const side of[-1,1])for(let z=-22;z<=19;z+=7){box(enclosure,.35,2,.35,M.woodDark,side*34,1.05,z);if(z<19)for(const y of[.8,1.5])beam(enclosure,[side*34,y,z],[side*34,y,z+7],.085,M.wood);}
    for(let x=-34;x<=29;x+=7){box(enclosure,.35,2,.35,M.woodDark,x,1.05,-23);for(const y of[.8,1.5])beam(enclosure,[x,y,-23],[x+7,y,-23],.085,M.wood);}
    const trough=landmark(land,'Menoetes-open-water-trough',[-17,0,7]);
    box(trough,10,.4,3,M.rock,0,.25,0);for(const z of[-1.5,1.5])box(trough,10,.8,.4,M.stone,0,.6,z);for(const x of[-4.8,4.8])box(trough,.4,.8,3,M.stone,x,.6,0);box(trough,9.1,.035,2.5,M.water,0,.68,0);
    const cattle=(p,name,[x,y,z],angle=0)=>{
      counts.cattle++;const g=group(name,p,[x,y,z]);g.rotation.y=angle;
      rock(g,M.cattle,0,1.35,0,[1.28,.74,.64]);rock(g,M.cattleLight,.35,1.7,-.05,[.73,.41,.59]);
      for(const xx of[-.86,.78])for(const zz of[-.42,.42]){beam(g,[xx,.1,zz],[xx,1.25,zz],.105,M.cattle);box(g,.23,.18,.27,M.dark,xx,.13,zz+.04);}
      const head=group(name+'-head',g,[1.1,1.6,0]);rock(head,M.cattle,.33,-.1,0,[.57,.48,.4]);rock(head,M.cattleLight,.7,-.3,0,[.35,.25,.36]);
      for(const s of[-1,1]){beam(head,[.25,.2,s*.25],[.28,.65,s*.5],.06,M.bone);rock(head,M.cattleLight,.13,.15,s*.45,[.25,.1,.18]);}
      beam(g,[-1.22,1.6,0],[-1.65,.7,0],.055,M.cattle);rock(g,M.dark,-1.65,.63,0,[.11,.18,.10]);return{g,head};
    };
    for(const[i,x,z,a]of[[0,-23,-12,.3],[1,-15,-4,-.1],[2,16,-13,2.4],[3,23,-3,2.8],[4,-27,19,.1],[5,21,20,-1.6],[6,-1,-17,.4]])cattle(land,'Menoetes-cattle-'+i,[x,.07,z],a);
    const residents=moving(id,'menoetes-herd-and-keeper'),keeper=person(residents,'Menoetes-herdsman',[3,.13,13],1.9,M.robeDark,-.2,true);
    beam(keeper.arms[1],[.1,-.5,.15],[.1,1,.15],.038,M.wood);keeper.arms[0].rotation.z=.32;
    const a=cattle(residents,'Menoetes-grazing-cow-a',[-19,.07,-2],.4),b=cattle(residents,'Menoetes-grazing-cow-b',[10,.07,5],2.3);
    animations.push(t=>{keeper.head.rotation.y=Math.sin(t*.15)*.13;keeper.arms[0].rotation.z=.32+Math.sin(t*.23)*.06;a.head.rotation.z=-.26+Math.sin(t*.28)*.08;b.head.rotation.z=-.18+Math.sin(t*.31+1)*.09;});
    for(let i=0;i<38;i++){const x=-31+(i*17%61),z=-18+(i*23%43);for(let j=0;j<2;j++)beam(land,[x+j*.2,.09,z],[x+.2+j*.2,.55+j*.13,z+.1],.018,M.grain);}
    for(const[x,z,h]of[[-30,-27,10],[30,-25,12],[32,23,9]])tree(land,x,z,h);
    batch(land);
  }

  // HORN / IVORY: two related dream thresholds, separate from Odyssey 24.
  // The openings, materials and diverging paths make their paired identity
  // legible without adding an invented rule or test for the visitor.
  {
    const id='horn-ivory-gates',land=region(id);support(land,id,M.cut);
    const gates=landmark(land,'Odyssey-nineteen-paired-dream-gates');
    for(const[side,m,name]of[[-1,M.horn,'Gate-of-horn'],[1,M.ivory,'Gate-of-ivory']]){
      const x=side*16,g=landmark(gates,name,[x,0,-8]);gates.userData.regionId=id;
      for(const s of[-1,1]){
        box(g,5.0,.6,7,m,s*6,.35,0);mesh(g,G.taper,m,s*6,10.8,0,[2.0,20.3,2.7]);
        for(let j=0;j<4;j++)box(g,3.5,.3,5,m,s*6,4+j*4.5,0);
        if(side<0){
          const curve=[[s*6,19,0],[s*5.8,22,0],[s*4.4,25,0],[s*2.2,27,0],[s*.35,27.4,0]];
          for(let j=1;j<curve.length;j++)beam(g,curve[j-1],curve[j],1.2-j*.19,m);
        } else {
          box(g,17,3.8,6.2,m,0,23,0);box(g,16,.3,6.3,M.bone,0,25.1,0);
          for(let j=0;j<7;j++)box(g,.5,1.5,.2,M.gold,-6+j*2,23,-3.22);
        }
      }
      paving(land,[[0,.16,27],[side*8,.16,11],[x,.16,-3],[x,.16,-24]],4.2,side<0?M.horn:M.bone);
      for(let j=0;j<3;j++)box(land,10,.15,1.2,m,x,.14+j*.07,-14-j*2,-3.05);
    }
    const dreams=moving(id,'horn-ivory-passing-dreams');
    for(const[side,phase]of[[-1,0],[1,1.4]]){
      const veil=group('Dream-at-'+(side<0?'horn':'ivory'),dreams,[side*16,4.3,-6]);
      rock(veil,M.dream,0,1.5,0,[1.8,3.8,.32]);rock(veil,M.dream,1.3,.6,.1,[1.3,2.5,.25]);
      animations.push(t=>{veil.position.y=4.3+Math.sin(t*.18+phase)*.5;veil.rotation.y=Math.sin(t*.12+phase)*.12;});
    }
    for(const[i,x,z]of[[0,-6,17],[1,3,20],[2,18,3],[3,-18,5]])person(land,'Dream-gates-witness-'+i,[x,.13,z],1.66+i%2*.05,i%2?M.robeDark:M.robe,Math.PI);
    batch(land);
  }

  // WAYSTATION: explicitly fictional road infrastructure. Ordinary travellers,
  // a shelter, water and a lookout express life between the named stories.
  {
    const id='waystation',land=region(id);support(land,id,M.soil);
    paving(land,[[0,.16,26],[0,.16,2],[0,.16,-24]],5.2);
    // A two-centimetre rise keeps the crossing courses from sharing a top plane.
    paving(land,[[-30,.18,9],[0,.18,9],[30,.18,9]],4.5);
    const tower=landmark(land,'Waystation-stone-lookout',[-17,0,-10]);
    ashlar(tower,0,0,11,20,11);box(tower,14,.7,14,M.stone,0,20.4,0);
    for(const s of[-1,1]){box(tower,.9,3,13,M.cut,s*6.4,22.0,0);box(tower,13,3,.9,M.cut,0,22,s*6.4);}
    for(const x of[-5,0,5])for(const z of[-6.4,6.4])box(tower,2.2,1.4,1.1,M.stone,x,24.15,z);
    box(tower,3.2,5.3,.08,M.dark,0,2.7,5.56);box(tower,1.2,2.3,.08,M.dark,0,11,5.56);
    const shelter=landmark(land,'Waystation-open-travellers-shelter',[17,0,-8]);
    for(const x of[-8,8])for(const z of[-7,7])box(shelter,.7,8,.7,M.woodDark,x,4.1,z);
    for(const side of[-1,1]){const roof=box(shelter,10,.55,18,M.wood,side*4.6,9.15,0);roof.rotation.z=-side*.21;}
    box(shelter,19,.5,1,M.woodDark,0,8.1,7);box(shelter,19,.5,1,M.woodDark,0,8.1,-7);
    for(const z of[-4,4]){box(shelter,12,.35,1.6,M.wood,0,1.25,z);for(const x of[-4,4])box(shelter,.45,1.1,1.1,M.woodDark,x,.65,z);}
    const well=landmark(land,'Waystation-open-water-basin',[9,0,10]);
    for(const x of[-2.2,2.2])box(well,.5,1.2,4.4,M.stone,x,.65,0);for(const z of[-2.2,2.2])box(well,4.6,1.2,.5,M.stone,0,.65,z);box(well,3.9,.05,3.9,M.water,0,.87,0);
    const residents=moving(id,'waystation-traveller-and-banner'),traveller=person(residents,'Waystation-water-traveller',[9,.13,13],1.72,M.robe,.2);
    vessel(traveller.arms[0],-.10,-.64,.12,.22,M.bronze);traveller.arms[0].rotation.x=-.4;
    animations.push(t=>{traveller.arms[0].rotation.x=-.4+Math.sin(t*.24)*.12;traveller.head.rotation.x=Math.sin(t*.24)*.05;});
    beam(land,[-17,23.7,-10],[-17,26.5,-10],.07,M.woodDark);
    const banner=box(residents,2.8,1.3,.04,M.red,-15.6,25.4,-10);animations.push(t=>{banner.rotation.y=Math.sin(t*.6)*.09;});
    for(let i=0;i<9;i++)person(land,'Waystation-resident-'+i,[-7+(i%3)*5,.13,16+Math.floor(i/3)*2.4],1.6+i%3*.07,i%2?M.robeDark:M.robe,i*.67);
    for(const[x,z,h]of[[-29,18,8],[28,20,9]])tree(land,x,z,h);
    for(let i=0;i<4;i++)vessel(land,22+i%2*2,.13,-8+Math.floor(i/2)*2,.66,M.woodDark);
    batch(land);
  }

  function update(time,_delta=0,motion=true){
    if(disposed||!motion||!Number.isFinite(time))return;clock=Math.max(0,time);animations.forEach(fn=>fn(clock));root.updateMatrixWorld(true);
  }
  update(0);
  for(const[name,anchor]of Object.entries(anchors)){
    const actor=root.getObjectByName(name);anchor.position=actor.getWorldPosition(new THREE.Vector3()).toArray();
    if(!anchor.bounds){const b=new THREE.Box3().setFromObject(actor);anchor.bounds=[b.min.toArray(),b.max.toArray()];}
  }
  const stats=(()=>{
    let triangles=0,staticTriangles=0,staticMeshes=0,movingMeshes=0;
    root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;});
    staticRoot.traverse(o=>{if(o.isMesh){staticMeshes++;staticTriangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;}});
    motionRoots.forEach(g=>g.traverse(o=>{if(o.isMesh)movingMeshes++;}));
    return Object.freeze({regions:Object.keys(ROYAL_EXPANSION_VIEWS),triangles,staticTriangles,movingTriangles:triangles-staticTriangles,staticMeshes,movingMeshes,movingRoots:motionRoots.length,...counts});
  })();
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();animations.length=0;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
  return{root,staticRoot,motionRoots,occluders,stats,anchors,update,getInfo:()=>({...stats,clock,disposed}),dispose};
}
