import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MYTH_LAYOUTS } from './myth-episodes.js';

// Six authored tableaux share the caller's scene clock. No timer, renderer,
// loader, browser state or independent simulation lives in this module.
export function createMythScenes({ parent, webgl = true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('Myth scenes need a Three.js parent.');
  const root = new THREE.Group(); root.name = 'myths-of-the-underworld'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name = 'myth-stage-architecture'; root.add(staticRoot);
  const motionRoots = [], occluders = [], updates = [];
  const geometries = new Set(), materials = new Set();
  let disposed = false, lastElapsed = 0;
  const offsets = new Map();
  const cues = { plouton:[0,6,12], persephone:[0,15,26], orpheus:[0,5,12.5], sisyphus:[2.2,12.7,16.2], tantalus:[0,4,12], ixion:[0,5,10] };
  const animate = (id,fn) => updates.push({id,fn});
  const geometry = value => { geometries.add(value); return value; };
  const material = (color, metal = 0, transparent = false, opacity = 1) => {
    const value = webgl ? new THREE.MeshStandardMaterial({ color, roughness:0.84, metalness:metal, transparent, opacity }) : new THREE.MeshLambertMaterial({ color, transparent, opacity });
    materials.add(value); return value;
  };
  const M = {
    basalt:material('#1c1e1d'), shadow:material('#343832'), stone:material('#777567'),
    bone:material('#d5cbb6'), face:material('#c6bea9'), gold:material('#b19458',0.48),
    red:material('#ef4b32'), cloth:material('#41483f'), leaf:material('#69715c'),
    water:material('#495550',0.14), shade:material('#acb8ae',0,true,0.78),
  };
  const G = {
    box:geometry(new THREE.BoxGeometry(1,1,1)),
    cylinder:geometry(new THREE.CylinderGeometry(1,1,1,8)),
    robe:geometry(new THREE.CylinderGeometry(0.42,0.74,1,7)),
    cone:geometry(new THREE.ConeGeometry(1,1,7)),
    ico:geometry(new THREE.IcosahedronGeometry(1,0)),
    leaf:geometry(new THREE.OctahedronGeometry(1,0)),
  };
  function mesh(container,g,m,x=0,y=0,z=0,scale=[1,1,1]) {
    const object = new THREE.Mesh(g,m); object.position.set(x,y,z); object.scale.set(...scale);
    if(!webgl)object.renderOrder=container.userData.mythPainterOrder||0;
    object.castShadow = webgl; object.receiveShadow = webgl; container.add(object); return object;
  }
  const box = (p,w,h,d,m,x=0,y=0,z=0) => mesh(p,G.box,m,x,y,z,[w,h,d]);
  const floor = (p,w,h,d,m,x,y,z,order) => {
    const object=box(p,w,h,d,m,x,y,z);if(!webgl)object.renderOrder=order;return object;
  };
  const cylinder = (p,r,h,m,x=0,y=0,z=0) => mesh(p,G.cylinder,m,x,y,z,[r,h,r]);
  const orb = (p,r,m,x=0,y=0,z=0,scale=[1,1,1]) => mesh(p,G.ico,m,x,y,z,scale.map(n=>n*r));
  function segment(p,a,b,r,m) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), length = from.distanceTo(to);
    const object = cylinder(p,r,length,m); object.position.copy(from).add(to).multiplyScalar(0.5);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.sub(from).normalize()); return object;
  }
  function stage(id,painterOrder=0) {
    const group = new THREE.Group(); group.name = 'stage-'+id; group.position.set(...MYTH_LAYOUTS[id].position); group.userData.mythPainterOrder=painterOrder; staticRoot.add(group); return group;
  }
  function moving(id,suffix='') {
    const group = new THREE.Group(); group.name = 'myth-'+id+(suffix?'-'+suffix:'');
    group.position.set(...MYTH_LAYOUTS[id].position); group.userData.dynamic = true;
    root.add(group); motionRoots.push(group); return group;
  }
  function column(p,x,z,height=6,r=0.34) {
    box(p,r*3,0.3,r*3,M.stone,x,0.15,z);
    cylinder(p,r,height,M.bone,x,height/2+0.3,z);
    box(p,r*3,0.28,r*3,M.bone,x,height+0.3,z);
    box(p,r*3.5,0.18,r*3.5,M.gold,x,height+0.53,z);
  }
  function grain(p,x,y,z,scale=1) {
    segment(p,[x,y,z],[x,y+scale*1.3,z],scale*0.035,M.gold);
    for (const side of [-1,1]) for (let i=0;i<3;i++) {
      const seed = mesh(p,G.leaf,M.gold,x+side*scale*0.11,y+scale*(0.75+i*0.18),z,[scale*0.078,scale*0.18,scale*0.072]); seed.rotation.z=side*0.45;
    }
  }
  function pomegranate(p,x,y,z,r=0.45) {
    orb(p,r,M.red,x,y,z,[1,0.93,1]);
    for (let i=0;i<5;i++) {
      const angle=i*Math.PI*2/5;
      const petal=mesh(p,G.cone,M.gold,x+Math.cos(angle)*r*0.25,y+r*0.91,z+Math.sin(angle)*r*0.25,[r*0.16,r*0.35,r*0.16]); petal.rotation.z=Math.cos(angle)*0.3;
    }
  }
  function actor(container,{name,height=2.6,robe=M.cloth,beard=false,crown=false,seated=false,shade=false}={}) {
    const person = new THREE.Group(); person.name=name; container.add(person); person.scale.setScalar(height/3.15);
    const skin=shade?M.shade:M.face, dress=shade?M.shade:robe;
    if (seated) {
      box(person,1.12,0.42,1.22,dress,0,0.7,0.35);
      for(const side of [-1,1]) { box(person,0.31,0.83,0.35,dress,side*0.32,0.35,0.86);box(person,0.35,0.14,0.64,skin,side*0.32,0.03,1.05); }
    } else {
      mesh(person,G.robe,dress,0,0.65,0,[0.92,1.3,0.83]);
      for(const side of [-1,1]) box(person,0.23,0.17,0.47,skin,side*0.27,0.03,0.14);
    }
    const waist=new THREE.Group();waist.position.y=seated?1.05:1.25;person.add(waist);
    mesh(waist,G.robe,dress,0,0.5,0,[0.84,1.14,0.65]);
    box(waist,0.88,0.12,0.6,shade?M.shade:M.gold,0,0.16,0.01);
    // A broad mantle with an angular fall; its silhouette survives distant views.
    box(waist,1.13,0.25,0.64,dress,0,0.96,-0.05);
    const head=new THREE.Group();head.position.set(0,1.35,0);waist.add(head);
    orb(head,0.34,skin,0,0.08,0,[0.85,1.1,0.85]);
    orb(head,0.35,shade?M.shade:M.basalt,0,0.14,-0.14,[0.95,1.12,0.73]);
    box(head,0.11,0.19,0.14,skin,0,0.08,0.28);
    if(beard) { const beardMesh=mesh(head,G.cone,M.basalt,0,-0.24,0.15,[0.3,0.55,0.23]);beardMesh.rotation.z=Math.PI; }
    if(crown) {
      cylinder(head,0.32,0.1,M.gold,0,0.42,0);
      for(let i=0;i<5;i++) {const angle=i*Math.PI*2/5;box(head,0.09,0.3,0.09,M.gold,Math.cos(angle)*0.27,0.6,Math.sin(angle)*0.27);}
    }
    const arms=[];
    for(const side of [-1,1]) {
      const arm=new THREE.Group();arm.position.set(side*0.55,0.94,0);waist.add(arm);
      cylinder(arm,0.15,0.8,dress,0,-0.35,0);orb(arm,0.16,skin,0,-0.85,0.025);arms.push(arm);
    }
    return {root:person,waist,head,leftArm:arms[0],rightArm:arms[1]};
  }
  function throne(p,x) {
    // The foundation's front riser lies behind the approach stairs. Its wide
    // triangles must not repaint those nearer treads in the vector renderer.
    floor(p,4.3,0.42,4.2,M.stone,x,0.8,0,.35);
    // Its buried bottom previously crossed the foundation's top by .11.
    // Trim that hidden portion; the exposed pedestal still ends at y=3.
    box(p,3.8,1.99,3.4,M.basalt,x,2.005,-0.05);
    box(p,4.0,0.35,3.6,M.gold,x,3.15,0);
    box(p,4.05,6.5,0.75,M.basalt,x,6,-1.62);
    box(p,4.4,0.34,1.0,M.gold,x,9.2,-1.62);
    for(const side of [-1,1]) {
      box(p,0.25,6.7,0.9,M.gold,x+side*1.95,6,-1.6);
      box(p,0.45,1.8,2.7,M.basalt,x+side*2.02,3.4,0.35);
      box(p,0.64,0.22,2.9,M.gold,x+side*2.02,4.35,0.35);
    }
    for(let i=0;i<3;i++) {
      const top=1.04-i*.28,bottom=i===2?.44:top-.28;
      // The lowest tread is .04 above the court. Its former .20 bottom was
      // hidden inside that .44 floor and painted a false vertical slice.
      box(p,5.4+i*1.25,top-bottom,1.25,M.stone,x,(top+bottom)/2,3.1+i*.75);
    }
    box(p,3.7,0.32,1.7,M.basalt,x,2.05,2.8);
  }
  function horn(p) {
    // Tapered bent horn, broad open mouth facing the court.
    const points=[[0,0,0],[0.2,0.3,0],[0.6,0.48,0.12],[1.05,0.38,0.33],[1.35,0.08,0.57]], radii=[0.03,0.12,0.21,0.33,0.5];
    const positions=[],sides=7;
    for(let ring=0;ring<points.length-1;ring++) for(let side=0;side<sides;side++) {
      const v=(r,s)=>[points[r][0]+Math.cos(s/sides*Math.PI*2)*radii[r]*0.5,points[r][1]+Math.sin(s/sides*Math.PI*2)*radii[r],points[r][2]+radii[r]*Math.cos(s/sides*Math.PI*2)];
      const a=v(ring,side),b=v(ring,side+1),c=v(ring+1,side),d=v(ring+1,side+1);positions.push(...a,...b,...c,...b,...d,...c);
    }
    const g=geometry(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();mesh(p,g,M.gold);
    for(let i=0;i<6;i++) grain(p,1.3+Math.cos(i)*0.21,0.15,0.58+Math.sin(i)*0.2,0.45);
    pomegranate(p,1.3,0.3,0.74,0.17);
  }

  // THE SOVEREIGNS — the two figures and the abundance motif belong together.
  {
    // Painter layers follow physical support: the host palace is order 0,
    // then these three nested floor levels, then their furniture. Negative
    // orders would let the host court repaint the raised myth stage in SVG.
    // The base ends at the host court, local y=0, rather than extending .30
    // through it. Its visible top/rim and all triangle counts stay unchanged.
    // WebGL retains normal depth testing and the default draw order.
    const s=stage('plouton',.4);floor(s,26,0.2,18,M.basalt,0,0.1,1,.1);
    floor(s,24,0.17,16,M.bone,0,0.27,1,.2);floor(s,23.6,0.08,15.6,M.shadow,0,0.4,1,.3);
    for(const x of [-6,6]) throne(s,x);
    for(const side of [-1,1]) for(let i=0;i<4;i++) grain(s,side*(9.5+i*0.55),0.5,4.7+(i%2)*0.8,1.1);
    const figures=moving('plouton','sovereigns');
    // The hips sit above the seat surface; the feet meet the raised footrests.
    const hades=actor(figures,{name:'Hades-Plouton',height:7.3,robe:M.basalt,beard:true,crown:true,seated:true});hades.root.position.set(-6,2.25,0.6);
    const queen=actor(figures,{name:'Persephone-enthroned',height:7.0,robe:M.bone,crown:true,seated:true});queen.root.position.set(6,2.3,0.6);
    hades.leftArm.rotation.z=-0.56;hades.leftArm.rotation.x=-0.7;hades.rightArm.rotation.x=-0.3;
    const abundance=new THREE.Group();abundance.name='Hades-cornucopia';abundance.position.set(-0.25,-0.85,0.12);abundance.rotation.y=-Math.PI+0.35;abundance.scale.setScalar(0.8);hades.leftArm.add(abundance);horn(abundance);
    const sceptre=new THREE.Group();hades.rightArm.add(sceptre);sceptre.position.set(0,-0.6,0.12);
    cylinder(sceptre,0.05,2.6,M.gold,0,0.8,0);orb(sceptre,0.14,M.gold,0,2.2,0,[1,0.8,1.5]);
    box(sceptre,0.54,0.055,0.17,M.gold,0,2.2,0);mesh(sceptre,G.cone,M.gold,0,2.23,0.19,[0.07,0.13,0.07]).rotation.x=Math.PI/2;
    queen.leftArm.rotation.x=-0.8;queen.rightArm.rotation.x=-0.6; pomegranate(queen.leftArm,0,-0.82,0.23,0.23);grain(queen.rightArm,0,-0.7,0.2,0.8);
    animate('plouton',time=>{hades.head.rotation.y=Math.sin(time*0.19)*0.08;hades.leftArm.rotation.z=-0.56+Math.sin(time*0.32)*0.04;queen.head.rotation.y=-0.12+Math.sin(time*0.22+1)*0.07;queen.rightArm.rotation.x=-0.6+Math.sin(time*0.26)*0.06;});
  }
  // PERSEPHONE — the return is represented by a passage and a changing garden.
  {
    const s=stage('persephone',.3);floor(s,27,0.7,23,M.basalt,0,-0.2,0,.1);floor(s,25,0.16,21,M.stone,0,0.24,0,.2);
    box(s,2.8,1.05,2.8,M.basalt,0,0.85,1.5);box(s,3.1,0.18,3.1,M.gold,0,1.47,1.5);pomegranate(s,0,2.2,1.5,0.7);
    for(const x of [-10,10]) for(const z of [-8,0,8]) column(s,x,z,5.4,0.27);
    box(s,22,0.65,1.3,M.bone,0,6.3,-8);box(s,22,0.14,1.4,M.gold,0,6.7,-8);
    for(const x of [-2.4,2.4]) box(s,1.2,8.4,1.5,M.basalt,x,4.55,-8);
    box(s,6,1.0,1.7,M.bone,0,8.7,-8);
    const leaves=moving('persephone','garden-cycle'), leafGroups=[];
    for(const tx of [-6.5,6.5]) {
      segment(s,[tx,0.3,-3],[tx+0.5,5,-4],0.28,M.shadow);
      for(let b=0;b<4;b++) {
        const angle=b*1.55,tip=[tx+Math.cos(angle)*2.6,5.4+(b%2)*1.3,-4+Math.sin(angle)*2.4];
        segment(s,[tx+0.5,4.1,-4],tip,0.13,M.shadow);
        const foliage=new THREE.Group();foliage.position.set(...tip);leaves.add(foliage);
        mesh(foliage,G.leaf,M.leaf,0,0,0,[1.55,0.6,1.1]);pomegranate(foliage,0.45,-0.5,0.2,0.31);leafGroups.push(foliage);
      }
    }
    for(const x of [-7,-5,-3,3,5,7]) for(const z of [5,7]) grain(s,x,0.35,z,1.2);
    const figures=moving('persephone','return');const queen=actor(figures,{name:'Persephone-returning',height:3.5,robe:M.bone,crown:true});queen.root.position.set(3.6,0.4,1);pomegranate(queen.leftArm,0,-0.9,0.16,0.2);queen.leftArm.rotation.x=-0.7;
    animate('persephone',time=>{
      const growth=0.15+0.85*(0.5+0.5*Math.sin(time*0.24));leafGroups.forEach((g,i)=>{g.scale.setScalar(growth);g.rotation.z=Math.sin(time*0.35+i)*0.045;});
      const travel=0.5-0.5*Math.cos(time*0.24);queen.root.position.z=2.3-travel*6.2;queen.root.rotation.y=Math.sin(time*0.24)>=0?Math.PI:0;queen.waist.rotation.z=Math.sin(time*1.4)*0.025;queen.rightArm.rotation.x=Math.sin(time*1.4)*0.18;
    });
  }
  // ORPHEUS — a readable path, the lyre, and two figures with a fragile distance.
  {
    const s=stage('orpheus');box(s,33,0.55,13,M.basalt,0,-0.06,0);box(s,31,0.12,5.6,M.stone,0,0.28,0);
    for(const x of [-14,-7,0,7,14]) column(s,x,-4.9,6.3,0.3);
    box(s,31,0.65,1.5,M.bone,0,7.05,-4.9);box(s,31,0.12,1.6,M.gold,0,7.45,-4.9);
    for(const x of [-14,14]) {box(s,0.6,6.8,1.2,M.basalt,x,3.7,2.3);box(s,0.17,6.8,1.28,M.gold,x,3.7,2.3);}
    for(let i=0;i<12;i++) box(s,1.4,0.05,3.3,M.bone,-14+i*2.5,0.37,0);
    const figures=moving('orpheus','last-glance');const singer=actor(figures,{name:'Orpheus',height:2.65,robe:M.bone});const beloved=actor(figures,{name:'Eurydice',height:2.5,shade:true});
    const lyre=new THREE.Group();lyre.position.set(-0.05,-0.58,0.3);singer.leftArm.add(lyre);singer.leftArm.rotation.x=-0.65;
    box(lyre,0.65,0.18,0.2,M.gold,0,-0.15,0);for(const x of [-0.3,0.3]) {box(lyre,0.08,0.83,0.1,M.gold,x,0.3,0);}
    box(lyre,0.8,0.1,0.14,M.gold,0,0.73,0);for(let i=0;i<5;i++) box(lyre,0.016,0.8,0.018,M.bone,-0.22+i*0.11,0.28,0);
    const singerMaterials=new Map();singer.root.traverse(object=>{if(!object.isMesh)return;if(!singerMaterials.has(object.material)){const m=object.material.clone();m.transparent=true;materials.add(m);singerMaterials.set(object.material,m);}object.material=singerMaterials.get(object.material);});
    animate('orpheus',time=>{
      const phase=((time+4)%22)/22, walk=Math.min(1,phase/0.68), x=-10+walk*20;
      singer.root.position.set(x,0.42,0);singer.root.rotation.y=Math.PI/2;singer.waist.rotation.z=Math.sin(time*1.7)*0.025;
      singer.rightArm.rotation.x=-0.75+Math.sin(time*2.8)*0.16;singer.head.rotation.y=phase<0.68?0:-Math.min(1,(phase-0.68)/0.12)*Math.PI*0.82;
      beloved.root.position.set(x-4.2,0.43,0.25);beloved.root.rotation.y=Math.PI/2;
      const visible=phase<0.73?1:Math.max(0,1-(phase-0.73)/0.16);M.shade.opacity=0.78*Math.min(visible,phase/0.06);beloved.root.visible=phase<0.9;
      const singerVisibility=Math.min(1,phase/0.06,Math.max(0,(1-phase)/0.09));singerMaterials.forEach(m=>{m.opacity=singerVisibility;});singer.root.visible=singerVisibility>0.001;
    });
  }
  // SISYPHUS — the boulder climbs with the body, then rolls back independently.
  {
    const s=stage('sisyphus');box(s,22,0.5,20,M.basalt,0,-0.06,0);
    const points=[[-9,0.3,-5],[-9,0.3,5],[9,7.3,-5],[9,7.3,5],[9,0.3,-5],[9,0.3,5]],vertices=[];
    for(const [a,b,c] of [[0,1,2],[1,3,2],[0,2,4],[1,5,3],[2,3,4],[3,5,4],[0,4,1],[1,4,5]])vertices.push(...points[a],...points[b],...points[c]);
    const wedge=geometry(new THREE.BufferGeometry());wedge.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));wedge.computeVertexNormals();mesh(s,wedge,M.stone);
    for(let i=0;i<7;i++) {const x=-8+i*2.65;const seam=box(s,0.12,0.07,9.8,M.gold,x,0.3+(x+9)/18*7+0.05,0);seam.rotation.z=Math.atan(7/18);}
    const figures=moving('sisyphus','ascent');const boulder=orb(figures,2.05,M.bone,0,0,0,[1.07,1,0.93]);boulder.name='sisyphus-boulder';const laborer=actor(figures,{name:'Sisyphus',height:2.7,robe:M.shadow});laborer.root.rotation.y=Math.PI/2;laborer.waist.rotation.x=0.4;laborer.leftArm.rotation.x=-1.5;laborer.rightArm.rotation.x=-1.5;
    const ease=t=>t*t*(3-2*t);
    animate('sisyphus',time=>{
      const p=(time%18)/18;
      const progress=p<0.72?ease(p/0.72):p<0.94?1-ease((p-0.72)/0.22):0;
      const x=-6.4+12.8*progress;boulder.position.set(x,0.3+(x+9)/18*7+1.96,0);boulder.rotation.z=-x/2.05;
      const walk=p<0.72?progress:p<0.8?1:1-ease(Math.min(1,(p-0.8)/0.14));const actorX=-8.4+12.8*walk;
      laborer.root.position.set(actorX,0.32+(actorX+9)/18*7,0);laborer.root.rotation.y=p<0.8?Math.PI/2:-Math.PI/2;laborer.waist.rotation.x=p<0.72?0.4+Math.sin(time*2.4)*0.035:0.12;
      laborer.leftArm.rotation.x=laborer.rightArm.rotation.x=p<0.72?-1.5:-0.3;
    });
  }
  // TANTALUS — desire and withdrawal are timed together, not a decorative bob.
  {
    const s=stage('tantalus');cylinder(s,9.7,0.5,M.basalt,0,0.05,0);cylinder(s,8.5,0.1,M.stone,0,0.32,0);
    const rimGeometry=geometry(new THREE.TorusGeometry(8.7,0.24,4,28));const rim=mesh(s,rimGeometry,M.bone,0,0.5,0);rim.rotation.x=Math.PI/2;
    segment(s,[-4,0.35,-4],[-4,5.4,-4],0.35,M.shadow);segment(s,[-4,3,-4],[-6.5,6,-4.5],0.2,M.shadow);
    const water=moving('tantalus','retreating-water');const pool=cylinder(water,6.8,0.06,M.water,0,1.2,0);pool.castShadow=false;
    const branch=moving('tantalus','withdrawing-fruit');const limb=new THREE.Group();limb.position.set(-4,5.2,-4);branch.add(limb);
    segment(limb,[0,0,0],[4,0.3,3.8],0.18,M.shadow);segment(limb,[1.5,0.12,1.7],[5.7,1.2,1.8],0.1,M.shadow);
    for(let i=0;i<5;i++) {
      const x=2.3+(i%3)*1.2,z=1.9+Math.floor(i/3)*1.8;mesh(limb,G.leaf,M.leaf,x,0.5,z,[1.25,0.36,0.8]);pomegranate(limb,x,0.05,z,0.4);
    }
    const figures=moving('tantalus','reach');const figure=actor(figures,{name:'Tantalus',height:3.1,robe:M.bone,beard:true});figure.root.position.set(0,0.4,0);figure.root.rotation.y=Math.PI;
    animate('tantalus',time=>{
      const p=(time%16)/16,drink=Math.max(0,Math.sin(p*Math.PI*2)),reach=Math.max(0,-Math.sin(p*Math.PI*2));
      figure.waist.rotation.x=drink*0.85;figure.leftArm.rotation.x=-0.4-drink*0.8;figure.rightArm.rotation.x=-0.4-reach*2.0;
      pool.scale.x=pool.scale.z=6.8*(1-drink*0.72);pool.position.y=1.2-drink*0.78;
      limb.rotation.z=reach*0.36;limb.rotation.x=-reach*0.22;
    });
  }
  // IXION — the figure and wheel are one articulated tableau, without gore.
  {
    const s=stage('ixion');box(s,18,0.6,18,M.basalt,0,0,0);box(s,16,0.15,16,M.stone,0,0.38,0);
    for(const x of [-6.8,6.8]) {box(s,1.8,11,2.0,M.basalt,x,5.8,-0.6);box(s,2.2,0.4,2.4,M.gold,x,11.4,-0.6);}
    box(s,15,0.6,1.6,M.bone,0,11.7,-0.6);
    const assembly=moving('ixion','wheel');const wheel=new THREE.Group();wheel.position.set(0,6.3,0);assembly.add(wheel);wheel.name='ixion-wheel';
    mesh(wheel,geometry(new THREE.TorusGeometry(4.9,0.27,4,28)),M.gold);
    mesh(wheel,geometry(new THREE.TorusGeometry(4.55,0.08,3,28)),M.red);
    for(let i=0;i<8;i++) {const a=i*Math.PI/4;segment(wheel,[0,0,0],[Math.cos(a)*4.8,Math.sin(a)*4.8,0],0.12,M.shadow);}
    const figure=actor(wheel,{name:'Ixion',height:3.2,robe:M.bone,beard:true});figure.root.position.set(0,-1.7,0.3);figure.leftArm.rotation.z=-1.25;figure.rightArm.rotation.z=1.25;
    for(const side of [-1,1]) {segment(wheel,[side*1.1,0.55,0.4],[side*3.5,3.4,0.1],0.04,M.gold);segment(wheel,[side*0.35,-1.55,0.4],[side*3.4,-3.5,0.1],0.04,M.gold);}
    animate('ixion',time=>{wheel.rotation.z=-time*0.17;});
  }

  // Batch each stage separately: a single world-wide merged occluder would make
  // vector-motion visibility tests expensive and hide unrelated tableaux.
  for(const stageRoot of [...staticRoot.children]) {
    stageRoot.updateMatrixWorld(true);const inverse=stageRoot.matrixWorld.clone().invert(),buckets=new Map(),originals=[];
    stageRoot.traverse(object=>{
      if(!object.isMesh)return;let g=object.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld));
      if(g.index){const flat=g.toNonIndexed();g.dispose();g=flat;}
      for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name);
      if(!g.getAttribute('normal'))g.computeVertexNormals();
      // Keep each physical floor layer separate from equal-material props;
      // merging by material alone would silently erase its painter order.
      const key=object.material.uuid+':'+object.renderOrder;
      if(!buckets.has(key))buckets.set(key,{material:object.material,order:object.renderOrder,parts:[]});
      buckets.get(key).parts.push(g);originals.push(object);
    });
    originals.forEach(object=>object.removeFromParent());
    for(const {material:m,order,parts} of buckets.values()){const combined=geometry(mergeGeometries(parts,false));parts.forEach(g=>g.dispose());if(combined)mesh(stageRoot,combined,m).renderOrder=order;}
    occluders.push(stageRoot);
  }
  function update(elapsed=0) {
    if(disposed)return;lastElapsed=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    updates.forEach(({id,fn})=>fn(Math.max(0,lastElapsed+(offsets.get(id)||0))));
  }
  function seek(id,index=0) {
    if(disposed||!cues[id])return false;
    const selected=Math.max(0,Math.min(2,Math.trunc(Number(index)||0)));
    offsets.set(id,cues[id][selected]-lastElapsed);update(lastElapsed);return true;
  }
  function getInfo() {
    let triangles=0,meshes=0;root.traverse(object=>{if(object.isMesh){meshes++;triangles+=(object.geometry.index?.count||object.geometry.getAttribute('position').count)/3;}});
    return {tableaux:6,movingRoots:motionRoots.length,meshes,triangles,disposed};
  }
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();geometries.forEach(g=>g?.dispose());materials.forEach(m=>m.dispose());updates.length=0;}
  update(0);
  return {root,staticRoot,motionRoots,occluders,update,seek,getInfo,dispose};
}
