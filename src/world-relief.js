import * as THREE from 'three';
import { TERRAIN_APRONS, RELIEF_HILLS, WORLD_CONNECTIONS, RIVER_REACHES, stripSections, ringOutline, clearRelief, hillOutline, bridgePierAllowed, riverTravel, sampleRiver } from './world-geography.js';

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
  const terrain=surface(world,'connected-terrain-relief',slopes,rock,-3.9);occluders.push(terrain);
  // Continuous ribbon with a continuous shoulder rather than horizontal
  // stepping blocks. The existing bridge retains its individual piers.
  const decks=[],shoulders=[],bridgeRails=[];
  for(const route of WORLD_CONNECTIONS){
    const sections=stripSections(route.points,route.width,2.5);
    decks.push(...stripVertices(sections));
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
    const water=surface(world,reach.id,stripVertices(sections),waterMaterials[reach.kind],-3.75);water.castShadow=false;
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
