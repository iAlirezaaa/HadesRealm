import * as THREE from 'three';
import { TERRAIN_APRONS, TERRAIN_COURTS, TERRAIN_ROAD_CUTS, RELIEF_HILLS, WORLD_CONNECTIONS, RIVER_REACHES, ATLAS_WATER_REACHES, stripSections, ringOutline, clearRelief, hillOutline, bridgePierAllowed, riverTravel, sampleRiver } from './world-geography.js';

function addUpwardTriangle(v,a,b,c){
  // Open ground and ribbons are viewed from above. Opposite contour directions
  // must not put their normals below the surface (and shadow bias into it).
  // A vertical face has no Y component; retain its existing winding.
  const normalY=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
  if(normalY<0)v.push(...a,...c,...b);
  else v.push(...a,...b,...c);
}
const addQuad=(v,a,b,c,d)=>{addUpwardTriangle(v,a,c,b);addUpwardTriangle(v,b,c,d);};
export function stripVertices(sections,select=s=>[s.left,s.right]){
  const v=[];
  for(let i=1;i<sections.length;i++){
    const [a,b]=select(sections[i-1]),[c,d]=select(sections[i]);addQuad(v,a,b,c,d);
  }
  return v;
}
export function reliefVertices(outline,reach,top,base){
  const v=[],rings=[0,.25,.52,.78,1].map((t,i)=>ringOutline(outline,reach*t).map(([x,z],j)=>{
    const y=base+(top-base)*(1-t)*(1-t*.24)+Math.sin(j*1.21)*Math.sin(t*Math.PI)*Math.min(1.1,(top-base)*.12);
    return [x,clearRelief(x,y,z,base),z];
  }));
  for(let r=1;r<rings.length;r++)for(let i=0;i<rings[r].length;i++){
    const j=(i+1)%rings[r].length;addQuad(v,rings[r-1][i],rings[r-1][j],rings[r][i],rings[r][j]);
  }
  return v;
}
const surfaceCuts=[...TERRAIN_COURTS,...TERRAIN_ROAD_CUTS];
function cutPlanes(court){
  if(!court.polygon)return [[-1,0,-court.minX],[1,0,court.maxX],[0,-1,-court.minZ],[0,1,court.maxZ]];
  const center=court.polygon.reduce((sum,p)=>[sum[0]+p[0]/court.polygon.length,sum[1]+p[1]/court.polygon.length],[0,0]);
  return court.polygon.map((a,i)=>{
    const b=court.polygon[(i+1)%court.polygon.length];let nx=b[1]-a[1],nz=a[0]-b[0],value=nx*a[0]+nz*a[1];
    if(nx*center[0]+nz*center[1]>value){nx=-nx;nz=-nz;value=-value;}
    const length=Math.hypot(nx,nz);return [nx/length,nz/length,value/length];
  });
}
const sideOf=(point,[nx,nz,value])=>point[0]*nx+point[2]*nz-value;
function addCutTriangle(out,a,b,c){
  // Clip intersections can coincide at a road join. Skip only faces that
  // collapse in the actual Float32 geometry, preserving real small triangles.
  const ab=a.map((v,k)=>Math.fround(b[k])-Math.fround(v)),ac=a.map((v,k)=>Math.fround(c[k])-Math.fround(v));
  const x=ab[1]*ac[2]-ab[2]*ac[1],y=ab[2]*ac[0]-ab[0]*ac[2],z=ab[0]*ac[1]-ab[1]*ac[0];
  if(x||y||z)addUpwardTriangle(out,a,b,c);
}
function splitAtPlane(polygon,plane){
  const inside=[],outside=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length];
    const da=sideOf(a,plane),db=sideOf(b,plane);
    if(da<=0)inside.push(a);
    if(da>=0)outside.push(a);
    if((da<0&&db>0)||(da>0&&db<0)){
      const t=da/(da-db),cross=a.map((n,k)=>n+(b[k]-n)*t),[nx,nz,value]=plane;
      if(Math.abs(nx)>Math.abs(nz))cross[0]=(value-cross[2]*nz)/nx;
      else cross[2]=(value-cross[0]*nx)/nz;
      inside.push(cross);outside.push(cross);
    }
  }
  return {inside,outside};
}
// Remove duplicate coplanar paving at a selected junction while preserving
// the primary deck, authored route centerlines and the union of both widths.
// Higher/lower roads are never clipped: their elevations are meaningful.
export function subtractCoplanarRoadOverlap(branch, primary) {
  return subtractRoadOverlap(branch,primary,false);
}
function subtractRoadOverlap(branch, primary, projected) {
  const area = polygon => Math.abs(polygon.reduce((sum,p,i) => {
    const q=polygon[(i+1)%polygon.length]; return sum+p[0]*q[2]-q[0]*p[2];
  },0))*0.5;
  const triangles = vertices => Array.from({length:vertices.length/9},(_,i)=>
    [vertices.slice(i*9,i*9+3),vertices.slice(i*9+3,i*9+6),vertices.slice(i*9+6,i*9+9)]);
  const bounds = p => [Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[0])),
    Math.min(...p.map(v=>v[2])),Math.max(...p.map(v=>v[2]))];
  const masks=triangles(primary).filter(p=>area(p)>1e-10&&p.every(v=>Math.abs(v[1]-p[0][1])<1e-9))
    .map(p=>({height:p[0][1],planes:cutPlanes({polygon:p.map(v=>[v[0],v[2]])}),bounds:bounds(p)}));
  const out=[];
  for(const face of triangles(branch)){
    if(!projected&&!face.every(p=>Math.abs(p[1]-face[0][1])<1e-9)){out.push(...face.flat());continue;}
    let remaining=[face];
    const [x0,x1,z0,z1]=bounds(face);
    for(const mask of masks){
      const [a,b,c,d]=mask.bounds;
      if((!projected&&Math.abs(mask.height-face[0][1])>=1e-9)||x1<a||x0>b||z1<c||z0>d)continue;
      remaining=remaining.flatMap(polygon=>{
        let interior=polygon;const exterior=[];
        for(const plane of mask.planes){
          if(interior.length<3)break;
          const split=splitAtPlane(interior,plane);interior=split.inside;
          if(split.outside.length>=3&&area(split.outside)>1e-10)exterior.push(split.outside);
        }
        // A touching edge or disjoint triangle must not subdivide the deck.
        return interior.length>=3&&area(interior)>1e-10?exterior:[polygon];
      });
    }
    for(const polygon of remaining)for(let i=1;i+1<polygon.length;i++)
      addCutTriangle(out,polygon[0],polygon[i],polygon[i+1]);
  }
  return out;
}

