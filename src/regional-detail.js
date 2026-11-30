import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { riverCenterZ } from './world-layout.js';

// Art-directed additions on existing surfaces, in world units. These are
// designed environmental props, not archaeological reconstructions, new
// mythological characters, or extra independent camera destinations.
const zA=riverCenterZ(-88);
const site=(id,region,kind,position,rotation=0,scale=1,order=0)=>Object.freeze({id,region,kind,position:Object.freeze(position),rotation,scale,order});
export const DETAIL_SITES=Object.freeze([
  site('threshold-west-cut-stone','threshold','portal-remnant',[-144,.60,115],.12,1.15),
  site('threshold-east-cut-stone','threshold','portal-remnant',[-116,.60,115],-.12,.92),
  site('acheron-near-bollard','acheron','mooring',[-103.5,.80,zA+12.9],0,.8),
  site('acheron-far-bollard','acheron','mooring',[-74.5,3.60,zA-12.5],Math.PI,.8),
  site('cerberus-west-pylon-stonework','cerberus-gate','gate-ashlar',[-83.76,3.4,26.29]),
  site('cerberus-east-pylon-stonework','cerberus-gate','gate-ashlar',[7.76,3.4,26.29]),
  site('cerberus-west-guard-post','cerberus-gate','guard-marker',[-51,3.40,37.5],0,1.25),
  site('cerberus-east-guard-post','cerberus-gate','guard-marker',[-25,3.40,37.5],0,1.25),
  site('judgement-court-inlay','judgement','inlay',[24,3.52,3.0],0,1.1),
  site('judgement-west-vessel','judgement','vessel-cluster',[5,3.4,-5.5],.3,.85),
  site('asphodel-flowering-drift','asphodel','flower-drift',[-64,3.4,-39],.5,1.15),
  site('asphodel-silent-bank','asphodel','flower-drift',[-117,3.4,-22],-.3,.95),
  site('palace-west-pylon-masonry','palace','palace-ashlar',[-29,25.1,-147.46]),
  site('palace-east-pylon-masonry','palace','palace-ashlar',[69,25.1,-147.46]),
  site('palace-west-court-mosaic','palace','inlay',[-7,28.015,-116],Math.PI/2,1.25,-2.8),
  site('palace-east-court-mosaic','palace','inlay',[47,28.015,-116],Math.PI/2,1.25,-2.8),
  site('palace-west-vessel-ensemble','palace','royal-vessels',[-12,28.02,-128],.2,1.35),
  site('palace-east-vessel-ensemble','palace','royal-vessels',[52,28.02,-128],-.2,1.35),
  site('grove-offering-vessels','persephone-garden','vessel-cluster',[-190.8,3.4,-18.5],.5,.75),
  site('grove-low-leaf-litter','persephone-garden','leaf-bed',[-204,3.4,-11],-.25,.8),
  site('styx-silver-witness-plinth','styx','silver-plinth',[118.6,3.4,-159.5],-.25,1.0),
  site('cocytus-exposed-strata','cocytus','cold-strata',[-223.0,3.4,-55],.15,1.0),
  site('unburied-shore-offerings','unburied-shore','vessel-cluster',[-217,.60,129],.2,.65),
  site('tartarus-threshold-bronze-west','tartarus','bronze-studs',[100.6,6.1,10.34],0,1.2),
  site('titan-prison-west-rivets','titan-prison','bronze-studs',[123.5,-60.5,-4.21],0,2.1,-8.055),
  site('titan-prison-east-rivets','titan-prison','bronze-studs',[154.5,-60.5,-4.21],0,2.1,-8.055),
  site('phlegethon-scorched-bank','phlegethon','scorched-strata',[219.3,3.4,20.0],-.15,1.0),
  site('punishments-fallen-column','punishments','broken-column',[125,3.4,-67],.35,1.35),
  site('sisyphus-weathered-scree','sisyphus-slope','scree',[89.0,3.4,-51],.15,.85),
  site('tantalus-west-court-coping','tantalus-pool','wall-coping',[141.5,4.35,-53],0,1),
  site('tantalus-east-court-coping','tantalus-pool','wall-coping',[168.5,4.35,-53],0,1),
  site('elysium-rest-ensemble','elysium','rest-seat',[-174,16.05,-106],.12,1.1),
  site('elysium-colonnade-base-detail','elysium','vessel-cluster',[-184,17.12,-153.3],.3,.7),
  site('blessed-harvest-tools','isles-blessed','harvest-tools',[-313,6.10,-177],.2,1.0),
  site('blessed-hero-isle-vessels','isles-blessed','vessel-cluster',[-285,9.20,-146],-.3,.8),
  site('night-west-tower-masonry','night-house','night-ashlar',[133,18.1,-122.96]),
  site('night-east-tower-masonry','night-house','night-ashlar',[179,18.1,-122.96]),
  site('night-west-bronze-studs','night-house','bronze-studs',[144.1,24,-118.40],0,2.5),
  site('night-east-bronze-studs','night-house','bronze-studs',[167.9,24,-118.40],0,2.5),
  site('dream-west-pillar-masonry','dream-gates','dream-ashlar',[257,10.1,-284.46]),
  site('dream-east-pillar-masonry','dream-gates','dream-ashlar',[275,10.1,-284.46]),
  site('dream-gate-west-inlay','dream-gates','gold-studs',[259.3,14,-284.16],0,2.0),
  site('dream-gate-east-inlay','dream-gates','gold-studs',[272.7,14,-284.16],0,2.0),
  site('lethe-desiccated-ground','lethe','dry-cracks',[289,4.275,-153],.35,1.4,-2.9),
  site('lethe-weathered-ground','lethe','dry-cracks',[332,4.275,-157],-.45,1.15,-2.9),
  site('memory-west-vessels','mnemosyne','silver-vessels',[173,12.04,-288],.2,.8),
  site('memory-east-vessels','mnemosyne','silver-vessels',[203,12.04,-288],-.2,.8),
  site('acherousia-east-bank-reeds','acherousia','reed-bank',[72,.64,139],.1,.85),
  site('acherousia-north-bank-reeds','acherousia','reed-bank',[20,.64,122],-.2,.9),
  site('taenarum-shrine-offerings','taenarum','vessel-cluster',[-300,1.44,123.5],.1,.65),
  site('oceanus-shore-mooring','oceanus','mooring',[-342,2.61,-92],.2,1.0),
  site('avernus-crater-strata','avernus','cold-strata',[-326,6.30,-278],.7,1.0),
  site('mourning-leaf-litter','mourning-fields','leaf-bed',[-114,10.02,-270],-.35,1.3),
  site('mourning-low-seat','mourning-fields','rest-seat',[-78,10.02,-275],.8,.8),
]);

