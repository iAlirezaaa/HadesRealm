import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ERINYES_SERPENT_RADIUS, erinyesSerpentPoints } from './erinyes-serpent-layout.mjs';
import { PSYCHE_COFFER_LOCK } from './psyche-coffer-lock.mjs';
import { PHASE_FIVE_REGIONS } from './phase-five-layout.js';
import { TITYOS_BODY_LAYOUT } from './tityos-body-layout.mjs';
import { tityosThighLayout } from './tityos-thigh-layout.mjs';
import { tityosShinLayout } from './tityos-shin-layout.mjs';
import { tityosWristLayout } from './tityos-wrist-layout.mjs';
import { ascentStairLayout } from './ascent-stair-layout.js';
import { erinyesStairLayout } from './erinyes-stair-layout.js';
import { danaidVesselWall } from './danaid-vessel-wall.js';
import { danaidDrainLayout } from './danaid-drain-layout.js';
import { CISTERN_PLINTH, CISTERN_WATER } from './danaid-cistern-layout.mjs';
import { pouringMouthGeometry, POUR_LIP, POUR_CLEARANCE, POUR_MID_Y } from './danaid-pouring-mouth.mjs';
import { pulseTubePositions } from './danaid-flow-pulse.mjs';
import { ascentLyreStrings } from './orpheus-lyre-strings.mjs';
import { orpheusLyreGripDirection } from './orpheus-lyre-grip.mjs';
import { heraclesClubGripDirection } from './heracles-club-grip.mjs';
import { ODYSSEUS_SWORD, odysseusSwordHandDirection } from './odysseus-sword-grip.js';
import { DANAID_VESSEL_POSE, danaidSupportingHandDirection } from './danaid-vessel-grip.js';
import { STORY_EXPANSION_FOOTPRINTS, STORY_EXPANSION_VIEWS } from './story-expansion-cameras.js';
export { STORY_EXPANSION_VIEWS } from './story-expansion-cameras.js';

