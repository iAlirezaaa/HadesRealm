import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WORLD_BOUNDS } from './world-layout.js';

// A designed chthonic palace and landscape, informed by the columned royal
// precincts on South Italian underworld vessels. These dimensions and this
// plan are contemporary staging, not an archaeological reconstruction.
export function createSovereignArchitecture({ parent, webgl = true }) {
  const root = new THREE.Group(); root.name = 'sovereign-underworld'; parent.add(root);
  const occluders = [], groups = [], materials = new Set();
  const material = (color, extra = {}) => {
    const result = new THREE.MeshStandardMaterial({ color, roughness: 0.93, flatShading: true, ...extra });
    materials.add(result); return result;
  };
  const M = {
    basalt: material('#252522'), charcoal: material('#171916'), cutStone: material('#353732'),
    stone: material('#77796d'), bone: material('#c6c0ac'), ivory: material('#ddd3ba'),
    gold: material('#ac8851', { metalness: webgl ? 0.46 : 0, roughness: 0.66 }),
    bronze: material('#6b5537', { metalness: webgl ? 0.36 : 0, roughness: 0.78 }),
    black: material('#10120f'), clay: material('#5c4031'), vermilion: material('#EF4B32'),
    ore: material('#d1b57a', { emissive:'#8d6632', emissiveIntensity:0.12 }),
    mistRock: material('#3e4139'),
  };
  const mesh = (group, geometry, mat, x = 0, y = 0, z = 0, rotation) => {
    const result = new THREE.Mesh(geometry, mat); result.position.set(x, y, z);
    if (rotation) result.rotation.set(...rotation);
    result.castShadow = result.receiveShadow = true; group.add(result); return result;
  };
  const box = (g, w, h, d, m, x = 0, y = 0, z = 0, r) => mesh(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, r);
  // SVG sorts projected faces by their average depth. A continent-sized floor
  // triangle crossing the close camera's near plane would otherwise paint
  // across the throne backs. Small panels preserve local depth relationships.
  const slab = (g, w, h, d, m, x, y, z) => mesh(g, new THREE.BoxGeometry(w, h, d, webgl?1:Math.ceil(w/5), 1, webgl?1:Math.ceil(d/5)), m, x, y, z);
  const cylinder = (g, rt, rb, h, m, x = 0, y = 0, z = 0, sides = 10, r) => mesh(g, new THREE.CylinderGeometry(rt, rb, h, sides), m, x, y, z, r);
  const rock = (g, radius, mat, x, y, z, scale) => {
    const stone = mesh(g, new THREE.IcosahedronGeometry(radius, 0), mat, x, y, z);
    if (scale) stone.scale.set(...scale); return stone;
  };
  const group = name => { const result = new THREE.Group(); result.name = name; root.add(result); groups.push(result); return result; };
  function batch(g, background = false) {
    g.updateWorldMatrix(true, true);
    const inverse = g.matrixWorld.clone().invert(), buckets = new Map(), originals = [];
    g.traverse(object => {
      if (!object.isMesh) return;
      let geometry = object.geometry.clone();
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
      if (geometry.index) { const flat = geometry.toNonIndexed(); geometry.dispose(); geometry = flat; }
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      if (!geometry.getAttribute('uv')) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 2), 2));
      for (const key of Object.keys(geometry.attributes)) if (!['position','normal','uv'].includes(key)) geometry.deleteAttribute(key);
      if (!buckets.has(object.material)) buckets.set(object.material, []);
      buckets.get(object.material).push(geometry); originals.push(object);
    });
    originals.forEach(object => { object.removeFromParent(); object.geometry.dispose(); });
    for (const [mat, geometries] of buckets) {
      const geometry = mergeGeometries(geometries, false); geometries.forEach(item => item.dispose());
      if (geometry) {
        const object = mesh(g, geometry, mat);
        // The host draws its ground/water in explicit negative painter layers.
        // These outer cavern silhouettes must precede that ground in SVG:
        // default order 0 otherwise paints their below-ground feet across
        // nearer islands and meadows, leaving the residents visually afloat.
        // Native WebGL retains ordinary depth testing and the default order.
        if (background && !webgl) {
          object.renderOrder = -8.6;
          object.userData.preserveRenderOrder = true;
        }
      }
    }
    occluders.push(g);
  }
  function beam(g, from, to, thickness, mat, depth = thickness) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), delta = b.clone().sub(a);
    const result = box(g, thickness, delta.length(), depth, mat);
    result.position.copy(a).add(b).multiplyScalar(0.5);
    result.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize());
    return result;
  }
  function triangularPrism(g, width, height, depth, mat, x, y, z) {
    const shape = new THREE.Shape(); shape.moveTo(-width/2,0); shape.lineTo(width/2,0); shape.lineTo(0,height); shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}); geometry.translate(0,0,-depth/2);
    return mesh(g,geometry,mat,x,y,z);
  }
  function flutedColumn(g, x, z, base, height, radius = 1.1, gilded = false) {
    box(g,radius*3.1,0.65,radius*3.1,M.basalt,x,base+0.325,z);
    cylinder(g,radius*1.3,radius*1.46,0.45,M.stone,x,base+0.85,z,12);
    const geometry = new THREE.CylinderGeometry(radius*0.84,radius,height-2.3,20,1);
    const points = geometry.getAttribute('position');
    for (let i=0;i<points.count;i++) {
      const px=points.getX(i),pz=points.getZ(i), angle=Math.atan2(pz,px);
      const factor=1+0.045*Math.cos(angle*10); points.setX(i,px*factor); points.setZ(i,pz*factor);
    }
    geometry.computeVertexNormals();
    mesh(g,geometry,M.bone,x,base+1.3+(height-2.3)/2,z);
    cylinder(g,radius*1.35,radius*0.88,0.55,gilded?M.gold:M.ivory,x,base+height-0.75,z,12);
    box(g,radius*3.1,0.55,radius*2.8,M.bone,x,base+height-0.21,z);
    // Angular volutes recall Ionic capitals without adopting modern scrollwork.
    for (const side of [-1,1]) {
      const cx=x+side*radius*1.25;
      cylinder(g,radius*0.43,radius*0.43,radius*0.48,gilded?M.gold:M.stone,cx,base+height-0.55,z+radius*1.01,8,[Math.PI/2,0,0]);
      cylinder(g,radius*0.19,radius*0.19,radius*0.49,M.basalt,cx,base+height-0.55,z+radius*1.02,8,[Math.PI/2,0,0]);
    }
  }
  function meander(g, x, y, z, count, unit, mat = M.gold) {
    for(let i=0;i<count;i++) {
      const cx=x+i*unit*2.2;
      box(g,unit*1.7,unit*.18,.12,mat,cx,y+unit*.6,z);
      box(g,unit*.18,unit*1.2,.12,mat,cx-unit*.76,y,z);
      box(g,unit*1.3,unit*.18,.12,mat,cx-unit*.2,y-unit*.6,z);
      box(g,unit*.18,unit*.65,.12,mat,cx+unit*.36,y-unit*.22,z);
    }
  }
  function vessel(g, x, y, z, size = 1, pale = false) {
    const profile = [[0,0],[.42,.08],[.24,.24],[.53,.65],[.62,1.3],[.48,1.66],[.18,1.9],[.13,2.45],[.3,2.54],[.3,2.7]];
    const geometry = new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r*size,h*size)),8);
    mesh(g,geometry,pale?M.bone:M.clay,x,y,z);
    cylinder(g,.305*size,.305*size,.11*size,M.bronze,x,y+2.58*size,z,8);
    cylinder(g,.547*size,.55*size,.17*size,pale?M.basalt:M.bone,x,y+1.42*size,z,8);
    // A tall lekythos handle and dark body band; no invented inscription.
    beam(g,[x+.16*size,y+2.3*size,z],[x+.58*size,y+1.9*size,z],.11*size,pale?M.bone:M.clay);
    beam(g,[x+.58*size,y+1.9*size,z],[x+.51*size,y+1.45*size,z],.11*size,pale?M.bone:M.clay);
  }

  // The enclosing land is built from enormous separate rock buttresses. Move
  // the perimeter when the country grows; never enlarge the palace, people or
  // individual cliffs. The former literal -410 / +410 lines cut through the
  // fifth chapter's northern and eastern locations in actual WebGL views.
  // Clearance includes the rotated buttresses, front masonry and overhangs.
  const countryWidth=WORLD_BOUNDS.maxX-WORLD_BOUNDS.minX;
  const rearLine=WORLD_BOUNDS.minZ-110;
  const back = group('cavern-royal-backwall');
  for(let i=0;i<22;i++) {
    const x=WORLD_BOUNDS.minX-15+i*(countryWidth+30)/21, h=108+((i*37)%86), z=rearLine-((i*11)%29);
    const p=rock(back,1,i%3?M.charcoal:M.basalt,x,h*.47,z,[23,h*.65,27]); p.rotation.y=i*.37;
    box(back,15+(i%3)*5,h*.78,17,M.cutStone,x-8,h*.35,z+17,[0,.15*Math.sin(i),.03*Math.sin(i*1.3)]);
    rock(back,1,M.charcoal,x+5,h+28,z-8,[30,27,41]);
    if(i%3===0) rock(back,1,M.black,x,193,z+11,[13,63,19]);
  }
  batch(back, true);
  for(const side of [-1,1]) {
    const cliffs=group(side<0?'cavern-west-escarpment':'cavern-east-escarpment');
    for(let i=0;i<20;i++) {
      // Oceanus has no opposing western bank. The cavern resumes beyond the
      // northern and southern coastal districts, leaving this vista open.
      // Keep the same eleven western buttresses, distributing them into two
      // bands with clearance for their complete rotated primitive footprints.
      if(side<0&&i>=5&&i<=13)continue;
      const z=side>0
        ? WORLD_BOUNDS.minZ+5+i*(WORLD_BOUNDS.maxZ-WORLD_BOUNDS.minZ+15)/19
        : i<5
          ? WORLD_BOUNDS.minZ+5+i*(-290-(WORLD_BOUNDS.minZ+5))/4
          : 85+(i-14)*(WORLD_BOUNDS.maxZ+20-85)/5;
      const x=(side<0?WORLD_BOUNDS.minX-110:WORLD_BOUNDS.maxX+110)+side*((i*7)%21), h=90+((i*29)%80);
      const p=rock(cliffs,1,i%3?M.basalt:M.charcoal,x,h*.36,z,[27,h*.62,22]);p.rotation.y=i*.29;
      box(cliffs,18,h*.8,15,M.cutStone,x-side*13,h*.34,z-5,[0,side*.23,.05*side]);
      if(i<8)rock(cliffs,1,M.black,x-side*7,195+(i%3)*14,z,[30,40,27]);
    }
    batch(cliffs, true);
  }
  const vault=group('hanging-vault-and-distant-depth');
  for(let i=0;i<10;i++) {
    const x=WORLD_BOUNDS.minX+85+i*(countryWidth-170)/9, z=WORLD_BOUNDS.minZ-155-(i%3)*15;
    rock(vault,1,M.black,x,238+(i%4)*13,z,[72,35,75]);
    cylinder(vault,17,1,57+(i%4)*18,i%2?M.charcoal:M.basalt,x,184,z+30,5,[0,0,.12*Math.sin(i)]);
  }
  // Far-facing stepped terraces provide a layered horizon in a cavern rather
  // than a solitary floating plinth. These remain environmental silhouettes.
  for(let i=0;i<8;i++) {
    const x=WORLD_BOUNDS.minX+100+i*(countryWidth-200)/7,z=WORLD_BOUNDS.minZ-85-(i%2)*14;
    box(vault,39,9,27,M.charcoal,x,21,z);
    for(let p=0;p<4;p++)box(vault,2.4,22+(i%3)*4,2.8,M.stone,x-12+p*8,37,z+8);
    box(vault,36,2.5,5,M.cutStone,x,49+(i%3)*2,z+8);
  }
  batch(vault, true);

  const palace=group('palace-of-the-two-sovereigns');
  // A strong stylobate and open central court make both seated rulers legible.
  // Build only the exposed step rims. Full stacked box tops would overlap
  // beneath the court, producing alternating triangles in SVG's painter sort.
  function terraceRim(width,depth,innerWidth,innerDepth,top,innerZ,material) {
    const sideWidth=(width-innerWidth)/2;
    for(const side of [-1,1])slab(palace,sideWidth,1,depth,material,20+side*(innerWidth+sideWidth)/2,top-.5,-126);
    const outerBack=-126-depth/2,outerFront=-126+depth/2,innerBack=innerZ-innerDepth/2,innerFront=innerZ+innerDepth/2;
    slab(palace,innerWidth,1,innerBack-outerBack,material,20,top-.5,(outerBack+innerBack)/2);
    slab(palace,innerWidth,1,outerFront-innerFront,material,20,top-.5,(outerFront+innerFront)/2);
  }
  terraceRim(103,65,98,61,26,-126,M.basalt);
  terraceRim(98,61,93,57,27,-126,M.basalt);
  terraceRim(93,57,77,43,28,-128,M.cutStone);
  slab(palace,77,.2,43,M.basalt,20,27.9,-128);
  for(const side of [-1,1]) {
    const x=20+side*44;
    slab(palace,9,3,58,M.charcoal,x,29.5,-126);
    for(let i=0;i<6;i++)flutedColumn(palace,x,-151+i*9.6,31,26,1.13,i%2===0);
    box(palace,10.5,2.0,61,M.cutStone,x,58,-126);
    box(palace,11.5,.55,62,M.gold,x,59.3,-126);
    box(palace,12.5,1.2,63,M.basalt,x,60.2,-126);
    // Recessed funerary niches on the inner faces of the wings.
    for(let i=0;i<5;i++) {
      const z=-149+i*11;
      box(palace,.8,8.8,5.6,M.black,x-side*4.7,35.4,z);
      box(palace,1.0,.42,6.2,M.bronze,x-side*5.0,40.1,z);
    }
  }
  // The back portico and pediment sit behind, never over, the myth performers.
  slab(palace,84,4.0,10,M.basalt,20,30,-151);
  for(let i=0;i<7;i++)flutedColumn(palace,-18+i*12.7,-149.7,32,27,1.4,true);
  box(palace,87,3.1,12,M.cutStone,20,60.7,-151);
  box(palace,89,.6,13,M.gold,20,62.6,-151);
  triangularPrism(palace,91,13,13,M.basalt,20,63,-151);
  triangularPrism(palace,76,9.7,.24,M.bronze,20,64.1,-144.35);
  triangularPrism(palace,68,8,.25,M.charcoal,20,64.6,-144.13);
  beam(palace,[-25.5,63,-144.1],[20,76,-144.1],.7,M.gold,.65);
  beam(palace,[20,76,-144.1],[65.5,63,-144.1],.7,M.gold,.65);
  meander(palace,-18,60.4,-144.85,12,2.9,M.bone);
  // A central pomegranate rosette is an explicit project motif, not an
  // invented ancient inscription or a replica of a museum object's carving.
  cylinder(palace,3.05,3.05,.35,M.bone,20,68.8,-143.8,16,[Math.PI/2,0,0]);
  cylinder(palace,2.4,2.4,.4,M.charcoal,20,68.8,-143.55,12,[Math.PI/2,0,0]);
  rock(palace,1.5,M.vermilion,20,68.4,-143.2,[1.05,1.15,.27]);
  for(let i=-1;i<=1;i++)cylinder(palace,.02,.22,.8,M.gold,20+i*.37,70.1,-143.2,4,[0,0,-i*.3]);
  // Colossal supporting pylons and limited gilding give the complex weight.
  for(const side of [-1,1]) {
    const x=20+side*49;
    box(palace,8.7,48,11,M.charcoal,x,49,-153);
    box(palace,9.8,1.6,12.2,M.gold,x,73.5,-153);
    box(palace,7.4,2.7,9.5,M.basalt,x,75.6,-153);
    triangularPrism(palace,9.8,5,11.5,M.cutStone,x,77,-153);
    for(let i=0;i<3;i++)box(palace,.45,34,1.1,M.bronze,x-2.3+i*2.3,50,-147.15);
  }
  for(const side of [-1,1]) {
    const x=20+side*24;
    box(palace,7,3.5,7,M.basalt,x,29.75,-102);
    vessel(palace,x,31.5,-102,2.4,true);
    for(let i=0;i<3;i++) {
      const px=20+side*(31+i*5.5);
      box(palace,3.4,.7,4.2,M.cutStone,px,28.35,-103);
      vessel(palace,px,28.7,-103,1.05,i%2===0);
    }
  }
  // The great stair is wide enough to read as an approach to a sovereign's
  // court. Side retaining blocks descend to the existing valley floor.
  for(let i=0;i<36;i++) {
    const y=3.4+(i+1)*.6,z=-54-i*1.2;
    box(palace,30,y-3.4,1.36,M.cutStone,20,3.4+(y-3.4)/2,z);
    box(palace,30,.15,1.36,i%4===0?M.bone:M.stone,20,y+.07,z);
    for(const side of [-1,1]) {
      box(palace,2.2,y-3.4+2.1,1.45,M.basalt,20+side*17,3.4+(y-3.4+2.1)/2,z);
      if(i%6===0) {
        box(palace,3,1.0,3,M.bronze,20+side*17,y+2.3,z);
        cylinder(palace,1.0,.48,1.2,M.gold,20+side*17,y+3.3,z,8);
      }
    }
  }
  // The final shallow steps align the 25-unit acropolis with the 28-unit court.
  for(let i=0;i<6;i++)box(palace,30-i*.2,.5,1.2,M.stone,20,25.25+i*.5,-96.8-i*1.1);
  batch(palace);

  // Mineral wealth is revealed in the rock below the palace: a designed
  // metaphor for Plouton's riches, separate from his agricultural abundance.
  const wealth=group('exposed-mineral-veins');
  for(let i=0;i<17;i++) {
    const side=i%2?-1:1, n=Math.floor(i/2);
    const x=side<0?-5-(n%5)*7.2:45+(n%4)*7.8,z=-84-Math.floor(n/5)*4,y=4.5+(i%4)*1.5;
    rock(wealth,1,M.basalt,x,y,z,[5.3,5+(i%3)*2.2,5]);
    for(let j=0;j<3;j++) {
      const a=[x-2.2+j*1.3,y+2.1,z+4.2],b=[x-.9+j*1.4,y+5.3+(j%2),z+3.6];
      beam(wealth,a,b,.22,M.ore,.14);
    }
    if(i%3===0) {
      cylinder(wealth,.0,1.4,7.0,M.bronze,x+2,y+4.5,z+2,5,[0,0,.35]);
      cylinder(wealth,.0,.65,4.8,M.ore,x+1.1,y+4.9,z+3.2,5,[0,0,-.26]);
    }
  }
  // Chthonic doors in stone expose depth behind the mineral outcrop.
  for(let i=0;i<3;i++) {
    const x=[-23,-7,57][i];
    box(wealth,6,9,.25,M.black,x,8.0,-89);
    box(wealth,1,10,1,M.bronze,x-3.4,8.2,-88.4);
    box(wealth,1,10,1,M.bronze,x+3.4,8.2,-88.4);
    box(wealth,8,1,1,M.cutStone,x,13.3,-88.4);
  }
  batch(wealth);

  // A road of funerary stelae and tall oil vessels grounds the realm in Greek
  // commemorative forms. Their reliefs are abstract, with no forged epitaphs.
  const cemetery=group('road-of-memory');
  for(let i=0;i<24;i++) {
    // The memorial approach sits east of the Homeric grove, leaving its
    // willow shore and water legible from the authored close cameras.
    const x=-166+(i%4)*9, z=40-Math.floor(i/4)*7, height=4.6+(i%4)*1.0;
    const g=new THREE.Group();g.position.set(x,3.4,z);g.rotation.y=.35+((i%3)-1)*.12;cemetery.add(g);
    box(g,4.1,.55,2.5,M.basalt,0,.275,0);
    box(g,2.8,height,.82,M.stone,0,.55+height/2,0);
    box(g,2.15,height-1.0,.2,M.charcoal,0,.75+height/2,.46);
    triangularPrism(g,3.4,1.1,1.3,M.bone,0,height+.55,0);
    cylinder(g,.47,.47,.16,M.bone,0,height*.73,.62,8,[Math.PI/2,0,0]);
    box(g,1.1,height*.36,.16,M.bone,0,height*.44,.62);
    if(i%4===0)vessel(g,2.2,.55,.5,.88,true);
  }
  batch(cemetery);

  // Tomb façades at the western and eastern cliffs continue beyond the crowds.
  for(const side of [-1,1]) {
    const catacombs=group(side<0?'western-rock-cut-necropolis':'eastern-rock-cut-necropolis');
    for(let i=0;i<9;i++) {
      // Open the western cliff around the independent Cocytus and grove.
      // The remaining façades frame their approaches rather than occupy them.
      if(side<0 && i>=3 && i<=7)continue;
      // The east burial wall opens away from Ixion's approaching camera.
      const x=side*(213+(i%3)*8+(side>0&&i===6?24:0)),z=-160+i*25,base=6+(i%3)*8;
      const g=new THREE.Group();g.position.set(x,base,z);g.rotation.y=side<0?Math.PI/2:-Math.PI/2;catacombs.add(g);
      box(g,14,19,6,M.basalt,0,9.5,0);
      box(g,7.5,12,.2,M.black,0,7.7,3.1);
      for(const sx of [-5.4,5.4])flutedColumn(g,sx,3.6,0,15,.76,false);
      box(g,14.5,1.2,3,M.stone,0,16,3.5);
      triangularPrism(g,16,4.2,3.5,M.cutStone,0,16.6,3.5);
      for(let s=0;s<4;s++)box(g,14+s*1.0,.4,1.3,M.cutStone,0,.2-s*.4,4.8+s*1.2);
    }
    batch(catacombs);
  }
  const crossroads=group('bronze-underworld-boundaries');
  for(const [x,z,rotation] of [[-72,41,.0],[64,-17,.3],[75,-43,.5]]) {
    const g=new THREE.Group();g.position.set(x,3.4,z);g.rotation.y=rotation;crossroads.add(g);
    for(const side of [-1,1]) {
      box(g,2.2,13,3.4,M.basalt,side*6.3,6.5,0);
      box(g,3.0,.8,4.0,M.gold,side*6.3,13.2,0);
      for(let n=0;n<4;n++)box(g,.18,9,.15,M.bronze,side*6.3-.6+n*.4,6.8,1.77);
    }
    box(g,15.5,1.4,3.5,M.cutStone,0,14.2,0);
    meander(g,-5.5,14.1,1.82,6,.9,M.gold);
  }
  batch(crossroads);

  let triangles=0,meshes=0;
  root.traverse(object=>{if(object.isMesh){meshes++;triangles+=(object.geometry.index?.count||object.geometry.getAttribute('position').count)/3;}});
  return { root, occluders, getInfo:()=>({palace:'open-dual-throne-court',architectureGroups:groups.length,triangles,meshes}) };
}
