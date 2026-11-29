import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ISLAND_LANDFORMS } from './world-layout.js';

// Two distinct traditions share this authored atlas, not one ancient map.
// Odyssey 4.561–569 places Rhadamanthys in Elysium at the world's edge and
// describes a gentle west wind. Works and Days 167–173 gives the heroes islands
// beside Oceanus and abundant harvests. Colonnades, crops, island outlines,
// figure poses, dimensions and their adjacency here are contemporary staging.
export const BLESSED_VIEWS = Object.freeze({
  elysium: Object.freeze({
    overview: { target: [-160, 20, -132], position: [-98, 79, -44], bounds: [[-203, 16, -168], [-120, 42, -94]], portraitOffset: [.48, 1.1, 1] },
    rhadamanthys: { target: [-158, 18.2, -122], position: [-143, 25, -101], bounds: [[-163, 16, -126], [-152, 21, -117]], portraitOffset: [.35, .55, 1] },
    breeze: { target: [-179, 18.2, -137], position: [-162, 28, -106], bounds: [[-190, 16, -149], [-168, 22.5, -127]], portraitOffset: [.25, .7, 1] },
  }),
  'isles-blessed': Object.freeze({
    overview: { target: [-283, 9, -154], position: [-369, 97, -34], bounds: [[-326, -1, -210], [-242, 29, -107]], portraitOffset: [.45, 1.3, 1] },
    heroes: { target: [-278, 11.8, -148], position: [-300, 22, -117], bounds: [[-286, 9, -154], [-269, 18, -139]], portraitOffset: [-.4, .7, 1] },
    harvest: { target: [-309, 8.3, -184], position: [-337, 27, -151], bounds: [[-322, 5.8, -199], [-296, 17, -171]], portraitOffset: [-.5, .8, 1] },
  }),
});

