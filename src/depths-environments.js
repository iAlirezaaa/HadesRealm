import * as THREE from 'three';
import { createTartarusCourtGeometry } from './tartarus-court-geometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// An authored descent, not a single ancient map. The cosmic prison is separate
// from the human-punishment tableaux. Three guardians at the gate select the
// scene in Theogony 729–735; later passages give other locations and relations.
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
export const DEPTHS_VIEWS = freeze({
  tartarus: {
    overview: { target:[139,-20,5], position:[196,112,106], bounds:[[94,-69,-31],[184,22,42]], portraitOffset:[0,2.3,1] },
    descent: { target:[133,-28,6], position:[133,38,47], bounds:[[104,-61,-20],[173,6,30]], portraitOffset:[0,2.3,1] },
    gates: { target:[139,-47,-7], position:[139,-13,29], bounds:[[123,-63,-13],[155,-29,-3]], portraitOffset:[0,2.3,1] },
  },
  'titan-prison': {
    overview: { target:[139,-40,-8], position:[139,21,43], bounds:[[105,-64,-27],[174,-9,11]], portraitOffset:[0,2.3,1] },
    guardians: { target:[116,-45,-1], position:[130,-24,19], bounds:[[106,-59,-9],[127,-32,7]], portraitOffset:[.05,2.3,1] },
    // Look down enough to keep distant mainland side faces above the captives
    // in SVG's painter order while retaining heads, torsos and wrist bonds.
    // Portrait follows both upper bodies through the gate opening, rather
    // than retreating above its broad lintel to fit an empty full-height box.
    bonds: { target:[139,-51,-17], position:[139,-28,24], bounds:[[130,-57,-17.5],[148,-43.8,-11.5]], portraitOffset:[0,1.1,1] },
  },
  phlegethon: {
    overview: { target:[211,9,13], position:[211,47,65], bounds:[[195,3.4,-14],[228,30,40]], portraitOffset:[.1,1.3,1] },
    current: { target:[211,5,16], position:[211,16,38], bounds:[[204,3.4,7],[219,12,29]], portraitOffset:[0,1.4,1] },
    source: { target:[211,8,-5], position:[211,22,20], bounds:[[202,3.4,-14],[222,28,4]], portraitOffset:[0,1.5,1] },
  },
});