// Eight individually staged passages. Poses, architecture and proximity are
// authored interpretations; the sourcebook keeps their distinct traditions.
export function createStoryExpansionEnvironments({parent,webgl=true}={}) {
  if(!parent?.isObject3D) throw new TypeError('Story expansion needs a Three.js parent.');
  const root=new THREE.Group();root.name='story-expansion-environments';parent.add(root);
  const staticRoot=new THREE.Group();staticRoot.name='story-expansion-static';root.add(staticRoot);
  const motionRoots=[],occluders=[],animations=[],geometries=new Set(),materials=new Set(),anchors={};
  const counts={landforms:0,namedCharacters:0,authoredResidents:0,vultures:0,representativeDanaids:0,trees:0};
  let disposed=false,clock=0;
  const own=g=>{geometries.add(g);return g;};
  // Closed solids and the outward-wound land surfaces need only their front
  // faces. SVG has no depth buffer: drawing hidden undersides can put a dark
  // diagonal across paving or cover the furniture above a raised court.
  const material=(color,extra={})=>{const options={color,side:THREE.FrontSide,...extra};const m=webgl?new THREE.MeshStandardMaterial({roughness:.94,flatShading:true,...options}):new THREE.MeshLambertMaterial(options);materials.add(m);return m;};
  const M={rock:material('#33332f'),dark:material('#191b1b'),cut:material('#5d5b50'),stone:material('#8d8774'),bone:material('#c8bdA5'),ivory:material('#e0d5bd'),earth:material('#66664d'),grass:material('#777b58'),leaf:material('#64694f'),bark:material('#545344'),robe:material('#a29e8d'),pale:material('#c2bba6'),red:material('#984b39'),ember:material('#ef4b32'),gold:material('#b89d60'),bronze:material('#87744f'),water:material('#536e68'),glint:material('#b0c2ac'),night:material('#3c3b40'),feather:material('#4b4942')};
  const G={box:own(new THREE.BoxGeometry()),cylinder:own(new THREE.CylinderGeometry(1,1,1,8)),taper:own(new THREE.CylinderGeometry(.7,1,1,8)),robe:own(new THREE.CylinderGeometry(.36,.67,1,7)),rock:own(new THREE.IcosahedronGeometry(1,0)),head:own(new THREE.OctahedronGeometry(1,0))};
  const group=(name,p=staticRoot,position=[0,0,0])=>{const g=new THREE.Group();g.name=name;g.position.set(...position);p.add(g);return g;};
  const mesh=(p,g,m,x=0,y=0,z=0,scale=[1,1,1],order=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(...scale);o.renderOrder=order;o.userData.preserveRenderOrder=true;o.castShadow=o.receiveShadow=webgl;p.add(o);return o;};
  const box=(p,w,h,d,m,x=0,y=0,z=0,order=0)=>mesh(p,G.box,m,x,y,z,[w,h,d],order);
  const cylinder=(p,r,h,m,x=0,y=0,z=0,order=0)=>mesh(p,G.cylinder,m,x,y,z,[r,h,r],order);
  const rock=(p,m,x,y,z,scale,order=0)=>mesh(p,G.rock,m,x,y,z,scale,order);
  function beam(p,a,b,r,m,order=0) {const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const o=mesh(p,G.cylinder,m,0,0,0,[r,d.length(),r],order);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
  function tube(p,points,r,m,order=0){const g=own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v))),Math.max(8,points.length*3),r,4,false));return mesh(p,g,m,0,0,0,[1,1,1],order);}
  function polygon(p,outline,y,m,order=-3.4){const shape=new THREE.Shape();outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const g=own(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2));return mesh(p,g,m,0,y,0,[1,1,1],order);}
  const mark=(p,name,position=[0,0,0],kind='landmark')=>{const g=group(name,p,position);anchors[name]={regionId:p.userData.regionId,kind};return g;};
  function region(id,floorMaterial=M.cut){const p=PHASE_FIVE_REGIONS[id],f=STORY_EXPANSION_FOOTPRINTS[id],g=group('story-region-'+id,staticRoot,[p.x,p.y,p.z]);g.userData.regionId=id;counts.landforms++;polygon(g,f.outline,f.top,floorMaterial);const v=[],bottom=f.base-p.y-.1;for(let i=0;i<f.outline.length;i++){const a=f.outline[i],b=f.outline[(i+1)%f.outline.length];v.push(a[0],f.top,a[1],b[0],f.top,b[1],a[0],bottom,a[1],b[0],f.top,b[1],b[0],bottom,b[1],a[0],bottom,a[1]);}const geo=own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();mesh(g,geo,M.rock,0,0,0,[1,1,1],-5.3);return g;}
  function moving(id,name){const p=PHASE_FIVE_REGIONS[id],g=group(name,root,[p.x,p.y,p.z]);g.userData.dynamic=true;g.userData.regionId=id;motionRoots.push(g);return g;}
  // Union the two overlapping, equal-height end stones at a bend. Retain
  // their original footprint (including the outer corner and existing gaps),
  // but remove the interior faces and duplicate coplanar top/bottom surfaces.
  function joinPavingCorner(a,b){
    const eps=1e-8,cross=(u,v)=>u[0]*v[1]-u[1]*v[0],sub=(u,v)=>[u[0]-v[0],u[1]-v[1]];
    const at=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
    const same=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<eps;
    const inside=(p,poly)=>poly.every((v,i)=>cross(sub(poly[(i+1)%poly.length],v),sub(p,v))>eps);
    const edges=[];let crossings=0;
    for(const [poly,other] of [[a,b],[b,a]])for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],d=sub(q,p),ts=[0,1];
      for(let j=0;j<other.length;j++){
        const v=other[j],w=other[(j+1)%other.length],e=sub(w,v),det=cross(d,e);
        if(Math.abs(det)<eps)continue;
        const t=cross(sub(v,p),e)/det,u=cross(sub(v,p),d)/det;
        if(t>eps&&t<1-eps&&u>eps&&u<1-eps){ts.push(t);crossings++;}
      }
      ts.sort((x,y)=>x-y);
      for(let j=1;j<ts.length;j++)if(!inside(at(p,q,(ts[j-1]+ts[j])/2),other))edges.push([at(p,q,ts[j-1]),at(p,q,ts[j])]);
    }
    // Authored straight runs and disjoint turns keep their original boxes.
    if(!crossings)return null;
    const first=edges.shift(),outline=[first[0],first[1]];
    while(!same(outline[0],outline.at(-1))){
      const i=edges.findIndex(e=>same(e[0],outline.at(-1)));
      if(i<0)throw new Error('Unclosed paving corner');
      outline.push(edges.splice(i,1)[0][1]);
    }
    if(edges.length)throw new Error('Disconnected paving corner');
    outline.pop();return outline;
  }
  const pavingHalfHeight=.045;
  function paving(p,points,width=4,m=M.stone,supportY=null){
    const slabs=[];
    for(let i=1;i<points.length;i++){
      const a=new THREE.Vector3(...points[i-1]),b=new THREE.Vector3(...points[i]),d=b.clone().sub(a),n=Math.ceil(d.length()/2.3),angle=Math.atan2(d.x,d.z),length=d.length()/n*.93;
      for(let j=0;j<n;j++){
        const v=a.clone().lerp(b,(j+.5)/n),top=v.y+pavingHalfHeight,bottom=supportY===null?v.y-pavingHalfHeight:Math.min(v.y-pavingHalfHeight,supportY-.01);
        const outline=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[
          v.x+x*width/2*Math.cos(angle)+z*length/2*Math.sin(angle),
          v.z-x*width/2*Math.sin(angle)+z*length/2*Math.cos(angle)
        ]);
        slabs.push({v,top,bottom,angle,length,outline,segment:i});
      }
    }
    for(let i=0;i<slabs.length;i++){
      const a=slabs[i],b=slabs[i+1];
      const outline=b&&a.segment!==b.segment&&Math.abs(a.top-b.top)<1e-8&&Math.abs(a.bottom-b.bottom)<1e-8?joinPavingCorner(a.outline,b.outline):null;
      if(outline){
        const shape=new THREE.Shape();outline.forEach(([x,z],j)=>j?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
        const g=own(new THREE.ExtrudeGeometry(shape,{depth:a.top-a.bottom,bevelEnabled:false,steps:1}).rotateX(-Math.PI/2));
        mesh(p,g,m,0,a.bottom,0,[1,1,1],-3.1);i++;
      }else{
        const o=box(p,width,a.top-a.bottom,a.length,m,a.v.x,(a.top+a.bottom)/2,a.v.z,-3.1);o.rotation.y=a.angle;
      }
    }
  }
  function pillar(p,x,z,height=12,r=.8,y=.05,baseBottom=y){const baseTop=y+.35;cylinder(p,r*1.5,baseTop-baseBottom,M.cut,x,(baseTop+baseBottom)/2,z);mesh(p,G.taper,M.stone,x,y+.35+height/2,z,[r,height,r]);box(p,r*2.5,.5,r*2.5,M.bone,x,y+height+.6,z);for(let j=0;j<5;j++){
    const bandY=y+.8+j*(height-1)/4,front=r*.78+.03;
    // The shaft tapers from r to .7r. Carry each band's rear into its
    // narrowest section (at the upper edge), preserving the visible front.
    const radiusAtUpper=r*(1-.3*(bandY+.035-y-.35)/height);
    const rear=Math.min(r*.78-.03,radiusAtUpper-.025);
    box(p,r*1.8,.07,front-rear,M.cut,x,bandY,z+(front+rear)/2);
  }}
  function urn(p,x,y,z,scale=1,m=M.bronze,supportY=y,pouring=false){const g=group('vessel',p,[x,y,z]);g.scale.setScalar(scale);const baseBottom=(supportY-y)/scale;cylinder(g,.22,.1-baseBottom,M.cut,0,(.1+baseBottom)/2);mesh(g,G.taper,m,0,.4,0,[.36,.68,.36]);if(pouring){
    const {neck,rim}=pouringMouthGeometry();
    for(const [vertices,material,name] of [[neck,m,'pouring-neck'],[rim,M.bone,'pouring-rim']]){
      const geo=own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();mesh(g,geo,material).name=name;
    }
  }else{cylinder(g,.19,.25,m,0,.84);cylinder(g,.27,.09,M.bone,0,1);}for(const s of[-1,1])tube(g,[[s*.23,.76,0],[s*.45,.7,0],[s*.46,.39,0],[s*.27,.34,0]],.045,m);return g;}
  // A seated thigh reaches the chair's front edge; the lower legs are outside
  // the cushion and the feet can make actual contact with its low plinth.
  function person(p,name,[x,y,z],height=1.7,m=M.robe,facing=0,named=false,seated=false){counts[named?'namedCharacters':'authoredResidents']++;const a=mark(p,name,[x,y,z],named?'named-character':'resident');a.scale.setScalar(height/1.7);a.rotation.y=facing;const body=group(name+'-body',a);mesh(body,G.robe,m,0,seated?.85:.60,0,[.50,seated?.70:1.13,.43]);box(body,.62,.25,.38,m,0,seated?1.17:1.12,0);const head=group(name+'-head',a,[0,seated?1.52:1.46,0]);mesh(head,G.head,M.bone,0,0,0,[.20,.245,.19]);box(head,.055,.10,.08,M.bone,0,-.015,.18);rock(head,m,0,.085,-.055,[.22,.21,.20]);for(const s of[-1,1]){if(seated){beam(a,[s*.18,.62,0],[s*.18,.62,.90],.12,m);beam(a,[s*.18,.62,.90],[s*.18,.08,.90],.10,m);box(a,.18,.13,.31,M.rock,s*.18,.054,.94).name=name+'-foot-'+s;}else{box(a,.16,.12,.29,M.rock,s*.14,.06,.08);}}const arms=[-1,1].map(s=>{const arm=group(name+'-arm-'+s,a,[s*.3,seated?1.14:1.11,0]);beam(arm,[0,0,0],[s*.07,-.45,.07],.075,m);rock(arm,M.bone,s*.07,-.49,.08,[.075,.10,.075]);return arm;});anchors[name].height=height;return{actor:a,body,head,arms};}
  function tree(p,x,z,h=10,floor=.1){counts.trees++;beam(p,[x,floor,z],[x,h*.9,z],.3,M.bark);for(let i=0;i<4;i++)rock(p,i%2?M.leaf:M.grass,x,yTree(h,i),z,[h*(.19-i*.025),h*.27,h*(.16-i*.02)]);}
  const yTree=(h,i)=>h*(.34+i*.18);
  // The meadow's authored convex, CCW footprint contains its local origin.
  // Only edge clumps move inward; retain the seeded layout and reserve
  // enough space for both leaning blades and their finite radii.
  function insetMeadowRoot(x,z,outline,margin=.5){
    let scale=1;
    for(let i=0;i<outline.length;i++){
      const [ax,az]=outline[i],[bx,bz]=outline[(i+1)%outline.length];
      const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
      const atOrigin=(dz*ax-dx*az)/len,toward=(dx*z-dz*x)/len;
      if(toward<0)scale=Math.min(scale,(atOrigin-margin)/-toward);
    }
    return [x*scale,z*scale];
  }
  function torch(p,x,y,z,supportY=y){beam(p,[x,supportY,z],[x,y+2.2,z],.12,M.bronze);rock(p,M.ember,x,y+2.5,z,[.25,.5,.22]);}
  function batch(container){container.updateWorldMatrix(true,true);container.traverse(o=>{if(anchors[o.name]){const b=new THREE.Box3().setFromObject(o);if(!b.isEmpty())anchors[o.name].bounds=[b.min.toArray(),b.max.toArray()];}});const inverse=container.matrixWorld.clone().invert(),buckets=new Map(),originals=[];container.traverse(o=>{if(!o.isMesh)return;let g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}for(const key of Object.keys(g.attributes))if(!['position','normal'].includes(key))g.deleteAttribute(key);if(!g.getAttribute('normal'))g.computeVertexNormals();const key=o.material.uuid+'/'+o.renderOrder;if(!buckets.has(key))buckets.set(key,{m:o.material,order:o.renderOrder,parts:[]});buckets.get(key).parts.push(g);originals.push(o);});originals.forEach(o=>o.removeFromParent());for(const{m,order,parts}of buckets.values()){const g=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(g)mesh(container,own(g),m,0,0,0,[1,1,1],order);}occluders.push(container);}

  // The long ascent is a later scene, separate from the existing Orpheus
  // tableau. Neither the camera nor the visitor causes the mythical loss.
  {
    const id='orpheus-ascent',land=region(id);
    for(const side of[-1,1])for(let i=0;i<5;i++){const x=side*(15+i%2*4),z=17-i*9;rock(land,i%2?M.rock:M.cut,x,6+i*1.9,z,[8+i%2,10+i*1.6,7]);box(land,6,.35,4,M.stone,x,4+i*2,z+1);}
    const stairs=mark(land,'Orpheus-continuous-ascent');
    const steps=ascentStairLayout(STORY_EXPANSION_FOOTPRINTS[id].top);
    const treadTop=i=>steps[i].top;
    for(const {height,depth,z,top,trimZ} of steps){
      box(stairs,8.1,height,depth,M.stone,0,top-height/2,z);
      box(stairs,8.2,.06,.13,M.bone,0,top,trimZ);
    }
    // The original portal piers started above an empty gap. Carry their
    // load down to the regional floor and join the last tread at its rear.
    const landingTop=treadTop(27),landingFront=20-27*1.35-1.42/2,landingBack=-23.4;
    box(land,18.2,landingTop-.05,landingFront-landingBack,M.stone,0,(landingTop+.05)/2,(landingBack+landingFront)/2,-3.2);
    // Preserve the portal crown and trim; shorten only the concealed pier feet.
    const pierTop=23.6;
    for(const s of[-1,1]){box(land,3.4,pierTop-landingTop,4.8,M.rock,s*7.4,(pierTop+landingTop)/2,-21);box(land,.28,14,.35,M.gold,s*5.65,16.1,-18.55);}
    box(land,18.5,2.5,5,M.cut,0,24.75,-21);box(land,12.8,.34,4.9,M.bone,0,23.35,-20.9);
    paving(land,[[0,.15,31],[0,.15,23],[0,.15,20]],5,M.stone,STORY_EXPANSION_FOOTPRINTS[id].top);
    const motion=moving(id,'Orpheus-ascent-companions');
    const orpheus=person(motion,'Orpheus-on-the-ascent',[0,treadTop(16),-1.6],2.7,M.red,.05,true);
    const eurydice=person(motion,'Eurydice-following-the-ascent',[1.8,treadTop(9),7.85],2.5,M.pale,Math.PI,true);
    const lyre=group('ascent-lyre',orpheus.actor,[.65,.68,.16]);
    rock(lyre,M.bronze,0,0,0,[.32,.22,.12]).name='ascent-lyre-soundbox';for(const s of[-1,1])beam(lyre,[s*.25,.06,0],[s*.34,.72,0],.055,M.gold);beam(lyre,[-.34,.70,0],[.34,.70,0],.05,M.gold);ascentLyreStrings().forEach(({from,to,radius},i)=>{beam(lyre,from,to,radius,M.ivory).name='ascent-lyre-string-'+i;});
    const lyreArm=orpheus.arms[1];
    lyreArm.quaternion.setFromUnitVectors(new THREE.Vector3(.07,-.49,.08).normalize(),new THREE.Vector3(...orpheusLyreGripDirection(lyreArm.position.toArray())));
    eurydice.arms[0].rotation.x=-.17;
    animations.push(t=>{orpheus.head.rotation.y=.05+Math.sin(t*.13)*.06;eurydice.head.rotation.y=.08+Math.sin(t*.15)*.035;});
    for(let i=0;i<4;i++)person(land,'ascent-distant-shade-'+i,[i%2?9:-9,STORY_EXPANSION_FOOTPRINTS[id].top,24-i*1.7],1.65+i*.02,M.robe,i%2?-.5:.4);
    batch(land);
  }

  // One chair remains occupied; the other and its slack binding make the
  // contrasting fates readable without turning forgetfulness into a feature.
  {
    const id='forgetfulness-seats',land=region(id);
    // Keep the same solid slab, but draw its broad top before the chairs.
    // Face-centroid sorting alone lets a floor triangle paint over a seat.
    box(land,42,.35,29,M.stone,0,.225,-3,-3.2);
    const floorY=STORY_EXPANSION_FOOTPRINTS[id].top,stripTop=.55;
    box(land,43,stripTop-floorY,2,M.bone,0,(stripTop+floorY)/2,12,-3.2);
    // Inset the outer octagonal bases from the diagonal terrain boundary.
    // Extend only the original plinths to the host floor, not the whole court.
    const columnY=.4,sideHeight=12;
    for(const x of[-20.5,-14,0,14,20.5])pillar(land,x,-18,x===0?16:sideHeight,.85,columnY,floorY);
    // The lintel bears on the four shorter capitals and joins the taller shaft.
    const capitalTop=columnY+sideHeight+.85;
    box(land,44,1.1,2.5,M.cut,0,capitalTop+.55,-18);for(const x of[-22,22])box(land,1.5,5.35,24,M.rock,x,2.725,-3);
    // The cushion ends at the backrest's front face. Its former rear .575
    // units were entirely inside the backrest; removing that hidden overlap
    // preserves the chair's exterior and prevents SVG from painting through it.
    for(const x of[-7,7]){const throne=mark(land,x<0?'Theseus-vacated-seat':'Pirithous-bound-seat',[x,.4,-4]);// Extend only the occupied plinth's front to support the seated feet.
      const footrestExtension=x>0?.36:0;
      box(throne,3.5,.45,3.4+footrestExtension,M.cut,0,.225,footrestExtension/2);box(throne,2.8,.6,2.125,M.stone,0,1.05,.2875);
      // A recessed stone pedestal carries the seat to its plinth without moving the seated figure.
      box(throne,1.8,.34,1.4,M.cut,0,.60,.2875);
      box(throne,2.9,4,.65,M.rock,0,2.3,-1.1);box(throne,2.5,.22,.75,M.bone,0,4.3,-1.1);for(const s of[-1,1]){box(throne,.35,1.6,2.7,M.bronze,s*1.45,1.4,0);rock(throne,M.gold,s*1.45,2.3,.9,[.3,.22,.35]);}}
    const motion=moving(id,'seats-separate-fates');
    const bound=person(motion,'Pirithous-still-bound',[7,.85+(.13/2-.054)*3/1.7,-4],3,M.night,0,true,true);
    // Share the actor's SVG pass so the bindings remain in front of his body.
    // Their geometry itself stays still, in the same regional coordinates.
    for(let j=0;j<3;j++)tube(motion,[[5.4,.8+j*.4,-3.6],[5.6,1.8+j*.4,-2.7],[7,2+j*.4,-2.35],[8.4,1.7+j*.4,-2.8],[8.6,.8+j*.4,-4.1]],.11,M.bronze).name='Pirithous-serpent-binding-'+j;
    tube(land,[[-8.5,.51,-4],[-9.3,.55,-1],[-7.8,.58,1],[-5.5,.54,.3],[-6,.52,-1]],.11,M.bronze);
    const theseus=person(motion,'Theseus-rising-from-the-seat',[-7.8,.4,2.6],2.5,M.robe,-.4,true);
    const heracles=person(motion,'Heracles-helping-Theseus',[-11,.4,4.2],3.3,M.earth,.7,true);
    theseus.arms[0].rotation.z=.72;heracles.arms[1].rotation.z=-.82;heracles.arms[1].rotation.x=-.65;
    rock(heracles.body,M.gold,0,1.08,-.12,[.4,.38,.28]);beam(heracles.actor,[-.57,.1,-.2],[-.55,1.15,-.2],.16,M.bark).name='Heracles-seat-club';
    const clubArm=heracles.arms[0];
    clubArm.quaternion.setFromUnitVectors(new THREE.Vector3(-.07,-.49,.08).normalize(),new THREE.Vector3(...heraclesClubGripDirection(clubArm.position.toArray())));
    animations.push(t=>{bound.head.rotation.x=.18+Math.sin(t*.13)*.025;theseus.head.rotation.y=-.25+Math.sin(t*.17)*.04;heracles.arms[1].rotation.z=-.82+Math.sin(t*.16)*.035;});
    paving(land,[[0,.15,25],[0,.15,16],[0,.47,11]],5,M.stone,STORY_EXPANSION_FOOTPRINTS[id].top);
    batch(land);
  }

  // Five representatives, not all fifty daughters. The perforated recipient
  // and emptying streams follow the Roman water-bearing motif, not an arena.
  {
    const id='danaid-court',land=region(id,M.earth);
    for(const side of[-1,1])for(let i=0;i<4;i++)pillar(land,side*22,-18+i*9,10+i%2*2,.65);
    box(land,42,1.6,3,M.cut,0,.85,-25);for(let i=0;i<9;i++)box(land,3.7,.45,3.2,i%2?M.bone:M.stone,-18+i*4.5,1.85,-25);
    const cistern=mark(land,'Danaids-perforated-vessel',[0,.05,-3]);
    cylinder(cistern,CISTERN_PLINTH.radius,CISTERN_PLINTH.height,M.cut,0,CISTERN_PLINTH.y);cylinder(cistern,CISTERN_WATER.radius,CISTERN_WATER.height,M.water,0,CISTERN_WATER.y);
    // Close the unintended full-height corner slits without filling the drains.
    const shell=own(new THREE.BufferGeometry());shell.setAttribute('position',new THREE.Float32BufferAttribute(danaidVesselWall(),3));shell.computeVertexNormals();mesh(cistern,shell,M.bronze);
    const ring=own(new THREE.TorusGeometry(4.1,.24,4,24));mesh(cistern,ring,M.bone,0,3.4,0).rotation.x=Math.PI/2;
    // Bottom openings remain real gaps between feet; an open top has no cap.
    for(let i=0;i<6;i++){const a=i*Math.PI/3;box(cistern,.65,.65,.65,M.cut,Math.sin(a)*3.65,.55,Math.cos(a)*3.65);}
    const motion=moving(id,'Danaids-water-bearing'),streams=[];
    for(let i=0;i<5;i++){
      const a=(-.85+i*.425)*Math.PI,x=Math.sin(a)*6,z=-3+Math.cos(a)*6;
      // Meet the standing figures' soles without moving their vessels or streams.
      const floorY=STORY_EXPANSION_FOOTPRINTS[id].top,platformTop=1.1;
      box(land,3.0,platformTop-floorY,3.0,M.stone,x,(platformTop+floorY)/2,z);
      const actor=person(motion,'Danaid-water-bearer-'+i,[x,1.1,z],2.3,i%2?M.robe:M.pale,a+Math.PI,false);counts.representativeDanaids++;
      const pose=DANAID_VESSEL_POSE;
      const vessel=urn(actor.actor,...pose.position,pose.scale,M.bronze,pose.position[1],true);vessel.rotation.z=pose.rotationZ;vessel.rotation.x=pose.rotationX;
      actor.arms[0].rotation.x=-2.2;
      // The right palm supports the tilted base; only the free arm idles.
      const supportingArm=actor.arms[1];
      supportingArm.quaternion.setFromUnitVectors(new THREE.Vector3(.07,-.49,.08).normalize(),new THREE.Vector3(...danaidSupportingHandDirection(supportingArm.position.toArray())));
      vessel.updateWorldMatrix(true,true);
      const atVessel=p=>motion.worldToLocal(vessel.localToWorld(new THREE.Vector3(...p))).toArray();
      const from=atVessel(POUR_LIP),clearance=POUR_CLEARANCE.map(atVessel);
      const midway=[x*.53,POUR_MID_Y,-3+(z+3)*.53],to=[x*.49,.39,-3+(z+3)*.49];
      const stream=tube(motion,[from,...clearance,midway,to].map(p=>p.map((v,j)=>v-from[j])),.043,M.glint);stream.position.set(...from);stream.name='Danaid-pour-flow-'+i;
      // Preserve both endpoints and the curved centerline during the pulse.
      const geometry=stream.geometry,position=geometry.getAttribute('position');
      const {path,tubularSegments,radialSegments}=geometry.parameters;
      const rest=position.array.slice(),centers=[];
      for(let ring=0;ring<=tubularSegments;ring++)centers.push(...path.getPointAt(ring/tubularSegments).toArray());
      geometry.computeBoundingBox();geometry.computeBoundingSphere();
      position.setUsage(THREE.DynamicDrawUsage);
      streams.push({stream,actor,i,curve:true,position,rest,centers,verticesPerRing:radialSegments+1,lastFactor:null});
    }
    // The outlets pass between the feet beneath the wall and reach the water.
    const cisternPoint=([x,y,z])=>[x,y+.05,z-3];
    danaidDrainLayout().forEach(({from,to},i)=>{
      const flow=beam(motion,cisternPoint(from),cisternPoint(to),.055,M.water);
      flow.name='Danaid-drain-flow-'+i;streams.push({stream:flow,i:i+5});
    });
    animations.push(t=>streams.forEach(entry=>{
      const {stream,actor,i,curve}=entry,pulse=.5+.5*Math.sin(t*.7+i);
      if(curve){
        const factor=.985+.015*pulse;
        if(factor!==entry.lastFactor){
          pulseTubePositions(entry.position.array,entry.rest,entry.centers,entry.verticesPerRing,factor);
          entry.position.needsUpdate=true;entry.lastFactor=factor;
        }
      }else stream.scale.x=stream.scale.z=.035+.018*pulse;
      if(actor){actor.arms[0].rotation.x=-2.2+Math.sin(t*.28+i)*.07;actor.head.rotation.x=.12+Math.sin(t*.22+i)*.04;}
    }));
    for(const[x,z]of[[-16,16],[-14,-14],[17,15]])urn(land,x,.1,z,1.9,M.cut,STORY_EXPANSION_FOOTPRINTS[id].top);
    paving(land,[[0,.15,28],[0,.15,19],[9,.15,10]],4.5,M.stone,STORY_EXPANSION_FOOTPRINTS[id].top);
    batch(land);
  }

  // The recumbent giant and exactly two birds distinguish Tityos from both
  // Prometheus and the Titan prison. Harm is conveyed without wound detail.
  {
    const id='tityos-rock',land=region(id);
    for(let i=0;i<7;i++)rock(land,i%2?M.cut:M.rock,-28+i*9,4+i%3,-23,[8,7+i%3*3,8]);
    const bed=mark(land,'Tityos-rock-bed');rock(bed,M.cut,0,1.4,-2,[25,2.4,14]);rock(bed,M.stone,0,2.1,-2,[21,1.7,11]);
    const giant=mark(land,'Tityos-recumbent',[0,0,0],'named-character');counts.namedCharacters++;anchors['Tityos-recumbent'].height=8;
    const {torso,head,neck}=TITYOS_BODY_LAYOUT;
    beam(giant,torso.from,torso.to,torso.radius,M.night);
    // Bridge the previously detached head without shifting either solid.
    beam(giant,neck.from,neck.to,neck.radius,M.bone);
    rock(giant,M.bone,...head.center,head.scale);rock(giant,M.rock,-12.6,4.8,-2.3,[2.3,1.85,2.05]);box(giant,.8,.4,.9,M.bone,-13.7,4.3,-.3);
    for(const side of[-1,1]){beam(giant,[-7,3.7,-2+side*2],[0,2.9,-2+side*6],.72,M.night);const {forearm,hand}=tityosWristLayout(side);beam(giant,forearm.from,forearm.to,forearm.radius,M.bone);rock(giant,M.bone,...hand.center,hand.scale);const thigh=tityosThighLayout(side);beam(giant,thigh.from,thigh.to,thigh.radius,M.night);const shin=tityosShinLayout(side);beam(giant,shin.from,shin.to,shin.radius,M.night);rock(giant,M.rock,19,2.5,-1.4+side*2.8,[1.65,.7,1]);}
    const birds=moving(id,'Tityos-two-vultures'),wings=[];
    for(let i=0;i<2;i++){counts.vultures++;const bird=mark(birds,'Tityos-vulture-'+(i+1),[i?5:-4,i?8.5:6,i?-4:1],'animal');bird.rotation.y=i?-.7:.5;rock(bird,M.feather,0,0,0,[1.4,.66,.8]);beam(bird,[0,.2,.45],[0,1.3,.8],.18,M.bone);rock(bird,M.bone,0,1.4,.9,[.32,.31,.38]);rock(bird,M.gold,0,1.3,1.24,[.13,.16,.3]);for(const side of[-1,1]){const wing=group('vulture-wing',bird,[side*.8,.15,0]);rock(wing,M.feather,side*1.15,0,-.16,[1.55,.18,.8]);for(let f=0;f<4;f++)rock(wing,M.dark,side*(1.5+f*.24),-.03,-.7+f*.21,[.75,.09,.2]);wings.push({wing,side,i});}for(const side of[-1,1])beam(bird,[side*.4,-.3,0],[side*.45,-1,.14],.07,M.bronze);}
    animations.push(t=>wings.forEach(({wing,side,i})=>{wing.rotation.z=side*(.10+Math.sin(t*.45+i)*.13);}));
    const pathY=.15,floorY=STORY_EXPANSION_FOOTPRINTS[id].top;
    paving(land,[[0,pathY,30],[0,pathY,22],[18,pathY,13]],4.2,M.stone,floorY);
    // The centre witness stands on a stone. Move the two edge witnesses
    // half a unit outward so neither foot straddles the raised paving.
    for(let i=0;i<5;i++){
      const x=(i-2)*(i%2?2.5:2),y=i===2?pathY+pavingHalfHeight:floorY;
      person(land,'Tityos-scale-witness-'+i,[x,y,23+i%2*2],1.65+i*.025,M.robe,i*.12-.3);
    }
    batch(land);
  }

  // A raised stone court leaves the ritual recess visible above the shared
  // ground. No blood surface or invented personalized oracle is introduced.
  {
    const id='tiresias-precinct',land=region(id,M.earth);
    for(let i=0;i<7;i++){const a=Math.PI*(1.05+i*.15);rock(land,i%2?M.rock:M.cut,Math.cos(a)*22,2.8+i%3,Math.sin(a)*19,[4,5+i%3,3]);}
    const court=mark(land,'Tiresias-ritual-recess');
    // The court precedes its entrance stairs in SVG. Their buried backs are
    // removed below so no hidden tread can paint over this higher surface.
    box(court,5.8,.9,14,M.cut,-5.1,.5,0,-3.2);box(court,5.8,.9,14,M.cut,5.1,.5,0,-3.2);box(court,4.4,.9,4,M.cut,0,.5,-5,-3.2);box(court,4.4,.9,4,M.cut,0,.5,5,-3.2);
    // Keep the ritual recess's visible surface, but carry its slab to ground.
    const recessFloor=STORY_EXPANSION_FOOTPRINTS[id].top,recessTop=.17;
    // Extend the dark floor into all four retaining walls; no exposed earth slivers.
    box(court,4.44,recessTop-recessFloor,6.04,M.dark,0,(recessTop+recessFloor)/2,0);for(const side of[-1,1])box(court,.18,.15,6.3,M.bone,side*2.27,1.02,0);
    const motion=moving(id,'Tiresias-and-Odysseus');
    const prophet=person(motion,'Tiresias-with-golden-staff',[-4.2,.95,-.2],3,M.pale,.3,true);beam(prophet.actor,[-.58,0,.1],[-.58,2,.1],.055,M.gold).name='Tiresias-golden-staff-shaft';rock(prophet.actor,M.gold,-.58,2,.1,[.16,.2,.13]);
    // Reach outward to the grounded staff; the former inward pose missed it.
    prophet.arms[0].rotation.z=-.40;
    const traveller=person(motion,'Odysseus-at-the-recess',[4.8,.95,2],2.5,M.earth,-.5,true);// Keep the blade proportions and place its grip within the existing arm's reach.
    const sword=ODYSSEUS_SWORD;
    beam(traveller.actor,[sword.x,sword.bottom,sword.z],[sword.x,sword.top,sword.z],.055,M.bone).name='Odysseus-recess-sword-shaft';
    beam(traveller.actor,[sword.x-.18,sword.guardY,sword.z],[sword.x+.18,sword.guardY,sword.z],.045,M.bronze).name='Odysseus-recess-sword-guard';
    const swordArm=traveller.arms[1];
    swordArm.quaternion.setFromUnitVectors(new THREE.Vector3(.07,-.49,.08).normalize(),new THREE.Vector3(...odysseusSwordHandDirection(swordArm.position.toArray())));
    animations.push(t=>{prophet.head.rotation.y=.15+Math.sin(t*.14)*.08;prophet.arms[1].rotation.x=-.35+Math.sin(t*.2)*.06;traveller.head.rotation.y=-.2+Math.sin(t*.13)*.04;});
    for(let i=0;i<9;i++){const a=Math.PI*(1.05+i*.11);person(land,'Tiresias-gathered-shade-'+i,[Math.cos(a)*16,STORY_EXPANSION_FOOTPRINTS[id].top,Math.sin(a)*14],1.6+i%3*.07,i%2?M.robe:M.night,-a-Math.PI/2);}
    for(const[x,z]of[[-10,7],[11,7],[-11,-4]])urn(land,x,.1,z,1.4,M.bronze,STORY_EXPANSION_FOOTPRINTS[id].top);
    // Preserve each visible tread, front riser and side: only the lower
    // step's buried z=7..7.2 and upper step's buried z=5.2..7 are trimmed.
    paving(land,[[0,.15,26],[0,.15,18],[0,.15,10]],4.4,M.stone,STORY_EXPANSION_FOOTPRINTS[id].top);box(land,9,.3,1.8,M.stone,0,.2,8.1);box(land,9,.6,.2,M.stone,0,.35,7.1,-3.1);
    batch(land);
  }

  // Three distinct, wingless watchers. The spatial sanctuary is an atlas
  // invention; serpent hair cites the separately identified Roman witness.
  {
    const id='erinyes-sanctuary',land=region(id);
    // Nested terraces are ordered bottom to top before their furniture.
    // SVG sorts individual triangles by centroid depth; a lower dark slab
    // can otherwise cover part of the higher court along its diagonal.
    // The floor, stairs, materials and physical solid dimensions stay intact.
    const terraceOrders=[-3.35,-3.3,-3.25];
    for(let i=0;i<3;i++)box(land,50-i*7,.55,32-i*5,i%2?M.rock:M.cut,0,.325+i*.55,-4,terraceOrders[i]);
    for(let i=0;i<7;i++){const a=Math.PI*(1.07+i*.145),x=Math.cos(a)*24,z=Math.sin(a)*23;// The curved colonnade extends beyond the raised rectangular terraces.
      // Continue the existing base down to the regional floor; preserve its crown.
      cylinder(land,1.65,1.65,M.cut,x,.875,z,-3.2);
      pillar(land,x,z,17+i%3*4,1.1,1.7);if(i<6){const b=Math.PI*(1.07+(i+1)*.145);beam(land,[x,18.9+i%3*4,z],[Math.cos(b)*24,18.9+(i+1)%3*4,Math.sin(b)*23],.75,M.rock);}}
    for(const side of[-1,1]){box(land,4,9,4,M.rock,side*12,4.55,18);box(land,4.7,.55,4.7,M.bronze,side*12,9.3,18);torch(land,side*12,9.6,18,9.575);}
    const motion=moving(id,'Erinyes-three-watchers');
    const names=['Alecto','Megaera','Tisiphone'],colors=[M.red,M.earth,M.night];
    names.forEach((name,i)=>{const actor=person(motion,name+'-at-the-sanctuary',[(i-1)*8,1.7,i===1?-1:2],4+i%2*.35,colors[i],(1-i)*.18,true);for(let s=0;s<5;s++){tube(actor.head,erinyesSerpentPoints(s),ERINYES_SERPENT_RADIUS,M.bronze).name='erinyes-serpent-'+s;}actor.arms[0].rotation.z=.3+i*.2;actor.arms[1].rotation.x=-.25-i*.15;animations.push(t=>{actor.head.rotation.y=(1-i)*.18+Math.sin(t*.11+i)*.055;actor.arms[0].rotation.z=.3+i*.2+Math.sin(t*.17+i)*.035;});});
    paving(land,[[0,.15,32],[0,.15,22],[0,.15,15]],7,M.stone,STORY_EXPANSION_FOOTPRINTS[id].top);for(const {height,depth,z,top} of erinyesStairLayout(STORY_EXPANSION_FOOTPRINTS[id].top))box(land,11,height,depth,M.stone,0,top-height/2,z);
    for(let i=0;i<6;i++)person(land,'Erinyes-approach-shade-'+i,[(i%2?1:-1)*(5+i*.3),STORY_EXPANSION_FOOTPRINTS[id].top,28-Math.floor(i/2)*3],1.62+i%3*.06,M.robe,i%2?.2:-.2);
    batch(land);
  }

  // Virgil's encounter with warriors is outside this atlas's Greek Asphodel
  // and Blessed settings. These are unnamed representatives, not a new roster.
  {
    const id='warriors-meadow',land=region(id,M.earth);
    const meadowFootprint=STORY_EXPANSION_FOOTPRINTS[id],floorY=meadowFootprint.top;
    for(let i=0;i<10;i++){const a=Math.PI*(1.05+i*.09);tree(land,Math.cos(a)*32,Math.sin(a)*30,10+i%4*2,floorY);}
    for(let i=0;i<100;i++){
      const rawX=-34+(i*17%69),rawZ=-31+(i*23%66);
      if(Math.abs(rawX)<7&&rawZ>0)continue;
      const [x,z]=insetMeadowRoot(rawX,rawZ,meadowFootprint.outline);
      // Bury the angled root caps below the floor, without moving the tips.
      const h=.5+i%4*.15,rootY=floorY-.04;
      beam(land,[x,rootY,z],[x+.15,h,z+.1],.035,M.grass);
      beam(land,[x-.12,rootY,z],[x-.4,h*.8,z+.1],.028,M.leaf);
    }
    const memorial=mark(land,'Warriors-uninscribed-memorials');
    // Ground the five stelae without moving their crowns. The shields stand
    // proud of the stone on a short bronze mount, not in mid-air.
    for(let i=0;i<5;i++){
      const x=-25+i*3.4,z=-12+i%2*4;
      box(memorial,2.2,3.45+i%2,1.1,M.cut,x,1.775+i%2*.5,z);
      box(memorial,2.6,.35,1.5,M.stone,x,3.6+i%2,z);
      const mount=cylinder(memorial,.25,.45,M.bronze,x,1.15,z+.725);mount.rotation.x=Math.PI/2;
      const shield=cylinder(memorial,.9,.13,M.bronze,x,1.15,z+1);shield.rotation.x=Math.PI/2;
      rock(memorial,M.gold,x,1.15,z+1.1,[.22,.22,.12]);
    }
    const motion=moving(id,'Warriors-encounter');
    // The standing encounter takes place on the regional floor, not above it.
    const aeneas=person(motion,'Aeneas-among-the-warriors',[3,floorY,5],2.5,M.red,-.45,true);rock(aeneas.body,M.bronze,0,.97,.16,[.3,.36,.15]);
    const veterans=[];
    for(let i=0;i<3;i++){const v=person(motion,'warrior-veteran-'+i,[-3-i*2,floorY,1+i*3],2.1+i*.06,M.robe,.4+i*.12);const shield=cylinder(v.actor,.39,.08,M.bronze,-.48,.71,.23);shield.rotation.x=Math.PI/2;
      // The visible shield stays fixed; its bronze grip bridges the resting
      // left hand to the rear of the shield with positive overlap at both ends.
      beam(v.actor,[-.37,.62,.12],[-.37,.62,.21],.035,M.bronze).name='warrior-shield-grip-'+i;
      rock(v.head,M.bronze,0,.1,-.035,[.23,.22,.23]);v.arms[1].rotation.x=-.45;veterans.push(v);}
    animations.push(t=>{aeneas.head.rotation.y=-.25+Math.sin(t*.14)*.07;veterans.forEach((v,i)=>{v.head.rotation.y=.2+Math.sin(t*.11+i)*.06;v.arms[1].rotation.x=-.45+Math.sin(t*.16+i)*.05;});});
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2;person(land,'warriors-meadow-shade-'+i,[Math.cos(a)*20,floorY,Math.sin(a)*19],1.65+i%3*.06,i%2?M.robe:M.night,-a);}
    paving(land,[[0,.15,36],[0,.15,22],[2,.15,13],[7,.15,6],[12,.15,-8]],4,M.stone,STORY_EXPANSION_FOOTPRINTS[id].top);
    batch(land);
  }

  // Apuleius's Roman literary descent: tower, closed entrusted box and a
  // visible route. The two cakes are story props, never access requirements.
  {
    const id='psyche-descent',land=region(id);
    const tower=mark(land,'Psyche-advising-tower',[-15,.05,-14]);
    cylinder(tower,7,1.2,M.cut,0,.6);cylinder(tower,5.5,22,M.rock,0,12.2);cylinder(tower,6.2,1.2,M.stone,0,23.8);for(let i=0;i<8;i++){const a=i*Math.PI/4;box(tower,2.2,2,2.2,M.cut,Math.sin(a)*4.8,25.4,Math.cos(a)*4.8);// Each band belongs to a flat octagonal face, not a tangent at a vertex.
      // Its rear is embedded .035 units into the shaft across its full width.
      const faceAngle=a+Math.PI/8,faceRadius=5.5*Math.cos(Math.PI/8);
      for(let j=0;j<6;j++){
        const seam=box(tower,3.8,.1,.07,M.stone,Math.sin(faceAngle)*faceRadius,3+j*3.5,Math.cos(faceAngle)*faceRadius);
        seam.rotation.y=faceAngle;
      }}
    // Align the tower's symbolic doorway with the existing upper tread.
    // The masonry surround penetrates the octagonal wall and supports the
    // flat facade; the tower is a landmark, not an enterable interior.
    const sill=6.1;
    box(tower,4.5,5.62,1.7,M.cut,0,sill+2.81,4.65);
    box(tower,2.9,5.1,.12,M.dark,0,sill+2.55,5.54);box(tower,3.8,.6,1.7,M.bone,0,sill+5.4,5.1);for(const s of[-1,1])box(tower,.65,5.8,1.5,M.cut,s*1.9,sill+2.5,5.1);
    // Extend the first tread itself, rather than overlapping a coplanar slab.
    // Its rear reaches the surround, its front and all other steps stay put.
    const landingBack=-14+5.5,landingFront=-6.8+1.35/2;
    box(land,5.1,sill,landingFront-landingBack,M.stone,-15,.05+sill/2,(landingBack+landingFront)/2);
    for(let i=1;i<18;i++){const z=-6.8+i*1.23,x=-14+i*.68,h=sill-i*.33;box(land,5.1,h,1.35,M.stone,x,.05+h/2,z);}
    for(let i=0;i<4;i++)rock(land,i%2?M.cut:M.rock,16+i%2*5,6+i, -19+i*6,[7,9+i,7]);
    const motion=moving(id,'Psyche-entrusted-box');
    // Keep her stance on the actual floor; the box follows its existing parent.
    const psyche=person(motion,'Psyche-carrying-the-closed-box',[3,STORY_EXPANSION_FOOTPRINTS[id].top,5],2.6,M.pale,.05,true);
    psyche.arms.forEach(a=>a.rotation.x=-1.05);const coffer=group('Psyche-closed-coffer',psyche.actor,[0,.80,.44]);box(coffer,.7,.35,.44,M.bronze,0,.175).name='Psyche-coffer-case';box(coffer,.76,.09,.49,M.gold,0,.395);for(const s of[-1,1])box(coffer,.06,.39,.46,M.gold,s*.22,.20);const lock=PSYCHE_COFFER_LOCK;box(coffer,lock.width,lock.height,lock.depth,M.dark,0,lock.y,lock.z).name='Psyche-coffer-lock';
    animations.push(t=>{psyche.head.rotation.y=Math.sin(t*.14)*.055;psyche.arms[0].rotation.x=-1.05+Math.sin(t*.2)*.025;});
    const provision=mark(land,'Psyche-two-barley-cakes',[10,.1,11]);
    // Keep the prop tops and anchor; extend the plinth to the actual floor
    // and the cakes to the plinth, rather than levitating above either.
    const plinthBottom=STORY_EXPANSION_FOOTPRINTS[id].top-.1,plinthTop=1.3;
    box(provision,3.3,plinthTop-plinthBottom,2.3,M.cut,0,(plinthTop+plinthBottom)/2);
    for(const x of[-.55,.55])cylinder(provision,.38,1.5-plinthTop,M.gold,x,(1.5+plinthTop)/2,0);
    // The former return bend crossed its own coplanar slabs. A single clear
    // approach still meets the tower stair foot and leads toward Psyche. Sink
    // the underside just into the real host surface; retain the original top.
    paving(land,[[0,.15,31],[1.6,.15,8]],4.6,M.stone,STORY_EXPANSION_FOOTPRINTS[id].top);torch(land,-5,.1,17,STORY_EXPANSION_FOOTPRINTS[id].top);torch(land,10,.1,21,STORY_EXPANSION_FOOTPRINTS[id].top);
    for(let i=0;i<5;i++)person(land,'Psyche-path-shade-'+i,[14+i%2*3,STORY_EXPANSION_FOOTPRINTS[id].top,26-i*3],1.62+i*.025,M.robe,-.3);
    batch(land);
  }

  function update(time,_delta=0,motion=true){if(disposed||!motion||!Number.isFinite(time))return;clock=Math.max(0,time);animations.forEach(fn=>fn(clock));root.updateMatrixWorld(true);}
  update(0);
  for(const[name,a]of Object.entries(anchors)){const o=root.getObjectByName(name);a.position=o.getWorldPosition(new THREE.Vector3()).toArray();if(!a.bounds){const b=new THREE.Box3().setFromObject(o);a.bounds=[b.min.toArray(),b.max.toArray()];}}
  const stats=(()=>{let triangles=0,staticTriangles=0,staticMeshes=0,movingMeshes=0;root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;});staticRoot.traverse(o=>{if(o.isMesh){staticMeshes++;staticTriangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;}});motionRoots.forEach(g=>g.traverse(o=>{if(o.isMesh)movingMeshes++;}));return Object.freeze({regions:Object.keys(STORY_EXPANSION_VIEWS),triangles,staticTriangles,movingTriangles:triangles-staticTriangles,staticMeshes,movingMeshes,movingRoots:motionRoots.length,...counts});})();
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();animations.length=0;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
  return {root,staticRoot,motionRoots,occluders,stats,anchors,update,getInfo:()=>({...stats,clock,disposed}),dispose};
}