export function createRegionalDetails({parent,webgl=true}={}){
  if(!parent?.isObject3D)throw new TypeError('Regional details require a Three.js parent');
  const root=new THREE.Group();root.name='art-directed-regional-details';parent.add(root);
  const geometries=new Set(),materials=new Set(),occluders=[];
  const own=g=>{geometries.add(g);return g;};
  const material=color=>{
    const m=webgl?new THREE.MeshStandardMaterial({color,roughness:.91,flatShading:true}):new THREE.MeshLambertMaterial({color,flatShading:true});
    materials.add(m);return m;
  };
  const M={
    basalt:material('#33342f'),cut:material('#57574b'),stone:material('#85816c'),bone:material('#cbbfa7'),
    dark:material('#252521'),bronze:material('#8c714b'),gold:material('#b79b63'),silver:material('#a9b5b0'),
    clay:material('#865d47'),clayDark:material('#5e4d3e'),wood:material('#514237'),rope:material('#9a8b6c'),
    moss:material('#687059'),leaf:material('#8f9476'),grain:material('#b5a277'),flower:material('#c9c2a8'),
    ember:material('#9a4c34'),ash:material('#706b5a'),
  };
  const G={
    box:own(new THREE.BoxGeometry()),shaft:own(new THREE.CylinderGeometry(.86,1,1,8)),round:own(new THREE.CylinderGeometry(1,1,1,12)),
    rock:own(new THREE.IcosahedronGeometry(1,0)),ring:own(new THREE.TorusGeometry(1,.13,4,12)),
    jar:own(new THREE.LatheGeometry([[.20,0],[.30,.07],[.42,.25],[.43,.48],[.30,.69],[.15,.81],[.14,.94],[.20,1],[.14,1],[.10,.91]].map(([r,y])=>new THREE.Vector2(r,y)),12)),
    bowl:own(new THREE.LatheGeometry([[.10,0],[.26,.04],[.46,.20],[.50,.34],[.48,.36],[.43,.32],[.36,.18],[.12,.10],[.10,0]].map(([r,y])=>new THREE.Vector2(r,y)),12)),
    leaf:own(new THREE.OctahedronGeometry(1,0)),
  };
  function mesh(p,g,m,x=0,y=0,z=0,scale=[1,1,1]){
    const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(...scale);o.castShadow=o.receiveShadow=webgl;p.add(o);return o;
  }
  const box=(p,w,h,d,m,x=0,y=0,z=0)=>mesh(p,G.box,m,x,y,z,[w,h,d]);
  const cyl=(p,r,h,m,x,y,z,taper=false)=>mesh(p,taper?G.shaft:G.round,m,x,y,z,[r,h,r]);
  const rock=(p,m,x,y,z,s)=>mesh(p,G.rock,m,x,y,z,s);
  function beam(p,a,b,width,m){
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);
    const o=box(p,width,delta.length(),width,m);o.position.copy(from).add(to).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;
  }
  function ring(p,m,x,y,z,r,flat=false){
    const o=mesh(p,G.ring,m,x,y,z,[r,r,r]);if(flat)o.rotation.x=Math.PI/2;return o;
  }
  function amphora(p,x,z,s,mat=M.clay,base=0){
    mesh(p,G.jar,mat,x,base,z,[s,s,s]);cyl(p,.19*s,.055*s,M.bronze,x,base+s*.975,z);
    for(const side of [-1,1]){
      const handle=ring(p,mat,x+side*.27*s,base+.69*s,z,.17*s);
      handle.scale.set(.12*s,.20*s,.11*s);
    }
    // Narrow banding and a foot, no fake inscriptions.
    cyl(p,.32*s,.055*s,M.clayDark,x,base+.10*s,z);
    cyl(p,.405*s,.045*s,M.clayDark,x,base+.43*s,z);
  }
  function bowl(p,x,z,s,mat=M.clay,base=0){
    mesh(p,G.bowl,mat,x,base,z,[s,s,s]);ring(p,M.bronze,x,base+.34*s,z,.47*s,true);
  }
  function lowBench(p,x,z,w=3,mat=M.cut){
    for(const side of [-1,1])box(p,.55,.44,.72,mat,x+side*(w*.34),.22,z);
    box(p,w,.20,.88,M.stone,x,.54,z);box(p,w*.96,.05,.80,M.bone,x,.665,z);
  }
  function rockLayers(p,mat=M.cut,hot=false){
    // Irregular, overlapping bedding planes follow the bank rather than a
    // stack of identical cubes. Their tops stay below the scenic landmarks.
    for(let i=0;i<5;i++){
      const x=-1.65+i*.83,z=Math.sin(i*1.6)*.52,h=.28+(i%3)*.17;
      const base=rock(p,i%2?M.basalt:mat,x,h*.53,z,[.85,h,.60]);base.rotation.y=i*.44;
      const slab=box(p,1.15,.09,.62,i%2?M.stone:mat,x+.1,h*.91,z-.12);slab.rotation.set(.05*Math.cos(i),i*.25,.07*Math.sin(i));
      if(hot)beam(p,[x-.35,h*.55,z+.43],[x+.42,h*.68,z+.34],.035,M.ember);
    }
  }
  function portalRemnant(p){
    box(p,2.2,.22,1.8,M.basalt,0,.11,0);
    for(let row=0;row<4;row++)for(let col=0;col<2;col++){
      const w=row===3?.68:.90,xx=(col-.5)*.98+(row%2?.13:-.13);
      box(p,w,.36,.95-(row%2)*.08,row%2?M.stone:M.cut,xx,.40+row*.38,-.08);
    }
    box(p,2.05,.14,1.15,M.bone,0,1.83,-.08);
    for(const x of [-.65,.65])box(p,.09,.76,.08,M.dark,x,1.05,.43);
    rockLayers(p);
  }
  function guardMarker(p){
    box(p,1.75,.22,1.75,M.basalt,0,.11,0);box(p,1.3,.18,1.3,M.cut,0,.31,0);
    cyl(p,.49,.95,M.stone,0,.875,0,true);cyl(p,.62,.18,M.bone,0,1.44,0);
    box(p,1.32,.11,1.32,M.cut,0,1.59,0);
    mesh(p,G.bowl,M.bronze,0,1.65,0,[.90,.90,.90]);
    for(let i=0;i<6;i++)cyl(p,.04,.32,M.bronze,Math.sin(i*Math.PI/3)*.42,1.91,Math.cos(i*Math.PI/3)*.42);
  }
  function inlay(p){
    // Broken meander-like inset with a narrow enclosing band. All geometry
    // is a few centimetres above the designed pavement, not a blocking slab.
    for(let i=0;i<9;i++){
      const x=(i-4)*.68;
      box(p,.65,.028,.75,i%2?M.stone:M.cut,x,.025,0);
      box(p,.56,.035,.075,M.bone,x,.047,-.36);
      box(p,.075,.035,.46,M.bronze,x-.25,.047,-.12);
      box(p,.39,.035,.075,M.bronze,x-.08,.047,.08);
    }
    for(const z of [-.46,.46])box(p,6.20,.038,.075,M.bone,0,.043,z);
  }
  function mooring(p){
    // Low wooden cleat, iron-coloured ring, and rope coiled on the deck.
    box(p,.75,.10,.65,M.wood,0,.05,0);
    cyl(p,.21,.65,M.wood,0,.37,0,true);cyl(p,.30,.15,M.bronze,0,.72,0);
    box(p,.76,.18,.21,M.wood,0,.57,0);
    ring(p,M.bronze,0,.42,.23,.15);
    for(let i=0;i<4;i++){const o=ring(p,M.rope,.75,.048+i*.017,.12,.33-i*.064,true);o.scale.z=.66;}
    beam(p,[.75,.09,.36],[.32,.24,.14],.052,M.rope);beam(p,[.32,.24,.14],[.1,.48,.21],.052,M.rope);
  }
  function vesselCluster(p,variant){
    const silver=variant==='silver-vessels';
    const royal=variant==='royal-vessels';
    const mat=silver?M.silver:royal?M.bronze:M.clay;
    if(royal)box(p,2.75,.18,1.60,M.cut,0,.09,0);
    const base=royal?.18:0;
    amphora(p,-.75,-.10,royal?1.38:.88,mat,base);
    amphora(p,.30,-.45,royal?.91:.64,royal?M.gold:M.clayDark,base);
    bowl(p,.72,.40,royal?1.0:.68,silver?M.silver:M.clay,base);
    box(p,.58,.08,.42,M.cut,-.02,base+.04,.44);
  }
  function leafBed(p,flowers){
    for(let i=0;i<26;i++){
      const a=i*2.399963,r=.20+Math.sqrt(i/26)*2.1,x=Math.cos(a)*r,z=Math.sin(a)*r*.68;
      const o=mesh(p,G.leaf,i%3?M.leaf:M.moss,x,.045,z,[.15+(i%3)*.04,.024,.075]);o.rotation.y=a;
      if(flowers&&i%2===0){
        beam(p,[x,.025,z],[x+.08,.31+i%3*.055,z+.02],.025,M.moss);
        for(let j=0;j<4;j++){const b=j*Math.PI/2;mesh(p,G.leaf,M.flower,x+.08+Math.cos(b)*.085,.35+i%3*.055,z+.02+Math.sin(b)*.085,[.09,.025,.038]).rotation.y=-b;}
      }
    }
  }
  function reeds(p){
    for(let i=0;i<13;i++){
      const a=i*2.39996,r=.22+Math.sqrt(i/13)*.84,x=Math.cos(a)*r,z=Math.sin(a)*r*.48,h=.5+(i%5)*.15;
      beam(p,[x,0,z],[x+.08,h,z+.07],.034,M.moss);
      mesh(p,G.leaf,M.grain,x+.08,h+.03,z+.07,[.05,.14,.05]);
      if(i%2===0)beam(p,[x,h*.4,z],[x+.20,h*.7,z+.12],.027,M.leaf);
    }
  }
  function restSeat(p){lowBench(p,-.45,0,2.8);amphora(p,1.35,.35,.60);bowl(p,1.35,-.3,.62);leafBed(p,false);}
  function studs(p,m){
    for(let i=0;i<5;i++){
      const y=i*1.65;
      const plate=cyl(p,.14,.055,m,0,y+.18,0);plate.rotation.x=Math.PI/2;
      const boss=rock(p,m,0,y+.18,.052,[.11,.11,.08]);boss.rotation.y=i*.42;
      for(const x of [-.16,.16])box(p,.04,.04,.065,M.dark,x,y+.18,.025);
    }
  }
  function ashlarFace(p,kind){
    // Mid-scale articulation on the actual existing pylon face. Broad,
    // irregular blocks and restrained narrow joints keep the architecture
    // monumental; there is no duplicate wall or full decal over the gate.
    const profiles={
      'gate-ashlar':{w:5.54,h:20.0,rows:6,cols:2,accent:M.stone},
      'palace-ashlar':{w:8.45,h:47.7,rows:8,cols:3,accent:M.bronze},
      'night-ashlar':{w:13.65,h:42.7,rows:8,cols:3,accent:M.cut},
      'dream-ashlar':{w:3.88,h:25.7,rows:7,cols:2,accent:M.gold},
    };
    const {w,h,rows,cols,accent}=profiles[kind],rowH=h/rows;
    for(let i=1;i<rows;i++){
      const y=i*rowH;
      box(p,w,.062,.07,M.dark,0,y,.025);
      // The light edge is thin and discontinuous, like a dressed stone lip.
      if(i%3!==0)box(p,w*.86,.045,.085,M.cut,-w*.035,y+.065,.034);
      for(let j=1;j<cols;j++){
        const x=-w/2+j*w/cols+(i%2?.15:-.15)*w/cols;
        box(p,.06,rowH*.94,.065,M.dark,x,y-rowH/2,.025);
      }
    }
    for(const side of [-1,1]){
      const x=side*(w*.5-.13);
      box(p,.13,h*.94,.10,M.cut,x,h*.5,.035);
      if(kind==='palace-ashlar'||kind==='dream-ashlar')box(p,.055,h*.87,.10,accent,x-side*.18,h*.5,.049);
    }
    // A lower and upper drafted margin makes the stone courses stop cleanly.
    for(const y of [.35,h-.35])box(p,w,.17,.13,accent,0,y,.04);
  }
  function build(p,kind){
    if(kind.endsWith('-ashlar'))ashlarFace(p,kind);
    else if(kind==='portal-remnant')portalRemnant(p);
    else if(kind==='guard-marker')guardMarker(p);
    else if(kind==='inlay')inlay(p);
    else if(kind==='mooring')mooring(p);
    else if(['vessel-cluster','royal-vessels','silver-vessels'].includes(kind))vesselCluster(p,kind);
    else if(kind==='flower-drift'||kind==='leaf-bed')leafBed(p,kind==='flower-drift');
    else if(kind==='silver-plinth'){
      box(p,1.38,.22,1.25,M.basalt,0,.11,0);box(p,1.05,.24,1.02,M.cut,0,.34,0);cyl(p,.42,.78,M.stone,0,.85,0,true);
      cyl(p,.49,.12,M.silver,0,1.30,0);bowl(p,0,0,.86,M.silver,1.36);
    }else if(kind==='cold-strata'||kind==='scorched-strata'||kind==='scree')rockLayers(p,kind==='cold-strata'?M.stone:M.cut,kind==='scorched-strata');
    else if(kind==='bronze-studs'||kind==='gold-studs')studs(p,kind==='bronze-studs'?M.bronze:M.gold);
    else if(kind==='broken-column'){
      for(let i=0;i<4;i++){const o=cyl(p,.38+(i%2)*.055,.56,M.stone,(i-1.5)*.68,.42,Math.sin(i)*.27);o.rotation.set(.10,0,Math.PI/2+.07*i);}
      box(p,1.1,.22,1.1,M.cut,-1.7,.11,.3);rockLayers(p,M.cut);
    }else if(kind==='wall-coping'){
      for(let i=0;i<5;i++){box(p,2.85,.16,2.05,i%2?M.stone:M.cut,0,.08,(i-2)*2.1);box(p,2.65,.05,1.88,M.bone,0,.185,(i-2)*2.1);}
    }else if(kind==='rest-seat')restSeat(p);
    else if(kind==='harvest-tools'){
      bowl(p,-.6,.1,1.35,M.grain);
      for(let i=0;i<9;i++){const a=i*.68;beam(p,[.4,0,.3],[.4+Math.cos(a)*.70,.20+(i%3)*.08,.3+Math.sin(a)*.70],.044,M.grain);}
      amphora(p,.8,-.4,.74);beam(p,[-1.2,.08,-.2],[-.2,.16,-1.3],.075,M.wood);beam(p,[-.2,.16,-1.3],[.05,.16,-1.35],.09,M.bronze);
    }else if(kind==='dry-cracks'){
      for(let i=0;i<10;i++){
        const a=i*2.4,x=Math.cos(a)*Math.sqrt(i+1)*.52,z=Math.sin(a)*Math.sqrt(i+1)*.42;
        beam(p,[x,.025,z],[x+.35*Math.cos(a+.6),.027,z+.35*Math.sin(a+.6)],.035,M.dark);
        beam(p,[x,.025,z],[x+.45*Math.cos(a-1),.027,z+.45*Math.sin(a-1)],.027,M.ash);
      }
    }else if(kind==='reed-bank')reeds(p);
    else throw new Error('Unknown detail kind '+kind);
  }
  let pieces=0;
  for(const entry of DETAIL_SITES){
    const g=new THREE.Group();g.name='detail-'+entry.id;g.userData.regionId=entry.region;g.position.set(...entry.position);g.rotation.y=entry.rotation;g.scale.setScalar(entry.scale);root.add(g);build(g,entry.kind);
    // Material batches remain regional, so one detail group is frustum culled
    // as a unit and SVG never receives thousands of separate little meshes.
    g.updateWorldMatrix(true,true);const inverse=g.matrixWorld.clone().invert(),buckets=new Map(),original=[];
    g.traverse(o=>{
      if(!o.isMesh)return;pieces++;let geo=o.geometry.clone();geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
      if(geo.index){const flat=geo.toNonIndexed();geo.dispose();geo=flat;}
      for(const attr of Object.keys(geo.attributes))if(!['position','normal'].includes(attr))geo.deleteAttribute(attr);
      if(!geo.getAttribute('normal'))geo.computeVertexNormals();
      if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(geo);original.push(o);
    });
    original.forEach(o=>o.removeFromParent());
    for(const [m,parts] of buckets){const geometry=own(mergeGeometries(parts,false));parts.forEach(p=>p.dispose());const o=mesh(g,geometry,m);o.renderOrder=entry.order;}
    occluders.push(g);
  }
  let disposed=false;
  function getInfo(){
    let meshes=0,triangles=0;root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;}});
    return {regions:[...new Set(DETAIL_SITES.map(s=>s.region))],sites:DETAIL_SITES.length,pieces,meshes,triangles,disposed};
  }
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());root.clear();}
  return {root,occluders,getInfo,dispose};
}
