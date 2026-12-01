import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PHASE_FOUR_REGIONS, TAENARUM_COAST_WATERLINE } from './phase-four-layout.js';
import { AVERNUS_GROUND_OUTLINE, AVERNUS_LAKE_OUTLINE, TAENARUM_WATER_OUTLINE } from './world-geography.js';
export { BOUNDARY_VIEWS } from './boundary-cameras.js';

// Taenarum: Apollodorus 2.5.12; Pausanias 3.25.4–6. Oceanus: Odyssey
// 10.508–515 and 24.10–14. Avernus and the mourning grove: Aeneid 6,
// 237–263 / 295–330 and 440–476. Exact plans, poses, clothing, plants,
// animation and adjacency are contemporary staging of those distinct accounts.
// Heracles' club stays beside the approach: this is not a Cerberus fight.
export function createBoundaryEnvironments({ parent, webgl = true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('The boundary landscapes need a Three.js parent.');
  const root = new THREE.Group(); root.name = 'boundary-environments'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name = 'boundary-static-landscapes'; root.add(staticRoot);
  const motionRoots = [], occluders = [], animations = [], geometries = new Set(), materials = new Set();
  const actorRecords = [], supportRecords = [], sceneRegions = ['taenarum','oceanus','avernus','mourning-fields'];
  const counts = { namedActorAppearances:0, crewFigures:0, distantShades:0, trees:0, columns:0, waterSurfaces:0 };
  let disposed=false, elapsed=0;
  const own = geometry => { geometries.add(geometry); return geometry; };
  const material = (color, basic=false, metalness=0) => {
    const options={color,side:THREE.DoubleSide};
    const m=basic ? new THREE.MeshBasicMaterial(options) : webgl
      ? new THREE.MeshStandardMaterial({...options,roughness:.94,metalness,flatShading:true})
      : new THREE.MeshLambertMaterial({...options,flatShading:true});
    materials.add(m);return m;
  };
  const boxMaterials=new Map();
  const boxMaterial=source=>{
    if(!boxMaterials.has(source)){
      // SVG sorts whole triangles. Cull hidden undersides of boxes and roof prisms
      // without changing open land walls, water planes or the two-sided sail.
      // Cache the same grouping in WebGL while retaining its original side.
      const m=source.clone();if(!webgl)m.side=THREE.FrontSide;
      materials.add(m);boxMaterials.set(source,m);
    }
    return boxMaterials.get(source);
  };
  const M={
    stone:material('#77796b'), cut:material('#a4a18a'), dark:material('#292d28'), rock:material('#484f45'),
    ash:material('#65695b'), earth:material('#4d5549'), bone:material('#d1c8b2'), ivory:material('#e6d9c7'),
    skin:material('#c3b49a'), cloth:material('#9a9987'), shadowCloth:material('#666b61'),
    mantle:material('#854c40'), mourning:material('#716457'), leaf:material('#555f49'), leafLight:material('#737b5c'),
    bark:material('#4b473a'), gold:material('#b89b60',false,.2), bronze:material('#83724e',false,.18),
    lion:material('#9a8358'), void:material('#101412',true), sea:material('#253531',true),
    lake:material('#2b3430',true), flow:material('#62786e'), glint:material('#9b9e85'), wood:material('#332d25'),
  };
  const G={
    box:own(new THREE.BoxGeometry()), cylinder:own(new THREE.CylinderGeometry(1,1,1,8)),
    taper:own(new THREE.CylinderGeometry(.68,1,1,8)), rock:own(new THREE.IcosahedronGeometry(1,0)),
    head:own(new THREE.OctahedronGeometry(1,0)), robe:own(new THREE.CylinderGeometry(.35,.64,1,7)),
  };
  function group(name,p=staticRoot,position=[0,0,0]) {const g=new THREE.Group();g.name=name;g.position.set(...position);p.add(g);return g;}
  function moving(name,position=[0,0,0]) {const g=group(name,root,position);g.userData.dynamic=true;motionRoots.push(g);return g;}
  function stage(id,name) {const r=PHASE_FOUR_REGIONS[id];return group(name,staticRoot,[r.x,r.y,r.z]);}
  const mesh=(p,g,m,x=0,y=0,z=0,s=[1,1,1],order=0)=>{
    const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(...s);o.renderOrder=order;
    o.castShadow=o.receiveShadow=webgl;p.add(o);return o;
  };
  const box=(p,w,h,d,m,x=0,y=0,z=0,order=0)=>mesh(p,G.box,boxMaterial(m),x,y,z,[w,h,d],order);
  const rock=(p,m,x,y,z,s,order=0)=>mesh(p,G.rock,m,x,y,z,s,order);
  const cylinder=(p,r,h,m,x=0,y=0,z=0)=>mesh(p,G.cylinder,m,x,y,z,[r,h,r]);
  function beam(p,a,b,width,m,taper=false) {
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),length=from.distanceTo(to);
    const o=mesh(p,taper?G.taper:G.cylinder,m,0,0,0,[width,length,width]);
    o.position.copy(from).add(to).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.sub(from).normalize());return o;
  }
  function shape(points,holes=[]) {
    const s=new THREE.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();
    for(const loop of holes){const h=new THREE.Path();loop.forEach(([x,z],i)=>i?h.lineTo(x,-z):h.moveTo(x,-z));h.closePath();s.holes.push(h);}return s;
  }
  function polygon(p,points,y,m,order=0,holes=[]) {
    const g=own(new THREE.ShapeGeometry(shape(points,holes)));g.rotateX(-Math.PI/2);return mesh(p,g,m,0,y,0,[1,1,1],order);
  }
  function land(p,id,outline,top,bottom,mat=M.earth,holes=[],wallBands=[[top,bottom,-3.3]]) {
    polygon(p,outline,top,mat,-3.2,holes);
    for(const [upper,lower,order]of wallBands){
      const vertices=[];
      for(let i=0;i<outline.length;i++){
        const a=outline[i],b=outline[(i+1)%outline.length];
        vertices.push(a[0],upper,a[1],b[0],upper,b[1],b[0],lower,b[1],a[0],upper,a[1],b[0],lower,b[1],a[0],lower,a[1]);
      }
      const g=own(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();mesh(p,g,M.rock,0,0,0,[1,1,1],order);
    }
    supportRecords.push({id,top:top+p.position.y,bottom:bottom+p.position.y,outline:outline.map(([x,z])=>[x+p.position.x,z+p.position.z])});
  }
  function paving(p,points,width=3.3,mat=M.cut,support=false) {
    for(let i=1;i<points.length;i++){
      const a=new THREE.Vector3(...points[i-1]),b=new THREE.Vector3(...points[i]),delta=b.clone().sub(a),n=Math.ceil(delta.length()/2.0);
      for(let j=0;j<n;j++){
        const v=a.clone().lerp(b,(j+.5)/n),depth=delta.length()/n*.94;
        const o=box(p,width,.12,depth,mat,v.x,v.y,v.z);o.rotation.y=Math.atan2(delta.x,delta.z);
        if(support&&v.y>.45)box(p,width,v.y-.25,depth+.06,M.rock,v.x,(v.y+.25)/2,v.z).rotation.y=o.rotation.y;
      }
    }
  }
  function column(p,x,z,base,height,r=.45) {
    counts.columns++;box(p,r*3.1,.3,r*3.1,M.cut,x,base+.15,z);cylinder(p,r*1.2,.23,M.bone,x,base+.42,z);
    mesh(p,G.taper,M.bone,x,base+height/2,z,[r,height-.95,r]);
    cylinder(p,r*1.2,.25,M.bone,x,base+height-.32,z);box(p,r*3,.3,r*3,M.ivory,x,base+height-.1,z);
  }
  function pediment(p,width,height,depth,x,y,z) {
    const s=new THREE.Shape();s.moveTo(-width/2,0);s.lineTo(width/2,0);s.lineTo(0,height);s.closePath();
    // This closed upper assembly sits above its entablature and capitals.
    // Keep their hidden horizontal faces behind it in the SVG painter.
    const g=own(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false}));g.translate(0,0,-depth/2);mesh(p,g,boxMaterial(M.cut),x,y,z,[1,1,1],.05);
    beam(p,[x-width/2,y,z+depth/2],[x,y+height,z+depth/2],.08,M.bone).renderOrder=.05;
    beam(p,[x,y+height,z+depth/2],[x+width/2,y,z+depth/2],.08,M.bone).renderOrder=.05;
  }
  function tree(p,x,y,z,height,myrtle=true) {
    counts.trees++;beam(p,[x,y,z],[x+.15,y+height*.72,z],myrtle?.18:.25,M.bark,true);
    for(let i=0;i<(myrtle?4:3);i++){
      const a=i*Math.PI*.57,reach=myrtle?1.4:1;
      beam(p,[x,y+height*.35,z],[x+Math.cos(a)*reach,y+height*.76,z+Math.sin(a)*reach],.095,M.bark,true);
      rock(p,i%2?M.leaf:M.leafLight,x+Math.cos(a)*reach*.75,y+height*(myrtle?.75:.60+i*.12),z+Math.sin(a)*reach*.6,[myrtle?2.5:1.15,myrtle?height*.25:height*.31,myrtle?2.1:1.1]);
    }
  }
  function actor(p,name,x,y,z,height,facing,robe=M.cloth,{region=null,identity=null,tradition=null}={}) {
    const g=group(name,p,[x,y,z]);g.scale.setScalar(height/1.7);g.rotation.y=facing;
    mesh(g,G.robe,robe,0,.61,0,[.49,1.12,.43]);box(g,.65,.2,.39,robe,0,1.12,0);
    const head=group(name+'-head',g,[0,1.46,0]);rock(head,M.skin,0,0,0,[.19,.24,.18]);rock(head,M.shadowCloth,0,.08,-.07,[.20,.20,.16]);box(head,.055,.11,.09,M.skin,0,0,.17);
    const arms=[];
    for(const side of [-1,1]){
      const arm=group(name+'-arm-'+side,g,[side*.30,1.1,0]);beam(arm,[0,0,0],[side*.06,-.47,.05],.065,robe);rock(arm,M.skin,side*.07,-.5,.06,[.075,.10,.075]);arms.push(arm);
      box(g,.15,.14,.29,M.wood,side*.13,.06,.08);
    }
    if(identity){counts.namedActorAppearances++;g.updateWorldMatrix(true,false);actorRecords.push({id:name,identity,region,tradition,height,position:g.getWorldPosition(new THREE.Vector3()).toArray()});}
    return {root:g,head,arms};
  }
  function batch(container,occlude=true) {
    container.updateWorldMatrix(true,true);const inverse=container.matrixWorld.clone().invert(),buckets=new Map(),originals=[];
    container.traverse(o=>{
      if(!o.isMesh)return;let g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
      if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}
      for(const key of Object.keys(g.attributes))if(!['position','normal'].includes(key))g.deleteAttribute(key);
      if(!g.getAttribute('normal'))g.computeVertexNormals();
      const key=o.material.uuid+':'+o.renderOrder;if(!buckets.has(key))buckets.set(key,{m:o.material,order:o.renderOrder,pieces:[]});
      buckets.get(key).pieces.push(g);originals.push(o);
    });
    originals.forEach(o=>o.removeFromParent());
    for(const {m,order,pieces}of buckets.values()){const merged=mergeGeometries(pieces,false);pieces.forEach(p=>p.dispose());if(merged){const o=mesh(container,own(merged),m,0,0,0,[1,1,1],order);o.userData.preserveRenderOrder=true;}}
    if(occlude)occluders.push(container);
  }
  function worldOrigin(id) {const r=PHASE_FOUR_REGIONS[id];return[r.x,r.y,r.z];}
  function water(p,outline,y,mat=M.sea,order=-6) {counts.waterSurfaces++;polygon(p,outline,y,mat,order);}

  // A rocky coast and a modest shrine belong to a regional entrance in the
  // living world. The cave remains open on its camera-facing, southern side.
  {
    const s=stage('taenarum','taenarum-coast-and-sanctuary');
    const outline=[[-32,-9],[-24,-28],[6,-30],[28,-15],[30,10],[15,24],[-8,24],[-30,14]];
    land(s,'taenarum-coastal-ground',outline,0,-8,M.ash);
    water(s,TAENARUM_WATER_OUTLINE.map(([x,z])=>[x-s.position.x,z-s.position.z]),TAENARUM_COAST_WATERLINE.y-s.position.y,M.sea,TAENARUM_COAST_WATERLINE.waterOrder);
    for(const [x,z,h,sx,sz]of [[-20,-12,18,7,9],[1,-13,22,6,9],[-9,-24,23,17,8],[-28,-18,14,5,7],[18,-17,12,6,6]])rock(s,M.rock,x,h*.43,z,[sx,h*.57,sz]);
    rock(s,M.stone,-9,17,-13,[15,5.7,9]);
    box(s,12.5,13,.12,M.void,-9,6.4,-9.5);
    box(s,11.8,.25,9,M.dark,-9,.07,-10);
    paving(s,[[5,.18,24],[-3,.18,11],[-9,.18,-6]],4.1);
    for(const [x,z,r]of [[-22,16,2.4],[-15,21,1.7],[21,18,2.3],[28,8,2.1],[-30,6,3]])rock(s,M.stone,x,.1,z,[r,r*.65,r*1.4]);
    for(let i=0;i<3;i++)box(s,14-i*.65,.28,12-i*.65,M.cut,17,.14+i*.28,1);
    for(const x of [12,22])for(const z of [-2,4])column(s,x,z,.84,5.6,.42);
    // Capitals sit within this beam; the beam in turn supports the roof.
    // These local painter layers preserve both the visible beam edge and roof.
    box(s,12.5,.55,8.6,M.stone,17,6.53,1,.025);pediment(s,13.4,1.8,8.8,17,6.8,1);
    box(s,2.2,.6,1.7,M.stone,17,1.14,-.7);cylinder(s,.23,1.9,M.bone,17,2.36,-.7);
    // A three-pronged attribute identifies the maritime sanctuary without a
    // fabricated inscription or an assertion of a surviving temple plan.
    beam(s,[17,2.3,-.6],[17,4.5,-.6],.055,M.bronze);
    for(const dx of [-.38,0,.38]){beam(s,[17,3.7,-.6],[17+dx,4.0,-.6],.045,M.bronze);beam(s,[17+dx,4,-.6],[17+dx,4.65,-.6],.045,M.bronze);}
    const club=mesh(s,G.taper,M.wood,-2.7,.98,5.1,[.23,2.1,.23]);club.rotation.z=-.32;
    rock(s,M.lion,-2.4,1.91,5.1,[.32,.54,.29]);
    batch(s);
    const h=moving('taenarum-Heracles-tableau',worldOrigin('taenarum'));
    const hero=actor(h,'Heracles-at-Taenarum',-5,.18,4,2.45,-.48,M.bone,{region:'taenarum',identity:'heracles',tradition:'Greek mythographic'});
    rock(hero.root,M.lion,0,1.15,-.18,[.47,.32,.28]);rock(hero.root,M.lion,-.28,.92,-.20,[.20,.42,.13]);
    rock(hero.head,M.bronze,0,-.16,.03,[.16,.17,.15]);
    animations.push(t=>{hero.head.rotation.y=-.1+Math.sin(t*.24)*.12;hero.arms[0].rotation.x=-.16+Math.sin(t*.31)*.045;});
    const surf=moving('taenarum-coastal-surf',worldOrigin('taenarum')),ripples=[];
    for(let i=0;i<6;i++){const o=box(surf,8+i%3*3,.025,.10,M.glint,-26+i*10,-1.76,29+i%2*4);ripples.push({o,x:o.position.x,z:o.position.z,width:o.scale.x,phase:i});}
    animations.push(t=>{for(const {o,x,z,width,phase}of ripples){o.position.x=x+Math.sin(t*.29+phase)*1.1;o.position.z=z+Math.sin(t*.19+phase)*.4;o.scale.x=width*(.85+Math.sin(t*.3+phase)*.12);}});
  }

  // A broad, shoreless western expanse, not another narrow river between two
  // banks. Only the eastern tongue and a modest ship supply a human foothold.
  {
    const s=stage('oceanus','oceanus-cosmic-water-edge');
    // One same-colour tiled surface continues beyond the navigable coast.
    // Its outer tiles fade away into the cavern backdrop rather than drawing
    // a giant hard rectangle across the world overview. All tiles are coplanar
    // and non-overlapping, so SVG cannot introduce dark diagonal layer seams.
    const waterTiles=Array.from({length:8},()=>[]),clamp=THREE.MathUtils.clamp;
    for(let column=0;column<26;column++)for(let row=0;row<38;row++){
      const x0=-715+column*758/26,x1=-715+(column+1)*758/26;
      const z0=-546+row*1100/38,z1=-546+(row+1)*1100/38;
      const x=(x0+x1)/2,z=(z0+z1)/2;
      const west=clamp((x+565)/410,0,1),north=clamp((z+456)/290,0,1),south=clamp((464-z)/280,0,1);
      const shore=clamp((140-Math.abs(z))/70,0,1),east=1-(1-shore)*clamp((x+25)/68,0,1);
      const level=Math.min(8,Math.floor(Math.min(west,north,south,east)*8));
      if(level)waterTiles[level-1].push(x0,0,z0,x0,0,z1,x1,0,z1,x0,0,z0,x1,0,z1,x1,0,z0);
    }
    waterTiles.forEach((vertices,index)=>{
      if(!vertices.length)return;
      const geometry=own(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
      const mat=index===7?M.sea:material('#253531',true);
      if(index!==7){mat.transparent=true;mat.opacity=(index+1)/8;mat.depthWrite=false;}
      // Oceanus lies below the retained island sea. Keep it behind that water
      // and ahead of the northern country's submerged faces in SVG as well.
      mesh(s,geometry,mat,0,0,0,[1,1,1],-7.05);
    });counts.waterSurfaces++;
    // The nearby island sea is .9 units above Oceanus. Three shore bands
    // preserve both exposed coasts without painting submerged rock over either
    // sea; their vertical faces retain the exact original footprint.
    land(s,'oceanus-eastern-shore',[[37,-14],[55,-19],[60,-5],[60,20],[44,20],[36,11]],4.1,-7,M.ash,[],[[4.1,.9,-3.3],[.9,0,-7.025],[0,-7,-7.1]]);
    paving(s,[[59,4.15,13],[51,4.15,10],[43,4.15,6],[39,4.15,-2]],2.8);
    for(const [x,z,sz]of [[38,-9,4],[38,13,3.5],[57,-12,2.5]])rock(s,M.stone,x,3.0,z,[1.6,1.8,sz]);
    // Long, sparse current marks continue beyond the ship. No far coast,
    // bridge, temple or rows of human-scale decoration bound this water.
    for(let i=0;i<7;i++){const x=-67+(i%3)*15,z=-60+i*18;box(s,34+i%3*9,.02,.06,M.flow,x,.045,z).rotation.y=-.12;}
    batch(s);
    const current=moving('oceanus-broad-currents',worldOrigin('oceanus')),lines=[];
    for(let i=0;i<9;i++){const o=box(current,21+i%4*7,.018,.09,M.flow,-48+(i%3)*25,.065,-51+Math.floor(i/3)*45);o.rotation.y=-.14;lines.push({o,x:o.position.x,z:o.position.z,w:o.scale.x,phase:i});}
    animations.push(t=>{for(const {o,x,z,w,phase}of lines){o.position.x=x+Math.sin(t*.1+phase)*3.6;o.position.z=z+Math.sin(t*.08+phase)*.5;o.scale.x=w*(.9+Math.sin(t*.13+phase)*.08);}});
    const sailorRoot=moving('oceanus-Odysseus-at-the-shore',worldOrigin('oceanus'));
    const sailor=actor(sailorRoot,'Odysseus-at-Oceanus',43,4.15,6,2.0,-1.5,M.cloth,{region:'oceanus',identity:'odysseus',tradition:'Homeric'});
    rock(sailor.head,M.wood,0,-.15,.015,[.15,.15,.14]);box(sailor.root,.085,.72,.10,M.wood,-.31,.62,-.10).rotation.z=-.1;
    animations.push(t=>{sailor.head.rotation.y=.06+Math.sin(t*.2)*.1;sailor.arms[0].rotation.z=-.27+Math.sin(t*.3)*.06;});
    const ship=moving('oceanus-dark-ship',worldOrigin('oceanus'));ship.position.add(new THREE.Vector3(10,.25,6));ship.rotation.y=.45;
    const sections=[[-8.5,.18],[-5.5,2.1],[4.7,2.2],[8.3,.22]],verts=[];
    for(let i=1;i<sections.length;i++)for(const side of [-1,1]){
      const [za,wa]=sections[i-1],[zb,wb]=sections[i];
      verts.push(side*wa,1.25,za,side*wb,1.25,zb,side*wb*.5,0,zb,side*wa,1.25,za,side*wb*.5,0,zb,side*wa*.5,0,za);
    }
    const hull=own(new THREE.BufferGeometry());hull.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));hull.computeVertexNormals();mesh(ship,hull,M.wood);
    polygon(ship,[[-.18,-8.5],[-2.1,-5.5],[-2.2,4.7],[-.22,8.3],[.22,8.3],[2.2,4.7],[2.1,-5.5],[.18,-8.5]],1.24,M.shadowCloth);
    for(const side of [-1,1])beam(ship,[side*2.0,1.4,-5.5],[side*2.05,1.4,4.7],.11,M.wood);
    cylinder(ship,.12,8.8,M.wood,0,5.1,-.5);beam(ship,[-3.3,8,-.5],[3.3,8,-.5],.10,M.wood);
    const sailShape=new THREE.Shape();sailShape.moveTo(-3.1,0);sailShape.lineTo(3.1,0);sailShape.lineTo(2.55,-4.3);sailShape.lineTo(-2.55,-4.3);sailShape.closePath();
    mesh(ship,own(new THREE.ShapeGeometry(sailShape)),M.shadowCloth,0,7.9,-.5);
    for(let i=0;i<3;i++){actor(ship,'Oceanus-crew-'+i,(i%2?.65:-.6),1.26,-3.5+i*3.0,1.67,.2+i*.6,M.shadowCloth);counts.crewFigures++;}
    batch(ship,false);
    const shipY=ship.position.y,shipZ=ship.position.z;
    animations.push(t=>{ship.position.y=shipY+Math.sin(t*.48)*.085;ship.position.z=shipZ+Math.sin(t*.12)*.8;ship.rotation.z=Math.sin(t*.35)*.014;});
  }

  // The Roman entrance is an enclosed lake and a descending cave approach.
  // Its ringed terrain is intentionally unlike the open coastal Taenarum scene.
  {
    const s=stage('avernus','avernus-closed-lake-and-descent');
    const lakeOutline=AVERNUS_LAKE_OUTLINE.map(([x,z])=>[x-s.position.x,z-s.position.z]);
    // A small southeast tongue supports the entire incoming path, including
    // its connection point, without adding a bridge across the closed lake.
    const outer=AVERNUS_GROUND_OUTLINE.map(([x,z])=>[x-s.position.x,z-s.position.z]);
    land(s,'avernus-enclosed-ground',outer,.30,-10,M.earth,[lakeOutline]);
    water(s,lakeOutline,.10,M.lake,-3.35);
    for(let i=0;i<18;i++){
      const a=i/18*Math.PI*2,x=Math.cos(a)*26.5,z=Math.sin(a)*26;
      if(x>8&&z>-22)continue;
      const h=5+i%4*2.2;rock(s,i%3?M.rock:M.dark,x,h*.4,z,[3.6,h*.6,4.0]);
    }
    for(const [x,z,h]of [[-28,8,13],[-24,-17,16],[27,5,12],[21,23,11],[-17,26,10],[26,-22,14]])tree(s,x,.3,z,h,false);
    paving(s,[[23,.45,28],[27,.45,15],[25,.45,1],[20,2.2,-11],[12,3.55,-17],[4,4.2,-19]],3.6,M.cut,true);
    for(let i=0;i<8;i++){
      const t=i/7,x=4-t*6,z=-19-t*9,y=4.2-t*3.1;
      const o=box(s,4.2,.42,1.7,M.stone,x,y-.21,z);o.rotation.y=.59;
      box(s,4.3,Math.max(.15,y-.3),1.8,M.rock,x,(y+.3)/2,z).rotation.y=.59;
    }
    for(const [x,z,h,sx]of [[-12,-27,21,6],[8,-28,25,6],[-2,-33,24,12]])rock(s,M.dark,x,h*.43,z,[sx,h*.57,5.6]);
    rock(s,M.rock,-2,19,-27,[13,5,6]);box(s,11.8,12.5,.1,M.void,-2,7.0,-28.4);box(s,11.6,.16,5,M.dark,-2,1.04,-27);
    for(const x of [-7.5,3.5]){box(s,.6,3.2,.65,M.rock,x,2.7,-22);cylinder(s,.25,.25,M.bronze,x,4.38,-22);rock(s,M.gold,x,4.72,-22,[.19,.5,.17]);}
    batch(s);
    const pair=moving('avernus-Sibyl-and-Aeneas',worldOrigin('avernus'));
    const sibyl=actor(pair,'Sibyl-at-Avernus',9,3.8,-17.3,2.04,-.65,M.shadowCloth,{region:'avernus',identity:'cumaean-sibyl',tradition:'Roman literary'});
    rock(sibyl.head,M.cloth,0,.08,-.06,[.23,.29,.22]);sibyl.arms[0].rotation.z=.65;
    const aeneas=actor(pair,'Aeneas-at-Avernus',15,2.95,-13.6,2.15,-.7,M.bone,{region:'avernus',identity:'aeneas',tradition:'Roman literary'});
    rock(aeneas.root,M.mantle,0,1.05,-.20,[.40,.49,.13]);box(aeneas.root,.55,.09,.43,M.bronze,0,.83,0);
    const bough=group('Aeneas-golden-bough',aeneas.arms[1],[.08,-.44,.10]);
    beam(bough,[0,0,0],[.12,.9,.05],.026,M.gold);
    for(let i=0;i<5;i++){const y=.24+i*.13,side=i%2?1:-1;beam(bough,[.06,y,0],[side*.27,y+.18,.02],.016,M.gold);rock(bough,M.gold,side*.23,y+.18,.02,[.10,.17,.035]);}
    aeneas.arms[1].rotation.x=-.92;aeneas.arms[1].rotation.z=-.2;
    animations.push(t=>{sibyl.head.rotation.y=-.12+Math.sin(t*.21)*.075;sibyl.arms[0].rotation.x=-.6+Math.sin(t*.29)*.06;aeneas.head.rotation.y=Math.sin(t*.18)*.07;aeneas.arms[1].rotation.x=-.92+Math.sin(t*.25)*.045;});
    const waterlines=moving('avernus-lake-ripples',worldOrigin('avernus')),ripples=[];
    for(let i=0;i<8;i++){const o=box(waterlines,3+i%3*2,.018,.07,M.flow,-12+i%4*7,.14,-4+Math.floor(i/4)*10);ripples.push({o,x:o.position.x,z:o.position.z,phase:i,w:o.scale.x});}
    animations.push(t=>{for(const {o,x,z,phase,w}of ripples){o.position.x=x+Math.sin(t*.2+phase)*.45;o.position.z=z+Math.sin(t*.14+phase)*.25;o.scale.x=w*(.9+Math.sin(t*.27+phase)*.1);}});
  }

  // A Roman myrtle landscape of distance and refusal. Dido turns away; no
  // wound, combat, punitive task or morality score is added to the encounter.
  {
    const s=stage('mourning-fields','roman-myrtle-fields-of-mourning');
    const outline=[[-46,-11],[-40,-34],[-20,-43],[17,-42],[39,-29],[46,-3],[40,33],[14,39],[-21,35],[-42,20]];
    land(s,'mourning-myrtle-ground',outline,0,-8,M.earth);
    polygon(s,[[-27,25],[-17,28],[-8,11],[-4,-1],[-12,-13],[-28,-31],[-32,-26],[-17,-8],[-13,6]],.025,M.ash,-3.05);
    paving(s,[[36,.15,30],[23,.15,22],[8,.15,8],[-7,.15,-3],[-18,.15,-15]],2.6,M.stone);
    for(const [i,x,z]of [[0,-38,-20],[1,-30,-34],[2,-19,-36],[3,-4,-37],[4,15,-34],[5,31,-27],[6,39,-11],[7,37,6],[8,27,22],[9,12,32],[10,-8,31],[11,-28,27],[12,-39,9],[13,-39,-4],[14,-20,-6],[15,-15,-18],[16,0,-18],[17,21,-8],[18,18,4],[19,-27,9]])tree(s,x,.02,z,6.4+i%4*1.2,true);
    for(const [i,x,z]of [[0,-28,-19],[1,-31,-23],[2,27,-20],[3,29,-24],[4,34,13],[5,31,16],[6,-20,20],[7,-23,23],[8,6,-32]]){
      actor(s,'Mourning-distant-shade-'+i,x,.07,z,1.66+i%3*.05,i*.73,M.shadowCloth);counts.distantShades++;
    }
    batch(s);
    const pair=moving('mourning-Dido-and-Aeneas',worldOrigin('mourning-fields'));
    const dido=actor(pair,'Dido-turning-away',-7,.15,-3,2.06,.65,M.mourning,{region:'mourning-fields',identity:'dido',tradition:'Roman literary'});
    rock(dido.head,M.dark,0,.08,-.09,[.22,.26,.18]);rock(dido.root,M.shadowCloth,0,1.05,-.21,[.38,.54,.12]);
    const aeneas=actor(pair,'Aeneas-in-Mourning',8,.15,8,2.15,-2.2,M.bone,{region:'mourning-fields',identity:'aeneas',tradition:'Roman literary'});
    rock(aeneas.root,M.mantle,0,1.05,-.20,[.4,.49,.13]);box(aeneas.root,.55,.09,.43,M.bronze,0,.83,0);
    animations.push(t=>{const turn=(1-Math.cos(t*.16))*.5;dido.root.rotation.y=.65-turn*2.9;dido.head.rotation.y=-.12*turn;aeneas.arms[0].rotation.x=-.38+Math.sin(t*.23)*.065;aeneas.head.rotation.y=.06+Math.sin(t*.18)*.06;});
    const leaves=moving('mourning-myrtle-leaf-drift',worldOrigin('mourning-fields')),drift=[];
    for(let i=0;i<9;i++){const o=rock(leaves,M.leafLight,-22+i*5.1,2+i%3*.5,-17+i%4*8,[.18,.055,.11]);drift.push({o,x:o.position.x,z:o.position.z,phase:i/9});}
    animations.push(t=>{for(const {o,x,z,phase}of drift){const p=(t*.035+phase)%1;o.position.set(x+Math.sin(t*.12+phase*7)*.7,.25+(1-p)*2.9,z+Math.sin(p*Math.PI)*.8);o.rotation.y=t*.17+phase*6;}});
  }

  function update(time=0,_delta=0,motion=true) {
    if(disposed||!motion||!Number.isFinite(time))return;
    elapsed=Math.max(0,time);for(const animate of animations)animate(elapsed);root.updateMatrixWorld(true);
  }
  function getInfo() {
    let triangles=0,staticTriangles=0,staticMeshes=0,movingTriangles=0,movingMeshes=0;
    staticRoot.traverse(o=>{if(o.isMesh){staticMeshes++;staticTriangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;}});
    for(const group of motionRoots)group.traverse(o=>{if(o.isMesh){movingMeshes++;movingTriangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;}});
    triangles=staticTriangles+movingTriangles;
    return {regions:[...sceneRegions],...counts,triangles,staticTriangles,movingTriangles,staticMeshes,movingMeshes,movingRoots:motionRoots.length,actors:actorRecords.map(a=>({...a,position:[...a.position]})),supports:supportRecords.map(s=>({...s,outline:s.outline.map(p=>[...p])})),elapsed,disposed};
  }
  function dispose() {
    if(disposed)return;disposed=true;root.removeFromParent();
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    geometries.clear();materials.clear();animations.length=0;root.clear();
  }
  update(0);return {root,staticRoot,motionRoots,occluders,update,getInfo,dispose};
}