export function excavateTerrainCourts(vertices,courts=surfaceCuts){
  let result=vertices;const cuts=courts.map(court=>({...court,planes:cutPlanes(court)})),walls=[];
  for(const court of cuts){
    const next=[],planes=court.planes;
    const triangulate=polygon=>{for(let i=1;i+1<polygon.length;i++)addCutTriangle(next,polygon[0],polygon[i],polygon[i+1]);};
    for(let i=0;i<result.length;i+=9){
      const triangle=[result.slice(i,i+3),result.slice(i+3,i+6),result.slice(i+6,i+9)];
      // Preserve wholly external faces byte-for-byte, including their winding.
      if(planes.some(plane=>triangle.every(p=>sideOf(p,plane)>=0))||triangle.every(p=>p[1]<=court.floor)){
        next.push(...result.slice(i,i+9));continue;
      }
      let interior=triangle;const exterior=[];
      for(const plane of planes){
        if(interior.length<3)break;
        const split=splitAtPlane(interior,plane);interior=split.inside;
        if(split.outside.length>=3)exterior.push(split.outside);
      }
      if(interior.length<3){next.push(...result.slice(i,i+9));continue;}
      exterior.forEach(triangulate);
      triangulate(interior.map(([x,y,z])=>[x,Math.min(y,court.floor),z]));
      // The bank is physically retained, not hidden. Each clipped boundary
      // segment connects the unchanged slope to the lowered court ground.
      for(let j=0;j<interior.length;j++){
        const a=interior[j],b=interior[(j+1)%interior.length];
        if(Math.max(a[1],b[1])<=court.floor+1e-8||!planes.some(plane=>Math.abs(sideOf(a,plane))<1e-8&&Math.abs(sideOf(b,plane))<1e-8))continue;
        walls.push({a,b,court});
      }
    }
    result=next;
  }
  // Adjacent road sections are one excavation. Partition boundary segments
  // at all crossings and lower their upper edge where another cut joins;
  // this prevents a hidden internal retaining wall across the open road.
  for(const {a,b,court}of walls){
    const crossings=[0,1];
    for(const other of cuts)if(other!==court)for(const plane of other.planes){
      const da=sideOf(a,plane),db=sideOf(b,plane),denominator=da-db;
      if(Math.abs(denominator)<1e-12)continue;
      const t=da/denominator;if(t>1e-8&&t<1-1e-8)crossings.push(t);
    }
    crossings.sort((x,y)=>x-y);
    for(let i=1;i<crossings.length;i++){
      const t=crossings[i-1],u=crossings[i];if(u-t<1e-8)continue;
      const midpoint=a.map((v,k)=>v+(b[k]-v)*(t+u)/2);let cap=Infinity;
      for(const other of cuts)if(other!==court&&other.planes.every(plane=>sideOf(midpoint,plane)<=1e-7))cap=Math.min(cap,other.floor);
      const start=a.map((v,k)=>v+(b[k]-v)*t),end=a.map((v,k)=>v+(b[k]-v)*u);
      start[1]=Math.min(start[1],cap);end[1]=Math.min(end[1],cap);
      if(Math.max(start[1],end[1])<=court.floor+1e-8)continue;
      const lowStart=[start[0],Math.min(start[1],court.floor),start[2]],lowEnd=[end[0],Math.min(end[1],court.floor),end[2]];
      // The upward terrain's boundary runs around the bank. Reverse the wall
      // winding so its stored normal faces the empty excavation; DoubleSide
      // lighting alone cannot correct a shadow-normal offset into the earth.
      addCutTriangle(result,start,end,lowStart);addCutTriangle(result,end,lowEnd,lowStart);
    }
  }
  return result;
}
export function terrainReliefVertices(courts=surfaceCuts){
  const slopes=[];
  for(const a of TERRAIN_APRONS)slopes.push(...reliefVertices(a.outline,a.reach,a.top-.025,a.base+.014));
  for(const h of RELIEF_HILLS){
    // True elliptical mounds, not a circular offset of a tiny core.
    const rings=[.08,.24,.46,.70,1].map(t=>hillOutline(h,t).map(([x,z],i)=>{
      const y=h.base+.014+(h.top-h.base)*(1-t*t)*(1-t*.23)+Math.sin(i*1.3)*Math.sin(t*Math.PI)*.65;
      return [x,clearRelief(x,y,z,h.base+.014),z];
    }));
    for(let r=1;r<rings.length;r++)for(let i=0;i<rings[r].length;i++){
      const j=(i+1)%rings[r].length;addQuad(slopes,rings[r-1][i],rings[r-1][j],rings[r][i],rings[r][j]);
    }
    const rim=rings[0],center=[h.x,clearRelief(h.x,h.top+.014,h.z,h.base+.014),h.z];
    for(let i=0;i<rim.length;i++)addUpwardTriangle(slopes,center,rim[i],rim[(i+1)%rim.length]);
  }
  return excavateTerrainCourts(slopes,courts);
}
export function roadDecksByRoute(){
  // Keep main roads intact; remove only measured duplicate flat paving.
  const primaryByBranch=new Map([
    ['punishment-approach',['judgement-to-east']],
    ['tityos-rock-approach',['eastern-district-road']],
    ['danaid-court-approach',['eastern-district-road']],
    // Remaining measured regional joins; preserve the main bank/district decks.
    ['avernus-approach',['mourning-approach']],
    ['warriors-meadow-approach',['northwestern-district-road']],
    ['taenarum-coast-road',['west-bank-link']],
    ['acherousia-approach',['south-bank-link']],
    // Four-way western junction: use a stable ownership order. Raw earlier
    // masks cover the same union as their trimmed decks, including triple joins.
    ['asphodel-network-link',['western-network-link']],
    ['west-to-mourning',['western-network-link','asphodel-network-link']],
    ['garden-approach',['western-network-link','asphodel-network-link','west-to-mourning']],
    ['cocytus-approach',['western-network-link']],
    ['ascalaphus-orchard-approach',['garden-approach']],
    ['hades-treasury-approach',['northern-district-road']],
    ['horn-ivory-gates-approach',['northern-district-road','hades-treasury-approach']],
  ]);
  const primaryDecks=new Map([...new Set([...primaryByBranch.values()].flat())].map(id=>{
    const route=WORLD_CONNECTIONS.find(r=>r.id===id);
    return [id,route?stripVertices(stripSections(route.points,route.width,2.5)):[]];
  }));
  return new Map(WORLD_CONNECTIONS.map(route=>{
    const deck=stripVertices(stripSections(route.points,route.width,2.5));
    const primaries=primaryByBranch.get(route.id)||[];
    return [route.id,primaries.reduce((v,id)=>subtractCoplanarRoadOverlap(v,primaryDecks.get(id)),deck)];
  }));
}