export function createBlessedEnvironments({ parent, webgl = true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('The blessed landscapes need a Three.js parent.');
  const root = new THREE.Group(); root.name = 'elysium-and-the-blessed-islands'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name = 'blessed-environments-static'; root.add(staticRoot);
  const motionRoots = [], occluders = [], animations = [], geometries = new Set(), materials = new Set();
  const counts = { islands: 0, columns: 0, trees: 0, grainStalks: 0, authoredResidents: 0 };
  let disposed = false, clock = 0;
  const own = geometry => { geometries.add(geometry); return geometry; };
  const material = (color, extra = {}) => {
    const options = { color, side: THREE.DoubleSide, ...extra };
    const value = webgl ? new THREE.MeshStandardMaterial({ roughness: .93, flatShading: true, ...options }) : new THREE.MeshLambertMaterial(options);
    materials.add(value); return value;
  };
  const M = {
    rock: material('#393c32'), cut: material('#747967'), meadow: material('#7b8065'),
    field: material('#8e8a64'), path: material('#b8ae8c'), bone: material('#d9d0b7'),
    ivory: material('#e6d9c7'), shadow: material('#535c49'), leaf: material('#697556'),
    leafLight: material('#919578'), bark: material('#565747'), gold: material('#b69b61'),
    grain: material('#b4a36b'), grainLight: material('#d0bd81'), robe: material('#b8b69c'),
    darkCloth: material('#77785f'), sea: material('#27342f'), seaLine: material('#667b6d'),
    red: material('#ef4b32'),
  };
  const G = {
    box: own(new THREE.BoxGeometry()), cylinder: own(new THREE.CylinderGeometry(1, 1, 1, 8)),
    taper: own(new THREE.CylinderGeometry(.72, 1, 1, 8)),
    robe: own(new THREE.CylinderGeometry(.34, .66, 1, 7)),
    rock: own(new THREE.IcosahedronGeometry(1, 0)), leaf: own(new THREE.OctahedronGeometry(1, 0)),
  };
  const group = (name, container = staticRoot) => { const g = new THREE.Group(); g.name = name; container.add(g); return g; };
  const moving = name => { const g = group(name, root); g.userData.dynamic = true; motionRoots.push(g); return g; };
  const mesh = (p, geometry, mat, x = 0, y = 0, z = 0, scale = [1, 1, 1]) => {
    const o = new THREE.Mesh(geometry, mat); o.position.set(x, y, z); o.scale.set(...scale);
    o.castShadow = o.receiveShadow = webgl; p.add(o); return o;
  };
  const box = (p, w, h, d, mat, x = 0, y = 0, z = 0) => mesh(p, G.box, mat, x, y, z, [w, h, d]);
  const cylinder = (p, r, h, mat, x = 0, y = 0, z = 0) => mesh(p, G.cylinder, mat, x, y, z, [r, h, r]);
  const rock = (p, mat, x, y, z, scale) => mesh(p, G.rock, mat, x, y, z, scale);
  function beam(p, a, b, radius, mat, tapered = false) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), length = from.distanceTo(to);
    const o = mesh(p, tapered ? G.taper : G.cylinder, mat, 0, 0, 0, [radius, length, radius]);
    o.position.copy(from).add(to).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); return o;
  }
  function batch(container, renderOrder = 0) {
    container.updateWorldMatrix(true, true);
    const inverse = container.matrixWorld.clone().invert(), buckets = new Map(), originals = [];
    container.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      if (g.index) { const old = g; g = old.toNonIndexed(); old.dispose(); }
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal'].includes(name)) g.deleteAttribute(name);
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push(g); originals.push(o);
    });
    originals.forEach(o => o.removeFromParent());
    for (const [mat, parts] of buckets) {
      const g = mergeGeometries(parts); parts.forEach(p => p.dispose());
      const o = mesh(container, own(g), mat); o.renderOrder = renderOrder; o.userData.preserveRenderOrder = true;
    }
  }
  function polygon(p, points, y, mat) {
    const shape = new THREE.Shape(); points.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    const geometry = own(new THREE.ShapeGeometry(shape)); geometry.rotateX(-Math.PI / 2);
    return mesh(p, geometry, mat, 0, y, 0);
  }
  function paving(p, points, width, mat = M.path) {
    for (let i = 1; i < points.length; i++) {
      const a = new THREE.Vector3(...points[i - 1]), b = new THREE.Vector3(...points[i]), distance = a.distanceTo(b);
      const n = Math.ceil(distance / 2.6), angle = Math.atan2(b.x - a.x, b.z - a.z);
      for (let j = 0; j < n; j++) { const v = a.clone().lerp(b, (j + .5) / n); box(p, width, .07, distance / n * .91, mat, v.x, v.y, v.z).rotation.y = angle; }
    }
  }
  function column(p, x, z, base, height, r = .7) {
    counts.columns++;
    box(p, r * 3.0, .38, r * 3.0, M.cut, x, base + .19, z);
    cylinder(p, r * 1.25, .3, M.bone, x, base + .51, z);
    const g = own(new THREE.CylinderGeometry(r * .82, r, height - 1.4, 16));
    const positions = g.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const factor = 1 + .06 * Math.cos(8 * Math.atan2(positions.getZ(i), positions.getX(i)));
      positions.setX(i, positions.getX(i) * factor); positions.setZ(i, positions.getZ(i) * factor);
    }
    g.computeVertexNormals(); mesh(p, g, M.bone, x, base + .7 + (height - 1.4) / 2, z);
    cylinder(p, r * 1.23, .3, M.bone, x, base + height - .49, z);
    box(p, r * 2.9, .4, r * 2.9, M.ivory, x, base + height - .14, z);
  }
  function pediment(p, width, height, depth, x, y, z) {
    const shape = new THREE.Shape(); shape.moveTo(-width / 2, 0); shape.lineTo(width / 2, 0); shape.lineTo(0, height); shape.closePath();
    const g = own(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })); g.translate(0, 0, -depth / 2);
    mesh(p, g, M.cut, x, y, z);
    beam(p, [x - width / 2, y, z + depth / 2 + .04], [x, y + height, z + depth / 2 + .04], .13, M.gold);
    beam(p, [x, y + height, z + depth / 2 + .04], [x + width / 2, y, z + depth / 2 + .04], .13, M.gold);
  }
  function tree(p, x, y, z, height, cypress = false) {
    counts.trees++;
    beam(p, [x, y, z], [x + .2, y + height * .71, z], .27, M.bark, true);
    if (cypress) {
      for (let i = 0; i < 3; i++) rock(p, i === 1 ? M.leafLight : M.leaf, x + .2, y + height * (.45 + i * .18), z, [height * (.14 - i * .025), height * .31, height * (.12 - i * .024)]);
    } else {
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2;
        beam(p, [x, y + height * .38, z], [x + Math.cos(angle) * 2, y + height * .72, z + Math.sin(angle) * 1.6], .14, M.bark, true);
        rock(p, i % 2 ? M.leafLight : M.leaf, x + Math.cos(angle) * 1.3, y + height * .76, z + Math.sin(angle), [2.4, height * .22, 1.8]);
      }
    }
  }
  function grainGeometry() {
    const vertices = [];
    const tri = (a, b, c) => vertices.push(...a, ...b, ...c);
    for (const angle of [0, Math.PI / 2]) {
      const dx = Math.cos(angle) * .025, dz = Math.sin(angle) * .025;
      tri([-dx, 0, -dz], [dx, 0, dz], [.12 + dx, .9, dz]);
      tri([-dx, 0, -dz], [.12 + dx, .9, dz], [.12 - dx, .9, -dz]);
    }
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      const y = .65 + i * .115;
      tri([.1, y, 0], [.1 + side * .2, y + .12, .045], [.12, y + .2, .015]);
    }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.computeVertexNormals(); return g;
  }
  G.grain = grainGeometry();
  function grainPatch(p, x, y, z, rows, cols, gap = .62, shade = 0) {
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const sx = x + (col - (cols - 1) / 2) * gap + Math.sin(row * 3 + col) * .12;
      const sz = z + (row - (rows - 1) / 2) * gap;
      const s = .8 + (row * 7 + col * 11) % 9 * .055;
      mesh(p, G.grain, (row + col + shade) % 4 ? M.grain : M.grainLight, sx, y, sz, [s, s, s]).rotation.y = row * .31 + col * .18;
      counts.grainStalks++;
    }
  }
  function resident(p, name, x, y, z, height = 1.7, facing = 0, robe = M.robe) {
    counts.authoredResidents++;
    const actor = group(name, p); actor.position.set(x, y, z); actor.scale.setScalar(height / 1.7); actor.rotation.y = facing;
    mesh(actor, G.robe, robe, 0, .63, 0, [.49, 1.15, .42]);
    box(actor, .62, .22, .38, robe, 0, 1.13, 0);
    const head = group(name + '-head', actor); head.position.set(0, 1.47, 0);
    rock(head, M.bone, 0, 0, 0, [.19, .23, .18]);
    rock(head, M.darkCloth, 0, .07, -.08, [.2, .2, .15]);
    box(head, .055, .11, .09, M.bone, 0, 0, .17);
    const arms = [];
    for (const side of [-1, 1]) {
      const arm = group(name + '-arm-' + side, actor); arm.position.set(side * .29, 1.1, 0);
      beam(arm, [0, 0, 0], [side * .08, -.47, .05], .065, robe);
      rock(arm, M.bone, side * .08, -.5, .07, [.075, .10, .075]); arms.push(arm);
      box(actor, .15, .14, .28, M.darkCloth, side * .13, .06, .07);
    }
    return { actor, head, arms };
  }

  const field = group('elysium-meadow-floor'), fieldPatches = group('elysium-meadow-drift-surfaces'), fieldPaths = group('elysium-meadow-paths'), precinct = group('elysium-open-colonnade'), plants = group('elysium-meadow-planting');
  polygon(field, [[-203,-109],[-199,-151],[-174,-166],[-132,-162],[-119,-141],[-127,-104],[-160,-92],[-186,-100]], 16.04, M.meadow);
  polygon(fieldPatches, [[-198,-144],[-178,-153],[-164,-148],[-174,-128],[-193,-123]], 16.065, M.field);
  polygon(fieldPatches, [[-151,-145],[-130,-143],[-126,-128],[-142,-117],[-154,-126]], 16.066, M.field);
  paving(fieldPaths, [[-127,16.1,-101],[-143,16.1,-111],[-158,16.1,-122],[-164,16.1,-145],[-164,16.1,-153]], 3.8);
  paving(fieldPaths, [[-158,16.1,-122],[-178,16.1,-115],[-199,16.1,-109]], 2.5);
  // The long open stoa frames a horizon; its roof is kept behind the residents.
  for (let i = 0; i < 4; i++) box(precinct, 72 - i * 1.2, .28, 10 - i * .65, i % 2 ? M.path : M.cut, -160, 16.14 + i * .28, -155);
  for (let i = 0; i < 9; i++) column(precinct, -190 + i * 7.5, -152.4, 17.12, 12.4, .71);
  for (let i = 0; i < 5; i++) column(precinct, -190 + i * 15, -158.4, 17.12, 12.4, .71);
  box(precinct, 65, .75, 8.2, M.cut, -160, 29.94, -155.4);
  box(precinct, 66, .25, 8.6, M.bone, -160, 30.43, -155.4);
  pediment(precinct, 23, 4.3, 8.8, -160, 30.6, -155.4);
  // Broad triglyph rhythm; no fabricated lettering or museum-copy claim.
  for (let i = 0; i < 16; i++) box(precinct, .38, .56, .09, M.bone, -189 + i * 3.9, 29.97, -151.24);
  for (const [x,z,h] of [[-199,-150,14],[-191,-165,18],[-129,-159,16],[-120,-142,15],[-202,-120,11],[-184,-99,10]]) tree(plants,x,16.05,z,h,true);
  for (const [x,z,h] of [[-189,-134,7],[-132,-115,6.4],[-181,-147,6.8]]) tree(plants,x,16.05,z,h);
  for (const [x,z] of [[-183,-140],[-185,-129],[-176,-142],[-140,-136],[-135,-129],[-147,-128]]) grainPatch(plants,x,16.09,z,5,7,.62);
  for (const [i,x,z] of [[0,-174,-135],[1,-181,-137],[2,-173,-145]]) {
    const wind = moving('elysium-west-wind-grain-' + i); wind.position.set(x,16.1,z);
    grainPatch(wind,0,0,0,5,7,.58,i); batch(wind);
    animations.push(t=>{wind.rotation.z=Math.sin(t*.62+i*.85)*.043;wind.rotation.x=Math.cos(t*.43+i)*.018;});
  }
  const rhadaRoot = moving('elysium-Rhadamanthys-breath');
  const rhada = resident(rhadaRoot,'Rhadamanthys-in-Elysium',-158,16.1,-122,3.15,.22,M.ivory);
  rock(rhada.head,M.gold,0,.13,-.09,[.2,.17,.16]);
  rock(rhada.head,M.bone,0,-.14,.075,[.16,.18,.12]);
  const staff = cylinder(rhada.actor,.035,2.4,M.gold,.49,1.2,.11);
  rock(rhada.actor,M.gold,.49,2.45,.11,[.10,.15,.10]);
  rhada.arms[1].rotation.z=-.35;
  animations.push(t=>{rhada.head.rotation.y=Math.sin(t*.19)*.13;rhada.arms[0].rotation.x=-.1+Math.sin(t*.32)*.05;staff.rotation.z=Math.sin(t*.22)*.015;});
  // A westward cloth edge provides a readable breeze without inventing a
  // literal wind god as a new character in the research catalogue.
  const breeze = moving('elysium-west-wind-cloth'); breeze.position.set(-184,17.2,-133);
  const clothShape = new THREE.Shape(); clothShape.moveTo(0,0); clothShape.lineTo(2.9,.15); clothShape.lineTo(3.4,-1.1); clothShape.lineTo(.15,-1.4); clothShape.closePath();
  const cloth = mesh(breeze,own(new THREE.ShapeGeometry(clothShape)),M.path); cloth.rotation.y=-.65;
  beam(precinct,[-184,16.05,-133],[-184,18,-133],.07,M.gold);
  animations.push(t=>{breeze.rotation.y=Math.sin(t*.36)*.13;cloth.rotation.x=Math.sin(t*.57)*.11;});
  for (const [i,x,z] of [[0,-153,-119],[1,-151,-121],[2,-163,-117],[3,-172,-113],[4,-177,-116],[5,-145,-107],[6,-143,-109],[7,-189,-111],[8,-191,-113],[9,-169,-149],[10,-172,-149],[11,-140,-145]]) resident(precinct,'Elysian-resident-'+i,x,16.1,z,1.65+i%3*.06,.5+i*.7,i%3?M.robe:M.darkCloth);

  const sea = group('blessed-islands-ocean'), islands = group('blessed-islands-land'), islandBuildings = group('blessed-islands-hero-precinct'), islandPlants = group('blessed-islands-abundance');
  polygon(sea,[[-337,-221],[-303,-233],[-263,-224],[-233,-196],[-233,-130],[-249,-91],[-302,-88],[-338,-124]],-.6,M.sea);
  function island({id:name,x,z,radiusX:rx,radiusZ:rz,top,outline}) {
    counts.islands++;
    const walls=[];
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length],bottom=-2.6;
      walls.push(a[0],top,a[1],b[0],top,b[1],x+(b[0]-x)*.79,bottom,z+(b[1]-z)*.79,a[0],top,a[1],x+(b[0]-x)*.79,bottom,z+(b[1]-z)*.79,x+(a[0]-x)*.79,bottom,z+(a[1]-z)*.79);
    }
    const g=own(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(walls,3));g.computeVertexNormals();
    mesh(islands,g,M.rock).name=name+'-cliffs';
    polygon(islands,outline,top,M.meadow).name=name+'-ground';
    // Sparse strata are actually attached to the island sides.
    for(let i=0;i<8;i++){const a=i*Math.PI/4;rock(islands,M.cut,x+Math.cos(a)*rx*.91,top*.43,z+Math.sin(a)*rz*.91,[2.4,1.7,2.1]);}
    return top;
  }
  ISLAND_LANDFORMS.forEach(island);
  // No bridge connects these three regions: the interrupted water passage is
  // deliberately visible, instead of turning the islands into a palace garden.
  paving(islandBuildings,[[-289,9.3,-136],[-278,9.3,-145],[-274,9.3,-157]],2.2);
  for(let i=0;i<3;i++)box(islandBuildings,16-i*.9,.3,9-i*.7,M.cut,-276,9.35+i*.3,-157);
  for(const x of [-282,-270])column(islandBuildings,x,-155,10.1,9,.54);
  box(islandBuildings,15,.7,4,M.bone,-276,19.45,-156);
  pediment(islandBuildings,16,3.0,4.4,-276,19.9,-156);
  // Low seats and two shallow vessels suggest rest, not a second judgement.
  for(const [x,z,angle] of [[-280,-145,.5],[-272,-145,-.4]])box(islandBuildings,4,.7,1,M.cut,x,9.55,z).rotation.y=angle;
  for(const x of [-284,-270]){cylinder(islandBuildings,.48,.34,M.gold,x,9.5,-150);cylinder(islandBuildings,.28,.72,M.cut,x,9.95,-150);}
  const heroic = moving('island-heroes-in-conversation');
  const heroA=resident(heroic,'Blessed-hero-listening',-279,9.25,-144,1.84,.8,M.ivory);
  const heroB=resident(heroic,'Blessed-hero-speaking',-276,9.25,-145,1.79,-.6,M.robe);
  animations.push(t=>{heroA.head.rotation.y=.1+Math.sin(t*.23)*.1;heroB.arms[0].rotation.z=.32+Math.sin(t*.41)*.13;heroB.head.rotation.x=Math.sin(t*.3)*.04;});
  for(const [i,x,z,y] of [[0,-286,-140,9.25],[1,-288,-142,9.25],[2,-267,-149,9.25],[3,-267,-151,9.25],[4,-292,-153,9.25],[5,-313,-181,6.15],[6,-311,-180,6.15],[7,-257,-191,11.45],[8,-259,-189,11.45]])resident(islandBuildings,'Blessed-island-resident-'+i,x,y,z,1.67+(i%3)*.055,i*.83);
  for(const [x,y,z,h,c] of [[-292,9.2,-152,10,true],[-265,9.2,-160,12,true],[-295,9.2,-137,6,false],[-270,9.2,-135,6.5,false],[-319,6.1,-192,7,false],[-303,6.1,-194,7,false],[-248,11.4,-198,10,true],[-261,11.4,-202,7,false]])tree(islandPlants,x,y,z,h,c);
  // Three quiet grain stands evoke the abundance of Hesiod's island soil;
  // they do not claim to literally show three annual harvests simultaneously.
  for(const [x,z] of [[-315,-185],[-307,-182],[-309,-192]])grainPatch(islandPlants,x,6.16,z,5,6,.55);
  grainPatch(islandPlants,-254,11.46,-193,6,6,.55);
  const islandWind=moving('island-harvest-breeze');islandWind.position.set(-311,6.16,-187);
  grainPatch(islandWind,0,0,0,6,7,.55);batch(islandWind);
  animations.push(t=>{islandWind.rotation.z=Math.sin(t*.53+.5)*.05;islandWind.rotation.x=Math.sin(t*.29)*.017;});
  const seaWind=moving('blessed-island-water-ribbons');
  const ribbons=[];
  for(let i=0;i<16;i++){
    const x=-331+(i%4)*23,z=-218+Math.floor(i/4)*34;
    // Keep water ribbons outside all island silhouettes.
    const onIsland=ISLAND_LANDFORMS.some(({x:cx,z:cz,radiusX:rx,radiusZ:rz})=>((x-cx)/(rx+4))**2+((z-cz)/(rz+4))**2<1);
    if(onIsland)continue;
    const o=box(seaWind,7+i%3*2,.018,.08,M.seaLine,x,-.56,z);o.rotation.y=-.3;ribbons.push({o,x,z,phase:i});
  }
  animations.push(t=>{for(const {o,x,z,phase} of ribbons){o.position.x=x+Math.sin(t*.23+phase)*1.2;o.position.z=z+Math.sin(t*.17+phase)*.55;o.scale.x=7+Math.sin(t*.31+phase)*1.3;}});

  batch(field,-3.2); batch(fieldPatches,-3.1); batch(fieldPaths,-3); batch(precinct); batch(plants);
  batch(sea,-7); batch(islands,-3.5); batch(islandBuildings); batch(islandPlants);
  occluders.push(precinct,plants,islands,islandBuildings,islandPlants);
  const info=(()=>{let triangles=0,staticMeshes=0,movingMeshes=0;root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;});staticRoot.traverse(o=>{if(o.isMesh)staticMeshes++;});for(const g of motionRoots)g.traverse(o=>{if(o.isMesh)movingMeshes++;});return Object.freeze({regions:['elysium','isles-blessed'],triangles,staticMeshes,movingMeshes,movingRoots:motionRoots.length,...counts});})();
  function update(time,_delta=0,moving=true){if(disposed||!moving||!Number.isFinite(time))return;clock=Math.max(0,time);for(const animate of animations)animate(clock);root.updateMatrixWorld(true);}
  function dispose(){if(disposed)return;disposed=true;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());root.removeFromParent();animations.length=0;}
  update(0);
  return {root,staticRoot,motionRoots,occluders,update,getInfo:()=>({...info,disposed}),dispose};
}