export function createDepthsEnvironments({ parent, webgl=true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('The depths need a Three.js parent.');
  const root = new THREE.Group(); root.name='depths-environments'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name='depths-static-landscapes'; root.add(staticRoot);
  const motionRoots=[], occluders=[], updates=[], geometries=new Set(), materials=new Set(), guardianRecords=[];
  let disposed=false, elapsed=0, observers=0;
  const own = geometry => { geometries.add(geometry); return geometry; };
  function material(color, metalness=0, basic=false) {
    const m=basic ? new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}) : webgl
      ? new THREE.MeshStandardMaterial({color,metalness,roughness:.88,flatShading:true})
      : new THREE.MeshLambertMaterial({color,flatShading:true});
    materials.add(m); return m;
  }
  const M={
    basalt:material('#292723'), dark:material('#171614'), void:material('#100f0e',0,true),
    cut:material('#49443b'), stone:material('#756c5a'), bone:material('#cbbda3'),
    bronze:material('#9b8054',.38), bronzeDark:material('#66523a',.25),
    guardian:material('#777060'), captive:material('#544e43'), skin:material('#b7aa90'),
    water:material('#5d2e24',.08), red:material('#EF4B32',0,true), ember:material('#a13e2b'),
    steam:material('#746d5d'), pale:material('#d3c4a9'),
  };
  const G={box:own(new THREE.BoxGeometry()),cylinder:own(new THREE.CylinderGeometry(1,1,1,6)),
    rock:own(new THREE.IcosahedronGeometry(1,0)),head:own(new THREE.OctahedronGeometry(1,0)),
    robe:own(new THREE.CylinderGeometry(.34,.68,1,6)),link:own(new THREE.TorusGeometry(.45,.105,4,8))};
  function mesh(p,g,m,x=0,y=0,z=0,scale=[1,1,1],order=0) {
    const o=new THREE.Mesh(g,m); o.position.set(x,y,z);o.scale.set(...scale);o.renderOrder=order;
    o.castShadow=o.receiveShadow=webgl;p.add(o);return o;
  }
  const box=(p,w,h,d,m,x=0,y=0,z=0,order=0)=>mesh(p,G.box,m,x,y,z,[w,h,d],order);
  const rock=(p,m,x,y,z,sx,sy,sz,order=0)=>mesh(p,G.rock,m,x,y,z,[sx,sy,sz],order);
  function beam(p,a,b,width,m,depth=width,order=0) {
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),D=B.clone().sub(A);
    const o=box(p,width,D.length(),depth,m,0,0,0,order);o.position.copy(A).add(B).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize());return o;
  }
  function group(p,name,position=[0,0,0]) { const g=new THREE.Group();g.name=name;g.position.set(...position);p.add(g);return g; }
  function moving(name,position=[0,0,0]) {const g=group(root,name,position);motionRoots.push(g);return g;}
  // Batches retain their painter layer. Every underground object must precede
  // the mainland (-4); the pit wall supplied by the host is at -8.2.
  function batch(g,includeOccluder=true) {
    g.updateWorldMatrix(true,true);const inverse=g.matrixWorld.clone().invert(),buckets=new Map(),original=[];
    g.traverse(o=>{
      if(!o.isMesh)return;
      let piece=o.geometry.clone();piece.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
      if(piece.index){const flat=piece.toNonIndexed();piece.dispose();piece=flat;}
      if(!piece.getAttribute('normal'))piece.computeVertexNormals();
      if(!piece.getAttribute('uv'))piece.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(piece.getAttribute('position').count*2),2));
      const key=o.material.uuid+':'+o.renderOrder;
      if(!buckets.has(key))buckets.set(key,{material:o.material,order:o.renderOrder,pieces:[]});
      buckets.get(key).pieces.push(piece);original.push(o);
    });
    original.forEach(o=>o.removeFromParent());
    for(const {material:m,order,pieces} of buckets.values()){
      const merged=mergeGeometries(pieces,false);pieces.forEach(p=>p.dispose());
      if(merged)mesh(g,own(merged),m,0,0,0,[1,1,1],order);
    }
    if(includeOccluder)occluders.push(g);
  }
  function band(p,inner,outer,start,end,y,thickness,m,order=-8.1,zScale=.79,segments=32) {
    const v=[]; const tri=(a,b,c)=>v.push(...a,...b,...c);
    for(let i=0;i<segments;i++){
      const a=start+(end-start)*i/segments,b=start+(end-start)*(i+1)/segments;
      const point=(r,t,h)=>[Math.cos(t)*r,h,Math.sin(t)*r*zScale];
      const A=point(inner,a,y),B=point(outer,a,y),C=point(inner,b,y),D=point(outer,b,y);
      tri(A,C,B);tri(B,C,D);
      if(thickness){
        const E=point(outer,a,y-thickness),F=point(outer,b,y-thickness);
        tri(B,D,E);tri(D,F,E);
        const H=point(inner,a,y-thickness),I=point(inner,b,y-thickness);tri(A,H,C);tri(C,H,I);
        // Solid terrace: the underside is visible from the lower spiral.
        tri(H,E,I);tri(E,F,I);
        // Close the radial ends of open arcs, but never cap a full ring.
        if(Math.abs(end-start)<Math.PI*2-1e-8){
          if(i===0){tri(A,B,H);tri(B,E,H);}
          if(i===segments-1){tri(C,I,D);tri(D,I,F);}
        }
      }
    }
    const geo=own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();return mesh(p,geo,m,0,0,0,[1,1,1],order);
  }
  function human(p,name,x,y,z,m=M.bone,order=0) {
    observers++;const g=group(p,name,[x,y,z]);
    mesh(g,G.robe,m,0,.57,0,[.47,1.15,.42],order);
    rock(g,M.skin,0,1.45,0,.19,.24,.18,order);
    beam(g,[-.24,1.07,0],[-.36,.57,.07],.09,m,.09,order);
    beam(g,[.24,1.07,0],[.38,.72,.11],.09,m,.09,order);
    return g;
  }

  // TARTARUS: a deep empty centre, several rear terraces and one continuous
  // descending stair. The geometry uses the existing 72-unit mainland hole.
  {
    const s=group(staticRoot,'tartarus-descent',[139,0,5]);
    band(s,0,39,0,Math.PI*2,-68.5,0,M.void,-8.3, .79,40);
    for(const [y,inner,outer] of [[-13,32,38.2],[-32,30,37.5],[-50,28,36]]){
      band(s,inner,outer,Math.PI,Math.PI*2,y,1.5,M.cut,-8.12,.79,24);
      band(s,outer-.22,outer,Math.PI,Math.PI*2,y+.06,.17,M.bronzeDark,-8.10,.79,24);
    }
    // Broken bedrock ribs and thin restrained seams disclose the descent.
    for(let i=0;i<22;i++){
      const a=i/22*Math.PI*2,r=40.1,x=Math.cos(a)*r,z=Math.sin(a)*r*.79;
      const h=3.1+i%4*1.2;
      rock(s,i%3?M.basalt:M.cut,x,3.2+h*.3,z,2.2,h,2.0,0).rotation.y=-a;
      if(i%2===0)beam(s,[Math.cos(a)*38.8,-4,Math.sin(a)*38.8*.79],[Math.cos(a)*36.5,-63,Math.sin(a)*36.5*.79],.16,M.ember,.18,-8.16);
    }
    for(let i=0;i<130;i++){
      // The final tread meets the prison court at -62.8 rather than stopping
      // two human-scale metres above it. This remains one continuous descent.
      const t=i/129,a=Math.PI-t*Math.PI*2.08,r=37.3-t*7.6,y=3.38+t*(-62.8-3.38);
      const x=Math.cos(a)*r,z=Math.sin(a)*r*.79;
      // Width crosses the slope radially; tread depth follows its tangent.
      // The slight overlap joins the slabs without turning a tread sideways.
      const step=box(s,3.5,.54,1.95,i%11===0?M.stone:M.cut,x,y-.27,z,-8.08);step.rotation.y=-a;
      if(i%7===0){
        const out=r+1.55;const X=Math.cos(a)*out,Z=Math.sin(a)*out*.79;
        box(s,.32,1.5,.32,M.bronzeDark,X,y+.75,Z,-8.06);
        box(s,.62,.14,.62,M.bronze,X,y+1.5,Z,-8.06);
      }
    }
    // A short open threshold joins the existing west approach at world x≈96.
    box(s,12,.55,6.5,M.stone,-41.6,3.14,0,0);
    for(const z of [-4.2,4.2]){
      box(s,2.2,15,2.2,M.cut,-38.4,10.9,z,0);
      // Seat the original bronze capital into the lintel, as in the isolated passage.
      box(s,2.7,1.2,2.7,M.bronze,-38.4,18.8,z,0);
      box(s,.2,12.2,.24,M.bronze,-37.15,10,z,0);
    }
    box(s,3.5,1.8,12.3,M.stone,-38.4,20.2,0,0);
    // Visible human-scale witnesses, never a queue of condemned labourers.
    human(s,'Tartarus-rim-witness',-44.6,3.43,1.45,M.bone,0);
    human(s,'Tartarus-stair-witness',-31.8,-12.9,-11.8,M.bone,-8.03);
    batch(s);
  }

  // THE TITAN PRISON: no whole slab covers the hole. A deep court and massive
  // bronze bars hold a pair of intentionally only partly visible divine forms.
  {
    const s=group(staticRoot,'titan-prison-court',[139,0,5]);
    mesh(s,own(createTartarusCourtGeometry()),M.cut,0,-64.2,-7,[1,1,1],-8.14);
    // Match the isolated passage's recessed footing, but seat it on this
    // regional pit's own floor (-68.5), not the section floor (-68.6).
    box(s,54,2.95,26,M.cut,0,-67.05,-7,-8.14);
    for(const x of [-15.5,15.5]){
      box(s,4.5,31,5.5,M.basalt,x,-47.3,-12,-8.08);
      box(s,5.4,1.8,6.0,M.stone,x,-31.1,-12,-8.07);
      box(s,.38,27,.5,M.bronze,x,-47,-8.95,-8.06);
    }
    box(s,37.0,3.0,6.0,M.cut,0,-28.7,-12,-8.07);
    box(s,35, .65,6.1,M.bronzeDark,0,-26.9,-12,-8.06);
    // The shutter is porous: bars, cross-bands and open dark intervals.
    for(let i=-5;i<=5;i++)if(i!==0)box(s,.55,31.0,.65,M.bronze,i*2.55,-47.0,-10.3,-8.04);
    for(const y of [-58,-34.5])box(s,27.5,.58,.8,M.bronzeDark,0,y,-10.0,-8.03);
    // Seat the two decorative suspended bonds on the upper cross-band.
    // The recessed bronze lugs meet the first link throughout its small sway.
    for(const side of [-1,1])box(s,.28,.30,1.4,M.bronzeDark,side*11,-34.73,-9.35,-8.03);
    for(const x of [-9,9]){
      rock(s,M.basalt,x,-47,-25,7.0,17.0,3.7,-8.17);
      box(s,3.2,21,2.2,M.cut,x,-51,-22.5,-8.13);
    }
    for(const [x,pose] of [[-6.5,-.12],[6.5,.12]]){
      const g=group(s,'Bound-Titan-'+(x<0?'west':'east'),[x,-62,-20]);g.rotation.z=pose;
      rock(g,M.captive,0,8,0,3.1,6,2.2,-8.09);
      rock(g,M.stone,0,15.7,.1,1.15,1.6,1.0,-8.09);
      beam(g,[-1.4,4,.2],[-2.1,.7,2],1.45,M.captive,1.5,-8.09);
      beam(g,[1.4,4,.2],[2.1,.7,2],1.45,M.captive,1.5,-8.09);
      beam(g,[-2.4,10,0],[-4.5,6.4,2],1.0,M.captive,.9,-8.09);
      beam(g,[2.4,10,0],[4.5,6.4,2],1.0,M.captive,.9,-8.09);
      for(const side of [-1,1]){
        mesh(g,G.link,M.bronzeDark,side*4.4,6.3,2.0,[1.9,1.9,1.9],-8.05);
        for(let j=0;j<8;j++)mesh(g,G.link,M.bronzeDark,side*(4.5+j*.3),6.2+j*.72,1.8-j*.27,[.8,.8,.8],-8.05).rotation.y=j%2*Math.PI/2;
      }
    }
    for(const [x,y,z,w,d] of [[-23,-58,-6,18,15],[21,-58,-5,19,15],[0,-32,-25,20,10]]){
      box(s,w,2.2,d,M.cut,x,y-1.1,z,-8.10);
      box(s,w+.5,.4,d+.5,M.stone,x,y+.03,z,-8.09);
    }
    // The two lower guardian plinths stop at -60.2, above the court at
    // -62.8. Recessed solid piers seat them without entering the spiral.
    for(const [x,z] of [[-23,-6],[21,-5]])box(s,8,2.65,8,M.cut,x,-61.5,z,-8.10);
    batch(s);
    // Seat the soles .02 into the cap (top = plinth elevation + .23).
    createGuardian('Briareos',[-23,-57.79,-6],1.0,0);
    createGuardian('Kottos',[21,-57.79,-5],1.08,1);
    createGuardian('Gyes',[0,-31.79,-25],.88,2);
    const chains=moving('titan-prison-suspended-bonds',[139,0,5]);
    const strands=[];
    for(const side of [-1,1]){
      const g=group(chains,'hanging-bronze-bond-'+side,[side*11,-35.2,-8.8]);
      // The alternating rings must pass through each other's aperture, not
      // through the solid tube. The inner diameter is 2*(.45-.105)*.8=.552.
      // A .55 pitch leaves .002 clearance at the closest point; retain the
      // original first link, count, pivot and painter layer.
      for(let i=0;i<9;i++)mesh(g,G.link,M.bronzeDark,0,-i*.55,0,[.8,.8,.8],-8.02).rotation.y=i%2*Math.PI/2;
      strands.push(g);
    }
    updates.push(t=>strands.forEach((g,i)=>{g.rotation.z=Math.sin(t*.24+i*1.7)*.023;g.rotation.x=Math.sin(t*.17+i)*.015;}));
  }

  // Each guardian really has 100 arm forms and 50 head forms. Their many
  // members are batched into the static monument; only the foremost two arms
  // and one head move, keeping vector animation proportional to visible action.
  function createGuardian(name,local,scale,index){
    const position=[139+local[0],local[1],5+local[2]];
    const s=group(staticRoot,'Hundred-Hander-'+name,position);s.scale.setScalar(scale);
    const a=moving(name+'-watchful-members',position);a.scale.setScalar(scale);
    rock(s,M.guardian,0,9.3,-.7,3.6,6.0,2.7,-8.04);
    rock(s,M.cut,0,5.1,-.6,3.4,3.5,2.4,-8.04);
    for(const side of [-1,1]){
      beam(s,[side*1.65,5.2,0],[side*2.4,.8,1.0],1.7,M.guardian,1.9,-8.04);
      box(s,2.5,1.1,3.2,M.guardian,side*2.4,.55,1.5,-8.04);
    }
    const record={name,arms:0,heads:0,movingArms:2,movingHeads:1,height:19.13*scale};
    const armPivots=[];
    for(const side of [-1,1])for(let row=0;row<10;row++)for(let lane=0;lane<5;lane++){
      const foreground=row===3&&lane===4;
      const y=5.8+row*.91,z=-2.1+lane*.72;
      const arm=group(foreground?a:s,`${name}-arm-${record.arms+1}`,[side*2.35,y,z]);
      const reach=3.4+lane*.56+Math.sin(row*.44)*.55;
      const lift=(row-4.5)*.18+((lane%2)*.34);
      beam(arm,[0,0,0],[side*reach*.55,lift,-.15],.28,M.guardian,.35,-8.04);
      beam(arm,[side*reach*.55,lift,-.15],[side*reach,lift+.55, .35],.25,M.guardian,.30,-8.04);
      box(arm,.56,.3,.35,M.stone,side*(reach+.18),lift+.57,.38,-8.03);
      if(foreground)armPivots.push(arm);
      record.arms++;
    }
    // Forty-nine small heads rise behind one readable forward-facing head.
    for(let row=0;row<7;row++)for(let col=0;col<7;col++){
      const x=(col-3)*.65, y=14.8+row*.65, z=-1.7+row*.18;
      mesh(s,G.head,M.guardian,x,y,z,[.31,.43,.29],-8.04);record.heads++;
    }
    const head=group(a,name+'-principal-head',[0,16.3,1.0]);
    rock(head,M.guardian,0,0,0,.93,1.35,.82,-8.03);
    box(head,.24,.54,.38,M.stone,0,-.04,.84,-8.02);
    for(const side of [-1,1])box(head,.23,.12,.08,M.bone,side*.37,.28,.76,-8.01);
    record.heads++;guardianRecords.push(record);
    batch(s);armPivots.forEach(g=>batch(g,false));
    updates.push(t=>{
      head.rotation.y=Math.sin(t*.14+index*1.8)*.12;head.rotation.x=.05+Math.sin(t*.19+index)*.035;
      armPivots.forEach((g,i)=>{g.rotation.z=(i?1:-1)*Math.sin(t*.2+index+i)*.025;g.rotation.x=Math.sin(t*.16+index+i)*.025;});
    });
  }

  // PHLEGETHON: restrained fiery water within a stony channel. This is a
  // visual reading of the Phaedo, not a modern lava river or forced task.
  {
    const origin=[211,3.4,13],s=group(staticRoot,'phlegethon-ravine',origin);
    const center=t=>Math.sin(t*Math.PI*1.7-.9)*2.7;
    function ribbon(left,right,y,m){
      const v=[];
      for(let i=0;i<48;i++){
        const t=i/48,u=(i+1)/48,z=-24+t*48,Z=-24+u*48;
        v.push(center(t)+left,y,z,center(u)+left,y,Z,center(t)+right,y,z,
          center(t)+right,y,z,center(u)+left,y,Z,center(u)+right,y,Z);
      }
      const geo=own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();mesh(s,geo,m);
    }
    ribbon(-3.2,3.2,.14,M.water);ribbon(-3.55,-3.2,.18,M.ember);ribbon(3.2,3.55,.18,M.ember);
    ribbon(-4.2,-3.55,.22,M.cut);ribbon(3.55,4.2,.22,M.cut);
    for(const side of [-1,1])for(let i=0;i<9;i++){
      // Keep both authored approaches clear across their width, not just
      // the eastern centreline. Preserve the cliff silhouettes, scales and
      // attached seams; offset the five interfering outcrops to the shoulders.
      const eastOpening=side===1&&i===3?[16.1,-1.7]:side===1&&i===4?[13,1.5]:null;
      const westOpening=side===-1&&i===5?[-8.5,5.5]:side===-1&&i===6?[-17,11.2]:side===-1&&i===7?[-16,16.9]:null;
      const opening=eastOpening??westOpening;
      const z=opening?.[1]??(-23+i*5.7),x=opening?.[0]??(side*(9.5+(i%3)*1.1)),h=(side>0?7:4.5)+(i%4)*2.0;
      rock(s,i%3?M.basalt:M.cut,x,h*.38,z,2.65,h*.58,3.2).rotation.y=side*i*.17;
      if(i%3===1)beam(s,[x-side*.9,.9,z-.4],[x-side*1.2,h*.72,z+.1],.15,M.red,.1);
    }
    // The cleft has a tall northern source and a narrow spillway, while the
    // viewing banks remain low enough to see the moving surface.
    for(const [x,h] of [[-1.5,20],[4,25],[9.5,19]]){
      rock(s,M.basalt,x,h*.45,-24.2,3.4,h*.56,3.4);
      box(s,1.9,h*.7,1.6,M.cut,x-.8,h*.35,-21.4);
    }
    // Seat the falling sheet into the receiving water (.14), not above it.
    // Keep the authored upper lip at 16.8 and all animated highlights intact.
    const fallTop=16.8,fallFoot=.115;
    box(s,1.35,fallTop-fallFoot,.12,M.water,0,(fallTop+fallFoot)/2,-20.25);
    box(s,.18,14.8,.14,M.red,.18,8.6,-20.12);
    // The individual paving slabs remain readable, but a solid recessed
    // deck connects their gaps and seats them into the mainland (local y=0).
    // End before the surveyed downstream bank, not over the water. Preserve
    // the northern nine slabs and all widths; use six shorter southern
    // courses to create a deliberate, grounded overlook.
    const paving=Array.from({length:15},(_,i)=>[6.3+Math.sin(i*.36)*.65,i<9?-17+i*3:9.2+(i-9)*1.45]);
    const path=[ [paving[0][0],-18.5], ...paving, [paving.at(-1)[0],17.15] ];
    const roadVertices=[],tri=(a,b,c)=>roadVertices.push(...a,...b,...c);
    const edge=([x,z],side,y)=>[x+side*.9,y,z];
    for(let i=0;i<path.length-1;i++){
      const A=edge(path[i],-1,.26),B=edge(path[i],1,.26);
      const C=edge(path[i+1],-1,.26),D=edge(path[i+1],1,.26);
      const a=edge(path[i],-1,-.025),b=edge(path[i],1,-.025);
      const c=edge(path[i+1],-1,-.025),d=edge(path[i+1],1,-.025);
      tri(A,C,B);tri(B,C,D);tri(a,b,c);tri(b,d,c);
      tri(A,a,C);tri(C,a,c);tri(B,D,b);tri(D,d,b);
      if(i===0){tri(A,B,a);tri(B,b,a);}
      if(i===path.length-2){tri(C,c,D);tri(D,c,d);}
    }
    const road=own(new THREE.BufferGeometry());
    road.setAttribute('position',new THREE.Float32BufferAttribute(roadVertices,3));
    road.computeVertexNormals();mesh(s,road,M.stone);
    paving.forEach(([x,z],i)=>{
      const p=box(s,2.7,.16,i<9?2.6:1.15,M.stone,x,.2,z);p.rotation.y=.1*Math.cos(i*.36);
    });
    // Leave the central bank walkway open; keep the posts on its shoulders.
    for(const [x,z,h] of [[8.2,7.7,4.5],[7.55,15.7,5.5],[6.1,-5.0,6]]){
      box(s,.48,h,.48,M.cut,x,h*.5,z);
      box(s,.93,.3,.93,M.bronzeDark,x,h+.05,z);
    }
    // Seat the robes on the existing .28 slab tops; witnesses stand to the side.
    human(s,'Phlegethon-near-witness',6.7,.28,12.1,M.bone);
    human(s,'Phlegethon-distant-witness',5.9,.28,-11,M.stone);
    // Low stone terminus, keyed into the solid deck, marks the overlook.
    // The endpoint is not a crossing of the downstream river.
    box(s,1.8,.47,.16,M.cut,paving.at(-1)[0],.475,17.03);
    batch(s);
    const flow=moving('phlegethon-fiery-water',origin),currents=[],steam=[];
    for(let i=0;i<15;i++){
      const g=group(flow,'fire-water-current-'+i);
      box(g,.65+(i%3)*.36,.035,.14,i%3?M.ember:M.red,0,0,0);
      if(i%3===0)box(g,.32,.045,.11,M.red,.2,0,-.22);
      currents.push({g,phase:i/15});
    }
    for(let i=0;i<8;i++){
      const g=group(flow,'rising-vapour-'+i);
      beam(g,[0,0,0],[.18,1.5,.1],.06,M.steam,.07);
      beam(g,[.18,1.5,.1],[-.15,2.2,.2],.055,M.steam,.06);steam.push({g,phase:i/8});
    }
    const falls=[];
    // Keep the animated highlights seated in the sheet, clear of the static red seam.
    // The rear face (-20.215) overlaps the sheet's front (-20.19) by .025.
    for(let i=0;i<5;i++)falls.push(box(flow,.14,.9,.1,M.red,-.28,2+i*2.7,-20.165));
    updates.push(t=>{
      currents.forEach(({g,phase})=>{
        const p=(t*.026+phase)%1;
        // Seat both thicknesses in the .14 receiving surface; keep a visible crest.
        g.position.set(center(p)+Math.sin(phase*17)*1.6,.1475+Math.sin(t*.8+phase*9)*.005,-24+p*48);
        g.rotation.y=Math.sin(p*7)*.16;
        // Taper the footprint before the authored channel ends, then reappear
        // from zero size at the source instead of crossing the dry bank.
        const edge=Math.min(1,p*48/.55,(1-p)*48/.55);
        const footprint=edge*edge*(3-2*edge);
        g.scale.set(footprint,1,footprint);g.visible=footprint>0;
      });
      steam.forEach(({g,phase})=>{const p=(t*.09+phase)%1;g.position.set(Math.sin(phase*12)*1.6+Math.sin(t*.2+phase)*.25,.4+p*4.0,-16+phase*39);g.scale.setScalar(.55+p*.6);g.visible=p<.91;});
      falls.forEach((o,i)=>{o.position.y=1.0+14.5*(1-((t*.11+i/5)%1));});
    });
  }

  function update(time=0,delta=0,movingEnabled=true){
    if(disposed||!movingEnabled)return;
    if(Number.isFinite(time))elapsed=Math.max(0,time);
    updates.forEach(fn=>fn(elapsed));root.updateMatrixWorld(true);
  }
  function getInfo(){
    let meshes=0,staticMeshes=0,triangles=0,staticTriangles=0,movingTriangles=0;
    root.traverse(o=>{
      if(!o.isMesh)return;meshes++;const n=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;triangles+=n;
      let isStatic=false;for(let p=o.parent;p;p=p.parent)if(p===staticRoot){isStatic=true;break;}
      if(isStatic){staticMeshes++;staticTriangles+=n;}else movingTriangles+=n;
    });
    return {regions:['tartarus','titan-prison','phlegethon'],guardians:guardianRecords.map(x=>({...x})),captiveFigures:2,observers,meshes,staticMeshes,triangles,staticTriangles,movingTriangles,motionRoots:motionRoots.length,elapsed,disposed};
  }
  function dispose(){
    if(disposed)return;disposed=true;root.removeFromParent();
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    geometries.clear();materials.clear();updates.length=0;root.clear();
  }
  update(0);return {root,staticRoot,motionRoots,occluders,update,getInfo,dispose};
}