// The local ravine uses horizontal X offsets (not perpendicular river sections).
// Match its authored 48 quads so only duplicate coplanar water is removed.
export function riverDeckVertices(reach,sections=stripSections(reach.points,reach.width,2)){
  const deck=stripVertices(sections);
  if(reach.id!=='phlegethon-downstream')return deck;
  const local=ATLAS_WATER_REACHES.find(r=>r.id==='phlegethon-local');
  const mask=stripVertices(local.points.map(([x,y,z])=>({
    left:[x-local.width/2,y,z],right:[x+local.width/2,y,z],
  })));
  return subtractCoplanarRoadOverlap(deck,mask);
}

// Keep the original profiles for every reach. At the Phlegethon junction,
// the downstream shoulder crosses the upstream local water at an angle.
// Remove only the projected overlap: the sloping bank must not dam the inlet.
export function rawRiverBankVertices(reach,sections=stripSections(reach.points,reach.width,2)){
  const banks=[];
  for(const side of ['left','right']){
    const profile=sections.map(s=>{
      const p=s[side],c=s.center,dx=p[0]-c[0],dz=p[2]-c[2],d=Math.hypot(dx,dz)||1;
      return {left:[p[0],p[1]+.04,p[2]],right:[p[0]+dx/d*1.1,p[1]+.45,p[2]+dz/d*1.1]};
    });
    banks.push(...stripVertices(profile));
    const skirt=profile.map(({right:p},i)=>{
      const c=sections[i].center,dx=p[0]-c[0],dz=p[2]-c[2],d=Math.hypot(dx,dz)||1;
      const base=Math.min(3.414,p[1]-.18);
      return {left:p,right:[p[0]+dx/d*2.4,base,p[2]+dz/d*2.4]};
    });
    banks.push(...stripVertices(skirt));
  }
  return banks;
}
export function riverBankVertices(reach,sections=stripSections(reach.points,reach.width,2)){
  const banks=rawRiverBankVertices(reach,sections);
  if(reach.id!=='phlegethon-downstream')return banks;
  const local=ATLAS_WATER_REACHES.find(r=>r.id==='phlegethon-local');
  const mask=stripVertices(local.points.map(([x,y,z])=>({
    left:[x-local.width/2,y,z],right:[x+local.width/2,y,z],
  })));
  return subtractRoadOverlap(banks,mask,true);
}

