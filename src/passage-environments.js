import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createTartarusCourtGeometry } from './tartarus-court-geometry.js';
import { ascentStairLayout } from './ascent-stair-layout.js';
import { WORLD_PASSAGES, SURFACE_PRECINCTS, TARTARUS_PASSAGE_STEPS, getPortal, getPassage, getPassagePath, samplePassage, tartarusCheckpointLocation, tunnelCheckpointLocation } from './world-passages.js';

// Two surface precincts and five inspectable routes. These section models are
// deliberately separate from the retained exterior tableaux: the host hides
// the old country/cave closures while inspecting an interior. The walkable
// floors, camera and section traveller all use the shared passage definition.
export function createPassageEnvironments({parent,webgl=true}={}) {
  if(!parent?.isObject3D)throw new TypeError('Passages need a Three.js parent.');
  const root=new THREE.Group();root.name='world-passage-environments';parent.add(root);
  const staticRoot=new THREE.Group();staticRoot.name='passage-static-sections';root.add(staticRoot);
  // The covered WebGL vault blocks the exterior sun and its downward faces
  // receive the hemisphere's almost-black ground colour. A steady warm fill
  // keeps the interior stone legible; exterior/section lighting is untouched.
  const interiorFill=webgl?new THREE.AmbientLight('#c9bfa6',1.1):null;
  if(interiorFill){interiorFill.name='covered-passage-interior-fill';interiorFill.visible=false;root.add(interiorFill);}
  const geometries=new Set(),materials=new Set(),occluders=[],motionRoots=[],surfaces=new Map(),routes=new Map();
  let disposed=false,clock=0,mode='underworld',activeId=WORLD_PASSAGES[0].id,progress=0,cursorEnabled=true;
  const own=g=>{geometries.add(g);return g;};
  const mat=(color,basic=false)=>{const options={color,side:THREE.FrontSide};const m=basic?new THREE.MeshBasicMaterial(options):webgl?new THREE.MeshStandardMaterial({...options,roughness:.96,flatShading:true}):new THREE.MeshLambertMaterial({...options,flatShading:true});materials.add(m);return m;};
  const M={rock:mat('#343630'),cut:mat('#68685b'),stone:mat('#99927c'),bone:mat('#d0c2a7'),dark:mat('#222621'),
    // Separate covered masonry from surface and Tartarus materials.
    tunnelWall:mat('#343630'),tunnelVault:mat('#68685b'),tunnelRib:mat('#68685b'),
    soil:mat('#696c55'),wood:mat('#4b4738'),bronze:mat('#8c7651'),red:mat('#a74d39'),water:mat('#2f4640',true),
    glint:mat('#7c9481',true),ember:mat('#ed7050',true),robe:mat('#bcb39a')};
  const G={box:own(new THREE.BoxGeometry()),column:own(new THREE.CylinderGeometry(1,1,1,8)),
    rock:own(new THREE.IcosahedronGeometry(1,0)),head:own(new THREE.OctahedronGeometry(1,0)),
    robe:own(new THREE.CylinderGeometry(.22,.31,1.25,7))};
  const group=(name,p=staticRoot)=>{const g=new THREE.Group();g.name=name;p.add(g);return g;};
  const mesh=(p,name,g,m,position=[0,0,0],scale=[1,1,1],role='architecture',order=0)=>{
    const o=new THREE.Mesh(g,m);o.name=name;o.position.set(...position);o.scale.set(...scale);
    o.castShadow=o.receiveShadow=webgl;o.renderOrder=order;o.userData.preserveRenderOrder=true;o.userData.passageRole=role;o.userData.passageBaseOrder=order;p.add(o);return o;
  };
  const box=(p,name,position,size,m=M.rock,role='architecture',order=0)=>mesh(p,name,G.box,m,position,size,role,order);
  function beam(p,name,a,b,r,m=M.stone,role='architecture'){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);
    const o=mesh(p,name,G.column,m,A.clone().add(B).multiplyScalar(.5).toArray(),[r,delta.length(),r],role);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;
  }
  function polygon(p,name,outline,y,m,holes=[],role='floor',order=-3.4){
    const shape=new THREE.Shape();outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
    for(const loop of holes){const h=new THREE.Path();loop.forEach(([x,z],i)=>i?h.lineTo(x,-z):h.moveTo(x,-z));h.closePath();shape.holes.push(h);}
    const geo=own(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2));return mesh(p,name,geo,m,[0,y,0],[1,1,1],role,order);
  }
  function geometry(p,name,vertices,m,role,order=0){
    const geo=own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
    return mesh(p,name,geo,m,[0,0,0],[1,1,1],role,order);
  }
  const triangle=(out,a,b,c)=>out.push(...a,...b,...c);
  const quad=(out,a,b,c,d)=>{triangle(out,a,b,c);triangle(out,b,d,c);};
  const upQuad=(out,a,b,c,d)=>{
    const normalY=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(normalY>=0)quad(out,a,b,c,d);else quad(out,a,c,b,d);
  };
  const offset=(p,n,d,y=0)=>[p[0]+n[0]*d,p[1]+y,p[2]+n[2]*d];
  function closedWall(out,a,b,c,d,normal,normalEnd,thickness,capOut=out){
    // Inner face is oriented towards the corridor; the reverse outer face and
    // the exposed section cap are real geometry, not a double-sided solid.
    const cross=new THREE.Vector3().crossVectors(new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
    const wanted=new THREE.Vector3(...normal).negate();
    if(cross.dot(wanted)>=0)quad(out,a,b,c,d);else quad(out,a,c,b,d);
    // Both endpoints use their own shared cross-section normal. Reusing the
    // starting normal at the end creates gaps/overlaps at every curved joint.
    const A=offset(a,normal,thickness),B=offset(b,normalEnd,thickness),C=offset(c,normal,thickness),D=offset(d,normalEnd,thickness);
    if(cross.dot(wanted)>=0)quad(out,A,C,B,D);else quad(out,A,B,C,D);
    upQuad(capOut,c,d,C,D);
  }
  function orientedQuad(out,a,b,c,d,towards){
    const cross=new THREE.Vector3().crossVectors(new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
    const direction=new THREE.Vector3(...towards).sub(new THREE.Vector3(...a));
    if(cross.dot(direction)>=0)quad(out,a,b,c,d);else quad(out,a,c,b,d);
  }
  // Close only the exposed masonry cross-section at a portal. Keep the
  // end faces in the existing wall batches and the central opening clear.
  function wallEnd(out,section,side,low,high,sign){
    const edge=side>0?section.left:section.right,n=section.normal.map(v=>v*side);
    const a=offset(edge,n,0,low),b=offset(edge,n,.45,low);
    const c=offset(edge,n,0,high),d=offset(edge,n,.45,high);
    orientedQuad(out,a,b,c,d,section.center.map((v,k)=>v+section.direction[k]*sign));
  }
  // The upper .10 of each wall overlaps the vault spring. Its end face
  // must not duplicate the coplanar vault end cap. In a covered interior
  // close just the tiny exterior wedge outside the first vault segment.
  function wallSpringEnd(out,section,side,width,sign){
    const edge=side>0?section.left:section.right,n=section.normal.map(v=>v*side);
    const inset=(width/2+.45)*(1-Math.cos(Math.PI/6))*(.10/(3*Math.sin(Math.PI/6)));
    const a=offset(edge,n,.45,3.25),b=offset(edge,n,.45,3.35),c=offset(edge,n,.45-inset,3.35);
    const cross=new THREE.Vector3().crossVectors(new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
    if(cross.dot(new THREE.Vector3(...section.direction))*sign>=0)triangle(out,a,b,c);else triangle(out,a,c,b);
  }
  // The deck used to be a zero-thickness face between two side foundations.
  // Give it a downward-facing soffit, embedded .05 into each existing side
  // foundation. The original walking surface stays the only upward face.
  function deckSoffit(out,a,b,first,last){
    const lower=(p,n,d)=>offset(p,n,d,-.35);
    const A=lower(a.left,a.normal,.50),B=lower(b.left,b.normal,.50);
    const C=lower(a.center,a.normal,0),D=lower(b.center,b.normal,0);
    const E=lower(a.right,a.normal,-.50),F=lower(b.right,b.normal,-.50);
    const down=(p,q,s,t)=>{
      const ny=(q[2]-p[2])*(s[0]-p[0])-(q[0]-p[0])*(s[2]-p[2]);
      if(ny>=0)quad(out,p,s,q,t);else quad(out,p,q,s,t);
    };
    down(A,C,B,D);down(C,E,D,F);
    if(first)orientedQuad(out,offset(a.left,a.normal,.50),offset(a.right,a.normal,-.50),A,E,a.center.map((v,k)=>v-a.direction[k]));
    if(last)orientedQuad(out,offset(b.left,b.normal,.50),offset(b.right,b.normal,-.50),B,F,b.center.map((v,k)=>v+b.direction[k]));
  }
  // Close the exposed side-foundation cross-section at each portal.
  // The existing deck soffit already owns the .45..50 upper overlap.
  function foundationEnd(out,section,side,sign){
    const edge=side>0?section.left:section.right,n=section.normal.map(v=>v*side);
    const towards=section.center.map((v,k)=>v+section.direction[k]*sign);
    for(const [inner,low,high] of [[.45,-2.8,-.35],[.50,-.35,0]]){
      orientedQuad(out,offset(edge,n,inner,low),offset(edge,n,1.15,low),
        offset(edge,n,inner,high),offset(edge,n,1.15,high),towards);
    }
  }
  function arch(p,name,center,normal,width=5.6,spring=3.25,rise=2.55,m=M.cut){
    // The rib centreline follows the inner vault profile, not the outer shell.
    // At width/2+.45 the .64-wide pier is almost completely buried behind
    // the wall, exposing only intermittent edges at diagonal headings.
    const half=width/2,at=(x,y)=>offset(center,normal,x,y);
    const masonry=(label,a,b,width)=>{
      const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);
      const o=box(p,label,A.clone().add(B).multiplyScalar(.5).toArray(),[width,delta.length(),.65],m,'rib');
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;
    };
    for(const side of[-1,1])masonry(name+'-pier-'+side,at(side*half,0),at(side*half,spring),.64);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
      masonry(name+'-voussoir-'+i,at(Math.cos(a)*half,spring+Math.sin(a)*rise),at(Math.cos(b)*half,spring+Math.sin(b)*rise),.58);
    }
  }
  function traveller(p,name){
    const g=group(name,p);g.userData.passageRole='traveller';
    mesh(g,name+'-body',G.robe,M.robe,[0,.745,0],[1,1,1],'traveller');
    mesh(g,name+'-head',G.head,M.bone,[0,1.49,0],[.17,.21,.17],'traveller');
    for(const s of[-1,1]){box(g,name+'-foot-'+s,[s*.12,.055,.04],[.13,.11,.25],M.dark,'traveller');beam(g,name+'-arm-'+s,[s*.27,1.15,0],[s*.30,.74,.04],.055,M.robe,'traveller');}
    return g;
  }
  function batch(container){
    container.updateWorldMatrix(true,true);const inverse=container.matrixWorld.clone().invert(),buckets=new Map(),originals=[];
    container.traverse(o=>{
      if(!o.isMesh)return;let geo=o.geometry.clone();geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
      if(geo.index){const old=geo;geo=geo.toNonIndexed();old.dispose();}
      for(const key of Object.keys(geo.attributes))if(!['position','normal'].includes(key))geo.deleteAttribute(key);
      const role=o.userData.passageRole,key=o.material.uuid+'/'+o.renderOrder+'/'+role;
      if(!buckets.has(key))buckets.set(key,{material:o.material,order:o.renderOrder,role,parts:[]});buckets.get(key).parts.push(geo);originals.push(o);
    });
    originals.forEach(o=>o.removeFromParent());let serial=0;
    for(const {material,order,role,parts}of buckets.values()){
      const combined=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
      if(combined)mesh(container,container.name+'-'+role+'-'+serial++,own(combined),material,[0,0,0],[1,1,1],role,order);
    }
    occluders.push(container);
  }

  // The upper land is entirely in front of the north-facing mouths. No top
  // plane or filled rock block spans the first descending corridor segment.
  for(const plan of SURFACE_PRECINCTS){
    const p=group(plan.id+'-precinct');p.position.set(...plan.origin);p.userData.levelId='surface';surfaces.set(plan.id,p);
    const lake=plan.id==='avernus-surface';
    polygon(p,'surface-ledged-ground',plan.outline,0,M.soil,lake?[plan.water]:[]);
    const skirt=[];
    for(let i=0;i<plan.outline.length;i++){
      const a=plan.outline[i],b=plan.outline[(i+1)%plan.outline.length];
      quad(skirt,[a[0],0,a[1]],[b[0],0,b[1]],[a[0],-7,a[1]],[b[0],-7,b[1]]);
    }
    // The lake is a hole in the ground polygon, not a solid terrain mesh.
    // Close its exposed inner bank down past the waterline, facing the lake.
    // Keep the same cliff batch and leave both horizontal surfaces unchanged.
    if(lake){
      const bankBottom=plan.waterY-plan.origin[1]-.25;
      const centre=plan.water.reduce((sum,[x,z])=>[sum[0]+x/plan.water.length,sum[1]+z/plan.water.length],[0,0]);
      for(let i=0;i<plan.water.length;i++){
        const a=plan.water[i],b=plan.water[(i+1)%plan.water.length];
        orientedQuad(skirt,[a[0],0,a[1]],[b[0],0,b[1]],
          [a[0],bankBottom,a[1]],[b[0],bankBottom,b[1]],[centre[0],bankBottom/2,centre[1]]);
      }
    }
    // Explicit opposing normals make the outside cliff visible from either
    // section side without relying on hidden underside faces of closed boxes.
    geometry(p,'surface-exposed-cliff',skirt,M.rock,'support',-5);
    polygon(p,lake?'avernus-upper-lake':'taenarum-upper-sea',plan.water,plan.waterY-plan.origin[1],M.water,[],'water',-4.5);
    // Set the .65-deep piers fully onto the upper precinct. At z=0
    // half of each base overhangs the open cliff in surface-only mode.
    arch(p,'surface-mouth',[0,0,.35],[1,0,0],7.4,5.5,2.7,lake?M.rock:M.cut);
    // Twin rock cheeks have a true seven-unit-wide interval between them.
    // The taller faceted rock is seated below the ledge just like its
    // neighbours; a centre at y=6 leaves its underside floating above it.
    for(const side of[-1,1])for(let i=0;i<3;i++)mesh(p,'mouth-rock-cheek',G.rock,i%2?M.cut:M.rock,[side*(8+i*5),4+i%2*.7,1+i*.9],[3.7,5+i%2,3.2],'landmark');
    for(const side of[-1,1]){box(p,'entrance-brazier',[side*5.1,.7,3],[.5,1.4,.5],M.bronze);mesh(p,'entrance-flame',G.rock,M.ember,[side*5.1,1.7,3],[.2,.42,.2],'light');}
    if(!lake){
      // Maritime shrine and coast are an identity cue, not an excavated plan.
      box(p,'coastal-shrine-step',[18,.18,17],[12,.36,10],M.stone,'floor',-3.2);
      for(const x of[14,22])for(const z of[14,20]){mesh(p,'shrine-column',G.column,M.bone,[x,2.65,z],[.35,5,.35]);box(p,'shrine-capital',[x,5.2,z],[1,.3,1],M.stone);}
      box(p,'shrine-lintel',[18,5.6,17],[10,.5,8],M.cut);
      // Seat the two front pediment rafters inside the lintel, including their
    // full circular end caps. The previous eaves ended outside its footprint.
    for(const side of[-1,1])beam(p,'shrine-roof',[18,7.3,13.3],[18+side*4.7,5.60,13.3],.22,M.bone);
      // Seat the bronze shaft .02 into the .36-high shrine step.
      beam(p,'coastal-trident',[18,.34,17],[18,3.8,17],.06,M.bronze);
      for(const x of[-.3,0,.3]){beam(p,'trident-branch',[18,3,17],[18+x,3.4,17],.04,M.bronze);beam(p,'trident-tip',[18+x,3.4,17],[18+x,4.1,17],.04,M.bronze);}
      for(let i=0;i<6;i++)box(p,'coastal-wave',[i*10-26,-1.17,44+i%2*7],[7,.025,.10],M.glint,'water',-4.4);
    }else{
      for(let i=0;i<11;i++){
        const a=.25+i*Math.PI*1.5/10,x=Math.cos(a)*27,z=27+Math.sin(a)*24;
        if(z<6)continue;mesh(p,'crater-rim-rock',G.rock,i%2?M.rock:M.cut,[x,2.2+i%3,z],[3.3,3.3+i%3,3.2],'landmark');
      }
      for(const [x,z]of[[25,10],[-26,14],[22,44]]){
        beam(p,'avernus-tree-trunk',[x,0,z],[x,10,z],.25,M.wood);
        mesh(p,'avernus-cypress',G.rock,M.soil,[x,7,z],[2.2,5.6,2.2],'landmark');
      }
      // A clear rim walk reaches the cave without crossing the lake.
      for(let i=0;i<7;i++)box(p,'avernus-rim-stone',[23-i*3.3,.08,8-i*.9],[2.7,.16,2.4],M.stone,'floor',-3.2);
    }
    traveller(p,'surface-scale-witness').position.set(-7.5,0,8);
    batch(p);
  }

  function landingContext(passage,container){
    const id=passage.id;
    if(id==='taenarum-descent'){
      // The detached landing omits regional terrain. Give both cheeks a shared
      // footing overlapping the underside of the retained deck, below its top.
      box(container,'taenarum-landing-footing',[-321,.07,109],[17.2,1,9.2],M.rock,'support',-5);
      box(container,'retained-taenarum-cave-floor',[-321,.67,109],[11.8,.25,9],M.dark,'floor',-3.4);
      // Continue the deck without coplanar overlap at its rear edge.
      // Clip the diagonal walk to z=113.5, the actual end of the landing.
      // Its separate stone foundation meets the existing footing at 113.6.
      const ax=-321,az=113,bx=-315,bz=130,half=4.1/2;
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length;
      function walkPrism(start,low,high,inset=0){
        const w=half-inset;
        const at=(z,side)=>[ax+(z-az)*dx/dz+side*w/nx,z];
        const end=side=>[bx-inset*dx/length+side*w*nx,bz-inset*dz/length+side*w*nz];
        const loop=[at(start,-1),at(start,1),end(1),end(-1)];
        const mid=loop.reduce((sum,[x,z])=>[sum[0]+x/4,sum[1]+z/4],[0,0]);
        const point=([x,z],y)=>[x,y,z],out=[];
        const [a,b,c,d]=loop;
        upQuad(out,point(a,high),point(b,high),point(d,high),point(c,high));
        orientedQuad(out,point(a,low),point(b,low),point(d,low),point(c,low),[mid[0],low-1,mid[1]]);
        // The leading face is internal to the existing landing/footing.
        for(let i=1;i<4;i++){
          const q=loop[i],v=loop[(i+1)%4];
          orientedQuad(out,point(q,low),point(v,low),point(q,high),point(v,high),
            [q[0]+v[0]-mid[0],(low+high)/2,q[1]+v[1]-mid[1]]);
        }
        return out;
      }
      geometry(container,'taenarum-exit-walk',walkPrism(113.5,.545,.795),M.stone,'floor',-3.3);
      // Recess the footing slightly to avoid coplanar side faces where it
      // embeds .025 into the deck. Same material/order/role as the old footing.
      geometry(container,'taenarum-exit-footing',walkPrism(113.6,-.43,.57,.08),M.rock,'support',-5);
      for(const x of[-328,-314])box(container,'taenarum-lower-cheek',[x,4.2,109],[2.5,8,5],M.rock,'landmark');
    }else if(id==='avernus-descent'){
      // Extend beneath both cheeks, including their rear metre beyond the deck.
      box(container,'avernus-landing-footing',[-305,6.52,-321.5],[17.2,1,7],M.rock,'support',-5);
      box(container,'retained-avernus-cave-floor',[-305,7.04,-322],[11.6,.16,5],M.dark,'floor',-3.4);
      // The isolated stair loses the regional ground and its solid risers.
      // Keep its eight heights and spacing; move the whole flight .6 along
      // its uphill heading so tread 6 no longer intrudes on the tunnel exit.
      const stairAngle=.59,shift=.6,dx=Math.sin(stairAngle)*shift,dz=Math.cos(stairAngle)*shift;
      box(container,'avernus-stair-foundation',[-302+dx,5.97,-318.5+dz],[4.4,.7,12.8],M.rock,'stair-support',-5).rotation.y=stairAngle;
      for(let i=0;i<8;i++){
        const t=i/7,x=-299-t*6+dx,z=-314-t*9+dz,y=10.2-t*3.1;
        box(container,'retained-avernus-tread-'+i,[x,y-.21,z],[4.2,.42,1.7],M.stone,'floor').rotation.y=stairAngle;
        // Seat the tread .10 into a solid riser and the riser .02 into
        // the common plinth. Its top stays below the walking surface.
        const base=6.3,top=y-.32;
        box(container,'avernus-tread-riser-'+i,[x,(base+top)/2,z],[4.3,top-base,1.8],M.rock,'stair-support',-5).rotation.y=stairAngle;
      }
      for(const x of[-312,-298])box(container,'avernus-lower-cheek',[x,11,-321],[2.5,8,5],M.rock,'landmark');
    }else if(id==='psyche-katabasis'){
      // The isolated landing has no regional terrain underneath. Seat the
      // thin deck on a recessed masonry plinth down to the tunnel foundation
      // datum (arrival floor 5.15 minus 2.8). Embed .025 into the deck.
      box(container,'psyche-arrival-footing',[-322,3.6625,290],[14.84,2.625,11.84],M.rock,'support',-5);
      box(container,'psyche-arrival-platform',[-322,5.05,290],[15,.20,12],M.cut,'floor',-3.4);
      // All three props stand on the arrival deck (top y=5.15). The
      // former markers missed its lateral edges by .15; the bench floated .10 above it.
      for(const x of[-329,-315])box(container,'psyche-landing-waymark',[x,7.3,294],[.7,4.3,.7],M.bone,'landmark');
      box(container,'psyche-empty-resting-bench',[-328,5.7,289],[2.7,1.1,1.1],M.stone,'landmark');
    }else if(id==='orpheus-return'){
      // Reuse the regional stair layout in the isolated passage as well.
      // Keep each front edge and top; trim only the buried rear overlap.
      const steps=ascentStairLayout(8.05);
      for(let i=22;i<steps.length;i++){
        const {height,depth,z,top}=steps[i];
        box(container,'retained-orpheus-tread-'+i,[-136,top-height/2,236+z],[8.1,height,depth],M.stone,'floor');
      }
      // Match the retained regional landing: its front touches tread 27
      // at z=218.84; the isolated passage has no regional terrain beneath it.
      const landingTop=8.05+.20+27*.32,landingFront=256-27*1.35-1.42/2,landingBack=212.6;
      // The stair and its adjacent landing share stone, visibility and depth.
      // Use the same face-depth order so both fit one static floor batch.
      box(container,'orpheus-open-gate-landing',[-136,(8.05+landingTop)/2,(landingBack+landingFront)/2],[18.2,landingTop-8.05,landingFront-landingBack],M.stone,'floor');
      // Keep the lintel overlap and upper silhouette; seat both piers on the deck.
      const pierTop=31.6;
      for(const side of[-1,1])box(container,'orpheus-open-gate-pier',[-136+side*7.4,(pierTop+landingTop)/2,215],[3.4,pierTop-landingTop,4.8],M.rock,'landmark');
      box(container,'orpheus-open-gate-lintel',[-136,32.75,215],[18.5,2.5,5],M.cut,'landmark');
    }
  }

  for(const passage of WORLD_PASSAGES){
    const p=group('passage-'+passage.id);p.userData.passageId=passage.id;
    const floorRoot=group(passage.id+'-floor',p),wallRoot=group(passage.id+'-cutaway',p),contextRoot=group(passage.id+'-landing-context',p),rimRoot=group(passage.id+'-rim-context',p);
    const interiorShellRoot=group(passage.id+'-covered-interior',p);
    const record={root:p,floorRoot,wallRoot,contextRoot,rimRoot,interiorShellRoot};routes.set(passage.id,record);
    const path=getPassagePath(passage.id);
    if(passage.floorKind==='retained-treads'){
      box(rimRoot,'retained-tartarus-threshold',[97.4,3.14,5],[12,.55,6.5],M.stone,'floor');
      for(const z of[.8,9.2]){
        // The isolated rim omits the mainland: give each pier its own stone
        // plinth. Its top is 0.015 below the threshold to avoid coplanar faces.
        box(rimRoot,'tartarus-rim-pier-plinth',[100.6,3.125,z],[2.7,.55,2.7],M.stone,'floor');
        box(rimRoot,'retained-tartarus-rim-pier',[100.6,10.9,z],[2.2,15,2.2],M.cut,'landmark');
        // Keep the capital's lower face at 18.2 and seat it into the lintel.
        box(rimRoot,'retained-tartarus-rim-capital',[100.6,18.8,z],[2.7,1.2,2.7],M.bronze,'landmark');
      }
      box(rimRoot,'retained-tartarus-rim-lintel',[100.6,20.2,5],[3.5,1.8,12.3],M.stone,'landmark');
      for(const step of TARTARUS_PASSAGE_STEPS){
        const [x,y,z]=step.position;
        box(step.index<8?rimRoot:floorRoot,'retained-tartarus-tread-'+step.index,[x,y-step.thickness/2,z],[step.width,step.thickness,step.depth],step.index%11===0?M.stone:M.cut,'floor').rotation.y=step.rotationY;
        if(step.index%7===0){const t=step.index/129,a=Math.PI-t*Math.PI*2.08,r=37.3-t*7.6+1.55;
          box(wallRoot,'retained-tartarus-rail-post',[139+Math.cos(a)*r,y+.75,5+Math.sin(a)*r*.79],[.32,1.5,.32],M.bronze,'rail');}
      }
      mesh(contextRoot,'retained-titan-prison-court',own(createTartarusCourtGeometry()),M.cut,[139,-64.2,-2],[1,1,1],'floor',-3.4);
      // The isolated court has no regional ground: seat a recessed plinth
      // on the final pit floor (-68.6), inside its elliptical footprint.
      // Preserve the walking deck, and share its existing material/order batch.
      box(contextRoot,'titan-prison-court-footing',[139,-67.1,-2],[54,3.05,26],M.cut,'floor',-3.4);
      // Retain the original prison gate capitals from depths-environments:
      // each bridges the 1.6-unit gap between its pier and the lintel.
      for(const x of[123.5,154.5]){
        box(contextRoot,'prison-landing-gate-pier',[x,-47.3,-7],[4.5,31,5.5],M.rock,'landmark');
        box(contextRoot,'prison-landing-gate-capital',[x,-31.1,-7],[5.4,1.8,6],M.stone,'landmark');
      }
      box(contextRoot,'prison-landing-gate-lintel',[139,-28.7,-7],[37,3,6],M.cut,'landmark');
      const wall=[];
      for(let i=0;i<28;i++){
        const a=Math.PI+i*Math.PI/28,b=Math.PI+(i+1)*Math.PI/28;
        const A=[139+Math.cos(a)*40.5,3.4,5+Math.sin(a)*40.5*.79],B=[139+Math.cos(b)*40.5,3.4,5+Math.sin(b)*40.5*.79];
        quad(wall,A,[A[0],-68.6,A[2]],B,[B[0],-68.6,B[2]]);
      }
      geometry(wallRoot,'tartarus-rear-section-wall',wall,M.rock,'support',-5);
      // Preserve the open front cutaway; close the rear gap against the
      // exact 28 wall segments instead of the smaller 32-sided ellipse.
      const pitOutline=[
        ...Array.from({length:17},(_,i)=>[139+Math.cos(i*Math.PI/16)*39,5+Math.sin(i*Math.PI/16)*39*.79]),
        ...Array.from({length:29},(_,i)=>[139+Math.cos(Math.PI+i*Math.PI/28)*40.5,5+Math.sin(Math.PI+i*Math.PI/28)*40.5*.79]),
      ];
      polygon(wallRoot,'tartarus-final-depth',pitOutline,-68.6,M.dark,[],'pit-floor',-6);
    }else{
      const floors=[],walls=[],caps=[],parapetCaps=[],foundation=[],fullWall=[],vault=[],soffit=[];
      for(let i=1;i<path.sections.length;i++){
        const a=path.sections[i-1],b=path.sections[i];
        // A centre seam makes the sampled centreline lie on the real floor
        // even where a sloping curved quad is not coplanar.
        upQuad(floors,a.left,a.center,b.left,b.center);
        upQuad(floors,a.center,a.right,b.center,b.right);
        deckSoffit(soffit,a,b,i===1,i===path.sections.length-1);
        // Only the far side retains its high wall; the near side is sectioned
        // to a low parapet. Both protect an unobstructed 5.6-unit interior.
        for(const side of[-1,1]){
          const A=side>0?a.left:a.right,B=side>0?b.left:b.right,n=a.normal.map(v=>v*side),endNormal=b.normal.map(v=>v*side),h=side>0?3.35:.85;
          // The low parapet is an exposed cut surface only in section mode.
          // In the covered interior its top is buried in the restored upper wall.
          closedWall(walls,A,B,[A[0],A[1]+h,A[2]],[B[0],B[1]+h,B[2]],n,endNormal,.45,side<0?parapetCaps:walls);
          const aa=offset(A,n,.45,h+.015),bb=offset(B,endNormal,.45,h+.015),cc=offset(A,n,.64,h+.015),dd=offset(B,endNormal,.64,h+.015);
          upQuad(caps,aa,bb,cc,dd);
          const outerA=offset(A,n,.45),outerB=offset(B,endNormal,.45);
          closedWall(foundation,[outerA[0],outerA[1]-2.8,outerA[2]],[outerB[0],outerB[1]-2.8,outerB[2]],outerA,outerB,n,endNormal,.7);
        }
        // The missing near wall and a continuously covered vault return in
        // interior mode. They share the same cross-sections, leaving a real
        // hollow volume around the eye, with open entry and exit profiles.
        const nearNormal=a.normal.map(v=>-v),nearEndNormal=b.normal.map(v=>-v);
        closedWall(fullWall,offset(a.right,nearNormal,0,.85),offset(b.right,nearNormal,0,.85),
          offset(a.right,nearNormal,0,3.35),offset(b.right,nearEndNormal,0,3.35),nearNormal,nearEndNormal,.45);
        const profile=(section,angle,outer=false)=>offset(section.center,section.normal,Math.cos(angle)*(passage.width/2+(outer?.45:0)),3.25+Math.sin(angle)*(2.55+(outer?.45:0)));
        for(let j=0;j<6;j++){
          const t0=j*Math.PI/6,t1=(j+1)*Math.PI/6;
          const A=profile(a,t0),B=profile(a,t1),C=profile(b,t0),D=profile(b,t1);
          const outerA=profile(a,t0,true),outerB=profile(a,t1,true),outerC=profile(b,t0,true),outerD=profile(b,t1,true);
          orientedQuad(vault,A,B,C,D,[a.center[0],a.center[1]+1.7,a.center[2]]);
          const away=[2*outerA[0]-a.center[0],2*outerA[1]-a.center[1]-1.7,2*outerA[2]-a.center[2]];
          orientedQuad(vault,outerA,outerB,outerC,outerD,away);
          // End caps close only the masonry thickness, never the passage.
          if(i===1)orientedQuad(vault,A,B,outerA,outerB,a.center.map((v,k)=>v-a.direction[k]));
          if(i===path.sections.length-1)orientedQuad(vault,C,D,outerC,outerD,b.center.map((v,k)=>v+b.direction[k]));
        }
      }
      // The longitudinal wall strips have no end face. Append portal caps
      // after the segment buffers, preserving the existing joint layout.
      for(const [section,sign] of [[path.sections[0],-1],[path.sections.at(-1),1]]){
        wallEnd(walls,section,-1,0,.85,sign);
        wallEnd(walls,section,1,0,3.25,sign);
        wallEnd(parapetCaps,section,1,3.25,3.35,sign);
        wallEnd(fullWall,section,-1,.85,3.25,sign);
        for(const side of [-1,1])wallSpringEnd(fullWall,section,side,passage.width,sign);
      }
      // Append after the existing soffit to retain its segment/end ranges.
      for(const [section,sign] of [[path.sections[0],-1],[path.sections.at(-1),1]])
        for(const side of [-1,1])foundationEnd(soffit,section,side,sign);
      geometry(floorRoot,'continuous-passage-floor',floors,M.stone,'floor',-3.4);
      geometry(wallRoot,'sectioned-passage-walls',walls,M.tunnelWall,'wall');
      geometry(wallRoot,'section-only-parapet-caps',parapetCaps,M.rock,'parapet-cap');
      geometry(wallRoot,'visible-cut-stone-edges',caps,M.red,'cut-edge');
      // Same material, layer and visibility: batch the deck underside with
      // the side foundations, retaining every triangle and its winding.
      geometry(wallRoot,'supported-passage-floor',foundation.concat(soffit),M.dark,'support',-5);
      geometry(interiorShellRoot,'continuous-near-tunnel-wall',fullWall,M.tunnelWall,'wall');
      geometry(interiorShellRoot,'continuous-hollow-vault',vault,M.tunnelVault,'vault');
      for(let d=0;d<path.length;d+=11){
        const sample=samplePassage(passage.id,d/path.length),direction=sample.direction,norm=Math.hypot(direction[0],direction[2])||1,n=[direction[2]/norm,0,-direction[0]/norm];
        arch(wallRoot,'tunnel-rib-'+Math.round(d),sample.floor,n,passage.width,3.25,2.55,d%33<1?M.bone:M.tunnelRib);
        if(d>3){
          // Place the sconce between the ribs, not inside the pier at d.
          // A 2.8-unit lead also clears the tight Avernus bend at station 275.
          // Retain the wall-edge interpolation and embedded bronze mounting.
          const lampDistance=d-2.8;
          const lampSample=samplePassage(passage.id,lampDistance/path.length);
          const i=path.distances.findIndex(value=>value>=lampDistance);
          const t=(lampDistance-path.distances[i-1])/(path.distances[i]-path.distances[i-1]);
          const edge=path.sections[i-1].left.map((v,k)=>v+(path.sections[i].left[k]-v)*t);
          const radial=new THREE.Vector3(edge[0]-lampSample.floor[0],0,edge[2]-lampSample.floor[2]).normalize();
          const lamp=offset(edge,radial.toArray(),-.2,1.75);
          // Local X follows the wall normal. The .66-unit bracket reaches
          // .13 units into the solid wall, supporting the existing flame.
          const bracket=box(wallRoot,'wall-lamp-bracket',lamp,[.66,.16,.3],M.bronze,'light');
          bracket.rotation.y=Math.atan2(-radial.z,radial.x);
          mesh(wallRoot,'steady-lamp',G.rock,M.ember,[lamp[0],lamp[1]+.22,lamp[2]],[.09,.22,.09],'light');
        }
      }
      landingContext(passage,contextRoot);
    }
    for(const checkpoint of passage.checkpoints){
      const location=passage.floorKind==='retained-treads'?tartarusCheckpointLocation(checkpoint.progress):tunnelCheckpointLocation(passage.id,checkpoint.progress);
      box(wallRoot,'checkpoint-'+checkpoint.id,[location[0],location[1]+.6,location[2]],[.30,1.2,.30],M.bone,'waymark');
      box(wallRoot,'checkpoint-red-cap',[location[0],location[1]+1.25,location[2]],[.42,.12,.42],M.red,'waymark');
    }
    [floorRoot,wallRoot,contextRoot,rimRoot,interiorShellRoot].forEach(batch);
  }

  const markerRoot=group('passage-progress-marker',root);markerRoot.userData.dynamic=true;motionRoots.push(markerRoot);
  const marker=traveller(markerRoot,'passage-human-scale-traveller');
  // The marker is exactly 1.7 units high. It represents progress in the
  // section; it is hidden from the first-person interior camera.
  function setProgress(id,value,{visible=true}={}){
    if(disposed||!getPassage(id))return false;activeId=id;progress=Math.max(0,Math.min(1,Number.isFinite(value)?value:0));cursorEnabled=visible;
    const pose=samplePassage(id,progress);marker.position.set(...pose.floor);marker.rotation.y=Math.atan2(pose.direction[0],pose.direction[2]);
    markerRoot.visible=mode==='section'&&cursorEnabled;root.updateMatrixWorld(true);return true;
  }
  function setLayer(next='underworld',id=activeId){
    if(disposed)return false;if(!['underworld','surface','section','interior'].includes(next))return false;
    if(getPassage(id))activeId=id;mode=next;root.visible=mode!=='underworld';
    const passage=getPassage(activeId),surfacePort=[getPortal(passage.from),getPortal(passage.to)].find(p=>p.levelId==='surface');
    const coveredWalk=mode==='interior'&&passage.floorKind!=='retained-treads';
    if(interiorFill)interiorFill.visible=coveredWalk;
    // SVGRenderer adds emissive directly; encode the modest reflected-light
    // tint in the colour itself rather than a renderer-dependent intensity.
    M.tunnelWall.emissive.set(coveredWalk?'#353629':'#000000');
    M.tunnelVault.emissive.set(coveredWalk?'#26271e':'#000000');
    // Keep ordinary arches readable against the newly lit walls.
    // Pale third arches retain their existing landmark material.
    M.tunnelRib.emissive.set(coveredWalk?'#494437':'#000000');
    for(const [key,g]of surfaces)g.visible=!!surfacePort&&key===surfacePort.id;
    for(const [key,r]of routes){
      r.root.visible=key===activeId&&(mode==='section'||mode==='interior'||(mode==='surface'&&!surfacePort));
      r.floorRoot.visible=mode!=='surface';r.wallRoot.visible=mode!=='surface';r.contextRoot.visible=mode!=='surface';r.rimRoot.visible=true;
      r.interiorShellRoot.visible=mode==='interior';
      // The cutaway's exposed edges and the buried parapet top are not
      // interior surfaces. Keep both in the section but out of rendering,
      // picking and occlusion when the full wall is restored.
      r.wallRoot.traverse(o=>{if(o.isMesh&&['cut-edge','parapet-cap'].includes(o.userData.passageRole))o.visible=mode==='section';});
      // A cutaway deliberately paints its deck below the tall walls. Inside a
      // curved tunnel that same override lets distant walls paint over a
      // physically nearer floor. Use normal face depth for the interior deck;
      // its buried foundations retain their lower layer and section views
      // restore the authored order. No coordinates or WebGL layers change.
      if(!webgl)r.floorRoot.traverse(o=>{if(o.isMesh)o.renderOrder=mode==='interior'?0:o.userData.passageBaseOrder;});
    }
    markerRoot.visible=mode==='section'&&cursorEnabled;setProgress(activeId,progress,{visible:cursorEnabled});return true;
  }
  const initialMaterials=[M.ember,M.glint];
  function update(time=0,_delta=0,motion=true){
    if(disposed||!motion||!Number.isFinite(time))return;clock=Math.max(0,time);
    // Bounded warm light modulation; no independent timers, random particles,
    // flashes or camera animation. The caller owns passage progress and pause.
    initialMaterials[0].color.set('#ed7050').multiplyScalar(.94+Math.sin(clock*.5)*.04);
    initialMaterials[1].color.set('#7c9481').multiplyScalar(.96+Math.sin(clock*.24)*.025);
  }
  const stats={passages:WORLD_PASSAGES.length,surfacePrecincts:SURFACE_PRECINCTS.length,coveredTunnels:4,retainedTreads:130,staticMeshes:0,staticTriangles:0,movingTriangles:0,humanHeight:1.7};
  staticRoot.traverse(o=>{if(o.isMesh){stats.staticMeshes++;stats.staticTriangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}});
  markerRoot.traverse(o=>{if(o.isMesh)stats.movingTriangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});
  function getInfo(){return {...stats,triangles:stats.staticTriangles+stats.movingTriangles,mode,passageId:activeId,progress,clock,disposed};}
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
  setProgress(activeId,0);setLayer('underworld');update(0);
  return {root,staticRoot,motionRoots,occluders,update,setLayer,setProgress,updateCursor:setProgress,getInfo,dispose};
}