export function createWorldRelief({world,roads,mesh,box,stone,mat,M,occluders,motionRoots,animations}){
  const material=(color)=>mat(color,{side:THREE.DoubleSide});
  const rock=material('#3b4036'),foot=material('#4b4d3f'),roadMat=material('#8a8773'),bed=material('#43473b');
  const waterMaterials={cocytus:material('#344541'),styx:material('#344541'),phlegethon:material('#5d2e24'),ameles:material('#9baca2')};
  const waterEdges={cocytus:material('#51594d'),styx:material('#51594d'),phlegethon:material('#a13e2b'),ameles:material('#62665a')};
  function surface(parent,name,vertices,material,order){
    if(!vertices.length)return null;
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
    const o=mesh(parent,geometry,material);o.name=name;o.renderOrder=order;return o;
  }
  // One mesh for all relief at each material. Preserve painter ordering below
  // local props but above the shared land top.
  const terrain=surface(world,'connected-terrain-relief',terrainReliefVertices(),rock,-3.9);occluders.push(terrain);
  // Continuous ribbon with a continuous shoulder rather than horizontal
  // stepping blocks. The existing bridge retains its individual piers.
  const decks=[],shoulders=[],bridgeRails=[];
  const deckByRoute=roadDecksByRoute();
  for(const route of WORLD_CONNECTIONS){
    const sections=stripSections(route.points,route.width,2.5);
    decks.push(...deckByRoute.get(route.id));
    for(const side of ['left','right']){
      const profile=sections.map(s=>{
        const p=s[side],c=s.center,dx=p[0]-c[0],dz=p[2]-c[2],d=Math.hypot(dx,dz)||1;
        const w=route.bridge?0:Math.min(3.5,Math.max(.4,(p[1]-route.base)*.3));
        return {left:p,right:[p[0]+dx/d*w,route.bridge?p[1]-.32:Math.min(p[1]-.08,route.base),p[2]+dz/d*w]};
      });
      shoulders.push(...stripVertices(profile));
    }
    if(route.bridge){
      for(let i=0;i<sections.length;i+=5){
        const [x,y,z]=sections[i].center;
        if(bridgePierAllowed(x,z))box(roads,route.width*.64,y-route.base,1.5,M.rock,x,(y+route.base)/2,z);
      }
      for(const side of ['left','right']){
        const raised=sections.map(s=>({left:s[side].map((v,i)=>i===1?v+.68:v),right:s[side].map((v,i)=>i===1?v+.86:v)}));
        bridgeRails.push(...stripVertices(raised));
        for(let i=0;i<sections.length;i+=3){const [x,y,z]=sections[i][side];box(roads,.2,.9,.2,M.stone,x,y+.45,z);}
      }
    }
  }
  surface(roads,'continuous-road-decks',decks,roadMat,0);
  // Shoulders join terrain below the regional floors. Their buried lower
  // faces must remain behind those floors in SVG as well as WebGL depth.
  surface(roads,'continuous-road-shoulders',shoulders,foot,-3.45);
  surface(roads,'bridge-parapets',bridgeRails,roadMat,0);
  // Water ribbons meet the actual regional surfaces. Slightly raised banks
  // mask the former flat terrain at the outside edges, and continuous skirts
  // support elevated headwaters. Water is never laid across lake interiors.
  for(const reach of RIVER_REACHES){
    const sections=stripSections(reach.points,reach.width,2);
    const water=surface(world,reach.id,riverDeckVertices(reach,sections),waterMaterials[reach.kind],-3.75);water.castShadow=false;
    if(motionRoots&&animations){
      const travel=riverTravel(reach.points),marks=[],count=Math.max(2,Math.min(7,Math.ceil(travel.length/15)));
      const glint=mat(reach.kind==='phlegethon'?'#d57552':'#a2b3a5',{transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide},true);
      for(let i=0;i<count;i++){
        const root=new THREE.Group();root.name=reach.id+'-flow-'+i;root.userData.motionRadius=Math.min(2,reach.width*.45);world.add(root);motionRoots.push(root);
        const streak=box(root,Math.min(4,reach.width*.8),.025,.09,glint);streak.castShadow=false;streak.renderOrder=-3.6;
        marks.push({root,streak,offset:(i+.3)*travel.length/count,lane:(i%3-1)*reach.width*.21});
      }
      const update=time=>marks.forEach(({root,streak,offset,lane})=>{
        const {position:p,direction:d,fraction:t}=sampleRiver(travel,offset+time*(reach.kind==='phlegethon'?1.5:1.9));
        const horizontal=Math.hypot(d[0],d[2])||1;
        root.position.set(p[0]-d[2]/horizontal*lane,p[1]+.085,p[2]+d[0]/horizontal*lane);
        root.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(...d).normalize());
        streak.scale.x=Math.max(.015,Math.min(1,t*18,(1-t)*18));
      });update(0);animations.push(update);
    }
    const banks=riverBankVertices(reach,sections);
    occluders.push(surface(world,reach.id+'-banks',banks,waterEdges[reach.kind],-3.7));
    if(reach.end){
      const p=reach.end==='spring'?reach.points[0]:reach.points.at(-1),q=reach.end==='spring'?reach.points[1]:reach.points.at(-2);
      const dx=p[0]-q[0],dz=p[2]-q[2],d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
      const radius=Math.max(2,reach.width*.68);
      // Round terminal pool meets a dark fissure, not a squared-off ribbon.
      const supportHeight=Math.max(.12,p[1]-3.4-.02);
      const support=mesh(world,new THREE.CylinderGeometry(radius*1.1,radius*1.6,supportHeight,20),bed,p[0],p[1]-.02-supportHeight/2,p[2]);
      support.name=reach.id+'-terminal-ground';support.renderOrder=-3.85;occluders.push(support);
      const pool=new THREE.CircleGeometry(radius,20);pool.rotateX(-Math.PI/2);
      const basin=mesh(world,pool,waterMaterials[reach.kind],p[0],p[1]-.006,p[2]);basin.name=reach.id+'-terminal-pool';basin.renderOrder=-3.76;basin.castShadow=false;
      const g=new THREE.Group();g.name=reach.id+'-rock-terminal';world.add(g);
      for(const s of [-1,1]){
        const x=p[0]+ux*radius-uz*s*radius,z=p[2]+uz*radius+ux*s*radius;
        stone(g,radius, M.rock,x,p[1]+radius*.54,z,[1.1,1.5,1.15]);
      }
      stone(g,radius,M.rock,p[0]+ux*radius*1.35,p[1]+radius*1.6,p[2]+uz*radius*1.35,[1.65,.85,1.65]);occluders.push(g);
    }
  }
}
