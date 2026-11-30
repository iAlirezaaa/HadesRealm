import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PHASE_FOUR_REGIONS, ACHEROUSIA_LAKE } from './phase-four-layout.js';
import { MEMORY_VIEWS } from './memory-cameras.js';
export { MEMORY_VIEWS } from './memory-cameras.js';

// Hesiod's cosmic threshold, the Odyssey's three boundary landmarks, Plato's
// dry plain/Ameles and Acherusian lake, and the variant gold-tablet springs are
// staged separately. Architecture, poses, distances and landforms are authored
// interpretations. No horn/ivory gates, invented inscriptions or data erasure.
export function createMemoryEnvironments({ parent, webgl = true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('Memory landscapes need a Three.js parent.');
  const root = new THREE.Group(); root.name = 'memory-and-night-environments'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name = 'memory-environments-static'; root.add(staticRoot);
  const motionRoots = [], occluders = [], animations = [], geometries = new Set(), materials = new Set();
  const counts = { landforms: 0, namedCharacters: 0, authoredResidents: 0, trees: 0, waterOutlets: 0 };
  const anchors = {};
  let disposed = false, clock = 0;
  const own = geometry => { geometries.add(geometry); return geometry; };
  const material = (color, extra = {}) => {
    const options = { color, side: THREE.DoubleSide, ...extra };
    const value = webgl ? new THREE.MeshStandardMaterial({ roughness: .94, flatShading: true, ...options }) : new THREE.MeshLambertMaterial(options);
    materials.add(value); return value;
  };
  const boxMaterials = new Map();
  const boxMaterial = source => {
    if (!boxMaterials.has(source)) {
      // A closed slab's lower triangles must not paint over its upper face in
      // SVG. Keep separate, cached box materials so open walls, rings and veils
      // retain their two-sided surfaces; WebGL keeps its original material side.
      const value = source.clone();
      if (!webgl) value.side = THREE.FrontSide;
      materials.add(value); boxMaterials.set(source, value);
    }
    return boxMaterials.get(source);
  };
  const M = {
    rock: material('#302e2a'), cut: material('#5e594f'), dark: material('#171615'),
    stone: material('#837a68'), bone: material('#d2c5ad'), ivory: material('#e6d9c7'),
    gold: material('#b0945d'), bronze: material('#8b6e47'), red: material('#ef4b32'),
    night: material('#28272d'), sleep: material('#9e9b90'), death: material('#4c4b47'),
    earth: material('#6e6655'), dust: material('#938875'), ash: material('#b9ad95'),
    water: material('#364440'), waterLight: material('#869b8e'), river: material('#9baca2'),
    bark: material('#75766a'), whiteLeaf: material('#c0c6b5'), reed: material('#77765e'),
    robe: material('#b1ad9f'), robeDark: material('#74736c'),
    veil: material('#9aa393', { transparent: true, opacity: .22, depthWrite: false }),
    veilLight: material('#b7b9a9', { transparent: true, opacity: .30, depthWrite: false }),
  };
  const G = {
    box: own(new THREE.BoxGeometry()), cylinder: own(new THREE.CylinderGeometry(1, 1, 1, 8)),
    taper: own(new THREE.CylinderGeometry(.7, 1, 1, 8)),
    robe: own(new THREE.CylinderGeometry(.34, .66, 1, 7)),
    rock: own(new THREE.IcosahedronGeometry(1, 0)), head: own(new THREE.OctahedronGeometry(1, 0)),
    basinWall: own(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true)),
    basinRim: own(new THREE.RingGeometry(4.1, 4.8, 8).rotateX(-Math.PI / 2)),
  };
  const group = (name, container = staticRoot, position = [0, 0, 0]) => {
    const value = new THREE.Group(); value.name = name; value.position.set(...position); container.add(value); return value;
  };
  const region = id => {
    const p = PHASE_FOUR_REGIONS[id];
    const g = group('memory-region-' + id, staticRoot, [p.x, p.y, p.z]); g.userData.regionId = id; return g;
  };
  const moving = (id, name) => {
    const p = PHASE_FOUR_REGIONS[id];
    const g = group(name, root, [p.x, p.y, p.z]); g.userData.dynamic = true; g.userData.regionId = id; motionRoots.push(g); return g;
  };
  const landmark = (p, name, position = [0, 0, 0]) => {
    const value = group(name, p, position);
    anchors[name] = { regionId: p.userData.regionId, kind: 'landmark' }; return value;
  };
  function mesh(p, geometry, mat, x = 0, y = 0, z = 0, scale = [1, 1, 1], order = 0) {
    const object = new THREE.Mesh(geometry, mat); object.position.set(x, y, z); object.scale.set(...scale);
    object.castShadow = object.receiveShadow = webgl; object.renderOrder = order; object.userData.preserveRenderOrder = true; p.add(object); return object;
  }
  const box = (p, w, h, d, mat, x = 0, y = 0, z = 0, order = 0) => mesh(p, G.box, boxMaterial(mat), x, y, z, [w, h, d], order);
  const cylinder = (p, r, h, mat, x = 0, y = 0, z = 0, order = 0) => mesh(p, G.cylinder, mat, x, y, z, [r, h, r], order);
  const rock = (p, mat, x, y, z, size, order = 0) => mesh(p, G.rock, mat, x, y, z, size, order);
  function beam(p, a, b, radius, mat, tapered = false, order = 0) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), delta = to.clone().sub(from);
    const object = mesh(p, tapered ? G.taper : G.cylinder, mat, 0, 0, 0, [radius, delta.length(), radius], order);
    object.position.copy(from).add(to).multiplyScalar(.5); object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return object;
  }
  function polygon(p, points, y, mat, order = -3.3, holes = []) {
    const shape = new THREE.Shape();
    points.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    for (const outline of holes) {
      const hole = new THREE.Path(); outline.forEach(([x, z], i) => i ? hole.lineTo(x, -z) : hole.moveTo(x, -z)); hole.closePath(); shape.holes.push(hole);
    }
    const geometry = own(new THREE.ShapeGeometry(shape)); geometry.rotateX(-Math.PI / 2); return mesh(p, geometry, mat, 0, y, 0, [1, 1, 1], order);
  }
  const ellipse = (rx, rz, n = 32, phase = 0) => Array.from({ length: n }, (_, i) => {
    const angle = i * Math.PI * 2 / n, r = 1 + Math.sin(i * 2.7 + phase) * .035;
    return [Math.cos(angle) * rx * r, Math.sin(angle) * rz * r];
  });
  function support(p, outline, top, bottom, mat = M.earth, holes = []) {
    counts.landforms++; polygon(p, outline, top, mat, -3.4, holes);
    const vertices = [];
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      const A = [a[0], top, a[1]], B = [b[0], top, b[1]], C = [a[0] * .92, bottom, a[1] * .92], D = [b[0] * .92, bottom, b[1] * .92];
      vertices.push(...A, ...B, ...C, ...B, ...D, ...C);
    }
    const geometry = own(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.computeVertexNormals();
    mesh(p, geometry, M.rock, 0, 0, 0, [1, 1, 1], -5.3);
  }
  function paving(p, points, width, mat = M.stone, spacing = 2.4) {
    for (let i = 1; i < points.length; i++) {
      const a = new THREE.Vector3(...points[i - 1]), b = new THREE.Vector3(...points[i]), delta = b.clone().sub(a), n = Math.ceil(delta.length() / spacing);
      for (let j = 0; j < n; j++) { const v = a.clone().lerp(b, (j + .5) / n); box(p, width, .10, delta.length() / n * .90, mat, v.x, v.y, v.z).rotation.y = Math.atan2(delta.x, delta.z); }
    }
  }
  function batch(container, includeOccluder = true) {
    container.updateWorldMatrix(true, true);
    // Preserve semantic bounds before batching removes the individual meshes.
    // The named empty groups still identify their world positions for the host.
    container.traverse(object => {
      if (!anchors[object.name]) return;
      const bounds = new THREE.Box3().setFromObject(object);
      if (!bounds.isEmpty()) anchors[object.name].bounds = [bounds.min.toArray(), bounds.max.toArray()];
    });
    const inverse = container.matrixWorld.clone().invert(), buckets = new Map(), originals = [];
    container.traverse(object => {
      if (!object.isMesh) return;
      let g = object.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
      if (g.index) { const indexed = g; g = indexed.toNonIndexed(); indexed.dispose(); }
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal'].includes(name)) g.deleteAttribute(name);
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      const key = object.material.uuid + '/' + object.renderOrder;
      if (!buckets.has(key)) buckets.set(key, { mat: object.material, order: object.renderOrder, parts: [] });
      buckets.get(key).parts.push(g); originals.push(object);
    });
    originals.forEach(object => object.removeFromParent());
    for (const { mat, order, parts } of buckets.values()) {
      const geometry = mergeGeometries(parts, false); parts.forEach(g => g.dispose());
      if (geometry) mesh(container, own(geometry), mat, 0, 0, 0, [1, 1, 1], order);
    }
    if (includeOccluder) occluders.push(container);
  }
  function person(p, name, [x, y, z], height = 1.7, mat = M.robe, facing = 0, named = false) {
    counts[named ? 'namedCharacters' : 'authoredResidents']++;
    const actor = group(name, p, [x, y, z]); actor.scale.setScalar(height / 1.7); actor.rotation.y = facing;
    const body = group(name + '-body', actor);
    mesh(body, G.robe, mat, 0, .59, 0, [.52, 1.13, .44]);
    box(body, .63, .25, .40, mat, 0, 1.12, 0);
    for (const side of [-1, 1]) box(body, .16, .12, .30, M.rock, side * .14, .06, .08);
    const head = group(name + '-head', actor, [0, 1.46, 0]);
    mesh(head, G.head, M.bone, 0, 0, 0, [.20, .245, .185]);
    box(head, .06, .11, .085, M.bone, 0, -.005, .18);
    const arms = [-1, 1].map(side => {
      const arm = group(name + '-arm-' + side, actor, [side * .3, 1.11, 0]);
      beam(arm, [0, 0, 0], [side * .08, -.46, .05], .075, mat);
      rock(arm, M.bone, side * .08, -.49, .06, [.075, .10, .075]); return arm;
    });
    anchors[name] = { regionId: p.userData.regionId || p.parent?.userData.regionId, kind: named ? 'named-character' : 'resident', height };
    return { actor, body, head, arms };
  }
  function cypress(p, x, y, z, height, white = false) {
    counts.trees++; beam(p, [x, y, z], [x, y + height * .86, z], .3, white ? M.ivory : M.bark, true);
    for (let i = 0; i < 4; i++) rock(p, white ? i % 2 ? M.whiteLeaf : M.ivory : M.reed,
      x, y + height * (.32 + i * .18), z, [height * (.14 - i * .025), height * .28, height * (.12 - i * .022)]);
  }

  // HOUSE OF NIGHT: a cosmic stone threshold, not an extra royal court.
  {
    const id = 'night-house', land = region(id);
    support(land, [[-39,24],[-40,-20],[-24,-33],[13,-35],[36,-21],[40,17],[21,31],[-16,29]], .04, -14.7, M.cut);
    paving(land, [[0,.15,29],[0,.15,17],[0,.15,-7]], 8.0, M.stone);
    for (const side of [-1, 1]) {
      box(land, 14, 43, 14, M.rock, side * 23, 21.6, -15);
      rock(land, M.dark, side * 28, 31, -21, [10,25,13]);
      box(land, 3.8, 39, 8, M.cut, side * 14, 19.6, -8);
      box(land, .38, 37, .5, M.bronze, side * 11.9, 18.7, -3.7);
      box(land, 6, 2.0, 10, M.stone, side * 14, 40.0, -8);
    }
    box(land, 34, 5.4, 11, M.rock, 0, 43.6, -9);
    box(land, 30, .38, 8.8, M.bronze, 0, 40.7, -6.8);
    // Narrow rear faces suggest an unlit interior and leave the open foreground
    // unobstructed for all three distinct character silhouettes.
    for (const side of [-1, 1]) box(land, 8, 34, 2, M.dark, side * 10, 17, -26);
    box(land, 9, .23, 4.6, M.bronze, 0, .19, -3);
    const nyxRoot = moving(id, 'night-Nyx-motion'), nyx = person(nyxRoot, 'Nyx-at-the-bronze-threshold', [0,.16,2], 7.8, M.night, 0, true);
    const mantle = new THREE.Shape(); mantle.moveTo(-.37,1.2); mantle.lineTo(-.91,.1); mantle.lineTo(.91,.1); mantle.lineTo(.37,1.2); mantle.closePath();
    mesh(nyx.body, own(new THREE.ShapeGeometry(mantle)), M.night, 0, 0, -.20);
    rock(nyx.head, M.night, 0,.03,-.06,[.26,.31,.23]);
    box(nyx.head,.20,.17,.035,M.bone,0,-.04,.178);
    for (const [x,y] of [[-.52,.45],[.43,.7],[-.32,.91],[.22,.31]]) rock(nyx.body,M.gold,x,y,-.23,[.025,.025,.025]);
    nyx.arms[0].rotation.z=.28;nyx.arms[1].rotation.z=-.28;
    animations.push(t=>{nyx.head.rotation.y=Math.sin(t*.11)*.055;nyx.arms[0].rotation.z=.28+Math.sin(t*.13)*.025;});
    const hypnosRoot = moving(id, 'night-Hypnos-breath');
    // Reclining, closed-eyed and supported; not another upright copy of Nyx.
    const hypnos = person(hypnosRoot,'Hypnos-at-rest',[-8.2,1.4,11],3.9,M.sleep,.12,true);
    hypnos.actor.rotation.z=-.82;hypnos.actor.rotation.x=.22;
    hypnos.head.rotation.z=.26;hypnos.arms[0].rotation.z=.8;hypnos.arms[1].rotation.x=-.85;
    for(const side of[-1,1])box(hypnos.head,.085,.025,.04,M.rock,side*.085,.01,.183);
    box(land,7.8,.8,3.8,M.cut,-7.2,.48,11.1);box(land,6.4,.28,3.1,M.sleep,-7.2,1.03,11.1);
    animations.push(t=>{hypnos.body.scale.y=1+Math.sin(t*.3)*.012;hypnos.head.rotation.z=.26+Math.sin(t*.18)*.016;});
    const thanatosRoot=moving(id,'night-Thanatos-watch');
    const thanatos=person(thanatosRoot,'Thanatos-keeping-still',[8,.12,10],4.9,M.death,-.18,true);
    rock(thanatos.body,M.death,0,.98,-.1,[.43,.31,.28]);
    thanatos.arms[0].rotation.z=.75;thanatos.arms[1].rotation.z=-.75;
    thanatos.arms.forEach(arm=>arm.rotation.x=-.45);
    animations.push(t=>{thanatos.head.rotation.y=-.06+Math.sin(t*.09)*.06;});
    const crossing=moving(id,'night-and-day-threshold-crossing');
    const light=box(crossing,5.8,.035,8,M.stone,-4,.34,-2,-3.05);
    const shadow=box(crossing,5.8,.04,8,M.night,4,.35,-2,-3.04);
    animations.push(t=>{const shift=Math.sin(t*.1)*4.5;light.position.x=shift;shadow.position.x=-shift;light.scale.x=5.0+Math.cos(t*.1)*.6;shadow.scale.x=5.0-Math.cos(t*.1)*.6;});
    batch(land);
  }

  // ODYSSEY 24: white rock, gates of the sun and land of dreams retain three
  // separate silhouettes. The gate is not Odyssey 19's horn/ivory pair.
  {
    const id='dream-gates',land=region(id);
    support(land,[[-35,21],[-32,-28],[-10,-39],[18,-35],[34,-21],[35,17],[13,29],[-14,28]],.04,-11.5,M.cut);
    paving(land,[[-23,.15,22],[-18,.15,12],[0,.15,8],[0,.15,-27]],5.2,M.bone);
    const monolith=landmark(land,'Homeric-white-rock',[-22,.1,9]);
    rock(monolith,M.ivory,0,9.8,0,[6.3,14,4.8]);rock(monolith,M.bone,2.1,5.6,1,[4,7,4.2]);
    rock(monolith,M.stone,-3,1.2,1.5,[5,2,5]);
    const gates=landmark(land,'Homeric-gates-of-the-sun');
    for(const side of[-1,1]){
      box(gates,4.1,26,7,M.cut,side*9,13.1,-8);
      box(gates,.42,23,.3,M.gold,side*6.7,12.0,-4.35);
      rock(gates,M.stone,side*11,22,-9,[5,8,5]);
    }
    box(gates,23,2.2,6,M.stone,0,27.3,-8);box(gates,13.7,.24,2,M.gold,0,26.0,-5);
    // A broken disk high over the passage is graphic staging, not an inscription.
    const disk=own(new THREE.RingGeometry(3.5,4.1,24,1,0,Math.PI*1.55));
    mesh(gates,disk,M.gold,0,30,-4.6);
    const procession=moving(id,'dream-route-procession');
    const hermes=person(procession,'Hermes-at-the-sun-gates',[0,.15,8],3.15,M.robe,.1,true);
    beam(hermes.actor,[.47,.1,.1],[.47,2.15,.1],.032,M.gold);
    rock(hermes.actor,M.gold,.47,2.16,.1,[.08,.15,.08]);
    hermes.arms[1].rotation.z=-.3;
    const walkers=[[-3.1,12],[-4.9,15],[3.6,14]].map(([x,z],i)=>person(procession,'Dream-route-shade-'+i,[x,.15,z],1.7+i*.04,M.robeDark,.1));
    animations.push(t=>{hermes.arms[0].rotation.x=-.18+Math.sin(t*.24)*.06;hermes.head.rotation.y=Math.sin(t*.17)*.1;walkers.forEach((a,i)=>{a.actor.position.z=12+i*1.35+Math.sin(t*.14+i)*.32;a.head.rotation.y=Math.sin(t*.2+i)*.08;});});
    const dreams=moving(id,'land-of-dreams-veils'),veils=[];
    anchors[dreams.name]={regionId:id,kind:'landmark'};
    for(let i=0;i<4;i++){
      const shape=new THREE.Shape();shape.moveTo(-7,0);shape.lineTo(-9,4);shape.lineTo(-4,7);shape.lineTo(3,6);shape.lineTo(8,2);shape.lineTo(6,0);shape.closePath();
      const veil=mesh(dreams,own(new THREE.ShapeGeometry(shape)),i%2?M.veil:M.veilLight,0,2+i*.8,-19-i*4.4);
      veil.rotation.y=i%2?.12:-.12;veils.push(veil);
    }
    animations.push(t=>veils.forEach((v,i)=>{v.position.x=Math.sin(t*.12+i*.9)*1.6;v.position.y=2+i*.8+Math.sin(t*.15+i)*.3;}));
    batch(land);
  }

  // PLATO'S PLAIN OF LETHE / RIVER AMELES: a dry open plain, with the narrow
  // watercourse identified separately in model names and the regional captions.
  {
    const id='lethe',land=region(id);
    support(land,[[-39,22],[-37,-22],[-17,-33],[22,-30],[39,-16],[38,23],[16,33],[-21,31]],.04,-6.8,M.earth);
    for(const [points,mat]of[
      [[[-33,-22],[-12,-28],[-3,-14],[-13,-3],[-32,-6]],M.dust],
      [[[7,-22],[28,-24],[34,-6],[17,0],[3,-9]],M.ash],
      [[[-27,20],[-7,18],[5,29],[-17,29]],M.dust],
    ])polygon(land,points,.065,mat);
    for(let i=0;i<15;i++){
      const x=-29+i*4.2,z=-17+Math.sin(i*1.3)*7;
      box(land,2.3,.018,.07,M.cut,x,.09,z,-3.2).rotation.y=.4+i*.61;
    }
    const riverPoints=[];
    for(let i=0;i<=32;i++){const x=-34+i*68/32,z=9+Math.sin(x*.09)*2.3;riverPoints.push([x,z-1.45]);}
    for(let i=32;i>=0;i--){const x=-34+i*68/32,z=9+Math.sin(x*.09)*2.3;riverPoints.push([x,z+1.45]);}
    polygon(landmark(land,'Ameles-water-on-the-plain-of-Lethe'),riverPoints,.075,M.river,-3.15);
    paving(land,[[4,.15,-29],[2,.15,-16],[1,.15,-2],[1,.15,5]],3.3,M.stone,4.5);
    for(const [x,z,s]of[[-31,2,1.5],[28,17,1.1],[25,-15,.8],[-24,-19,.7]])rock(land,M.stone,x,.45,z,[s,.8,s*.7]);
    const waiting=moving(id,'Lethe-waiting-not-forgetting-user-data');
    const shade=person(waiting,'Ameles-waiting-shade',[1,.15,15],2.65,M.robe,-.5);
    shade.head.rotation.x=.14;shade.arms[0].rotation.x=-.35;
    const companion=person(waiting,'Ameles-seated-companion',[-4,.15,17],1.72,M.robeDark,.5);companion.actor.scale.y*=.72;
    animations.push(t=>{shade.head.rotation.y=-.1+Math.sin(t*.13)*.1;shade.arms[0].rotation.x=-.35+Math.sin(t*.21)*.04;companion.head.rotation.x=.12+Math.sin(t*.17)*.03;});
    for(const [i,x,z]of[[0,-15,16],[1,-17,18],[2,19,15],[3,22,16],[4,-3,-10],[5,4,-18]])person(land,'Lethe-distant-shade-'+i,[x,.15,z],1.65+i%3*.05,i%2?M.robeDark:M.robe,i*.6);
    const current=moving(id,'Ameles-slow-surface'),ribbons=[];
    for(let i=0;i<12;i++){const x=-30+i*5,z=9+Math.sin(x*.09)*2.3;const line=box(current,1.8,.025,.055,M.waterLight,x,.105,z,-3.05);ribbons.push({line,x,z,phase:i});}
    animations.push(t=>ribbons.forEach(({line,x,z,phase})=>{line.position.x=x+Math.sin(t*.22+phase)*.35;line.position.z=z+Math.sin(t*.13+phase)*.12;}));
    batch(land);
  }

  // VARIANT GOLD TABLETS: two distinguishable outlets are offered for reading
  // their differing accounts. No universal left/right rule or invented writing.
  {
    const id='mnemosyne',land=region(id);
    support(land,[[-28,22],[-28,-19],[-12,-29],[16,-27],[29,-12],[27,22],[7,28],[-16,26]],.04,-10.5,M.cut);
    paving(land,[[0,.15,27],[1,.15,14],[0,.15,3]],4.5,M.bone);
    for(const [side,mat]of[[-1,M.stone],[1,M.bone]]){
      const x=side*9;counts.waterOutlets++;
      const outlet=landmark(land,'Memory-spring-outlet-'+(side<0?'west':'east'),[x,0,0]);
      rock(outlet,M.rock,0,5.8,-12,[6.4,8.3,5.2]);
      box(outlet,2.6,4.3,1.6,mat,0,3.8,-7.7);
      box(outlet,.47,3.2,.10,M.waterLight,0,3.45,-6.8);
      // A real open rim keeps the SVG painter from sorting broad stone-cap
      // triangles over the water. The water sits below this rim in WebGL too.
      for(const radius of[4.8,4.1])mesh(outlet,G.basinWall,M.stone,0,.33,-4,[radius,.5,radius]);
      mesh(outlet,G.basinRim,M.stone,0,.58,-4);
      cylinder(outlet,4.1,.06,M.water,0,.465,-4);
      paving(land,[[0,.16,3],[side*5,.16,1],[side*8,.16,-.1]],2.2,mat);
    }
    cypress(landmark(land,'Mnemosyne-white-cypress',[-18,.1,3]),0,0,0,20,true);
    const guards=moving(id,'memory-spring-guardians');
    const guardA=person(guards,'Memory-spring-guardian-west',[-4.5,.15,3],3.35,M.robe,-.12);
    const guardB=person(guards,'Memory-spring-guardian-east',[4.5,.15,3],3.35,M.robeDark,.12);
    guardA.arms[1].rotation.z=-.45;guardB.arms[0].rotation.z=.45;
    animations.push(t=>{guardA.head.rotation.y=Math.sin(t*.16)*.08;guardB.head.rotation.y=-Math.sin(t*.16)*.08;guardA.arms[1].rotation.x=Math.sin(t*.22)*.04;});
    box(land,2.5,.65,2.2,M.rock,1,.42,13);box(land,2.1,.19,1.9,M.stone,1,.86,13);
    const leaf=landmark(land,'Small-uninscribed-gold-tablet',[1,1.45,13]);
    const tablet=box(leaf,.82,1.17,.07,M.gold);tablet.rotation.x=-.28;
    // A blank folded edge distinguishes the gold leaf without fabricated text.
    box(leaf,.81,.055,.08,M.bronze,0,.565,-.16);
    const water=moving(id,'memory-spring-water'),ripples=[];
    for(const side of[-1,1])for(let i=0;i<3;i++){
      const ring=mesh(water,own(new THREE.RingGeometry(1.0+i*.8,1.035+i*.8,20)),M.waterLight,side*9,.51,-4);ring.rotation.x=-Math.PI/2;ripples.push({ring,phase:i+side});
    }
    animations.push(t=>ripples.forEach(({ring,phase})=>{const scale=1+Math.sin(t*.4+phase)*.07;ring.scale.set(scale,scale,1);}));
    batch(land);
  }

  // PHAEDO'S ACHERUSIAN LAKE: an open water basin and places to pause. Its
  // anonymous residents and shore paths are not a universal moral ranking.
  {
    const id='acherousia',land=region(id),outer=ellipse(47,36,40);
    const origin=PHASE_FOUR_REGIONS[id],lake=ACHEROUSIA_LAKE.outline.map(([x,z])=>[x-origin.x,z-origin.z]);
    support(land,outer,.04,-6.5,M.dust,[lake]);
    polygon(landmark(land,'Acherousian-open-water'),lake,ACHEROUSIA_LAKE.waterY-origin.y,M.water,-3.45);
    const banks=[];
    for(let i=0;i<lake.length;i++){
      const a=lake[i],b=lake[(i+1)%lake.length];banks.push(a[0],.04,a[1],b[0],.04,b[1],a[0]*.99,-.23,a[1]*.99,b[0],.04,b[1],b[0]*.99,-.23,b[1]*.99,a[0]*.99,-.23,a[1]*.99);
    }
    const bankGeometry=own(new THREE.BufferGeometry());bankGeometry.setAttribute('position',new THREE.Float32BufferAttribute(banks,3));bankGeometry.computeVertexNormals();mesh(land,bankGeometry,M.stone,0,0,0,[1,1,1],-3.3);
    paving(land,[[0,.15,-33],[0,.15,-27]],4.5,M.bone);
    paving(land,[[41,.15,10],[39,.15,8],[35,.15,3]],3.8,M.bone);
    paving(land,[[-39,.15,15],[-34,.15,15],[-29,.15,13]],3.3,M.stone);
    for(const [x,z,size]of[[-12,1,3.6],[15,-11,2.9],[4,17,1.7]]){
      rock(land,M.rock,x,1.0,z,[size,2.4,size*.8]);rock(land,M.stone,x+.8,1.5,z+.1,[size*.7,1.9,size*.6]);
    }
    for(let i=0;i<18;i++){
      const angle=i/18*Math.PI*2,x=Math.cos(angle)*39,z=Math.sin(angle)*28;
      for(let j=0;j<3;j++)beam(land,[x+j*.23,.1,z],[x+j*.23+.2,1.3+j*.23,z+.15],.035,M.reed);
    }
    const waiting=moving(id,'acherousia-shore-waiting');
    const watcher=person(waiting,'Acherousia-waiting-shade',[34.5,.15,4],2.9,M.robe,-.65);
    const neighbour=person(waiting,'Acherousia-near-companion',[36.7,.15,8],1.72,M.robeDark,-.4);
    animations.push(t=>{watcher.head.rotation.y=-.1+Math.sin(t*.12)*.08;watcher.arms[0].rotation.x=-.14+Math.sin(t*.18)*.03;neighbour.head.rotation.x=Math.sin(t*.15)*.04;});
    for(const [i,x,z]of[[0,-4,-28],[1,3,-29],[2,7,-29],[3,-35,15],[4,-36,18],[5,18,28],[6,22,27],[7,25,24]])person(land,'Acherousia-shore-resident-'+i,[x,.15,z],1.65+i%3*.04,i%2?M.robeDark:M.robe,i*.63);
    const water=moving(id,'acherousia-slow-water'),ribbons=[];
    for(let i=0;i<16;i++){
      const x=-26+(i%4)*16,z=-17+Math.floor(i/4)*11;
      if(Math.hypot(x/33,z/24)>.91)continue;
      const line=box(water,4+(i%3),.018,.055,M.waterLight,x,-.18,z,-3.1);ribbons.push({line,x,z,phase:i});
    }
    animations.push(t=>ribbons.forEach(({line,x,z,phase})=>{line.position.x=x+Math.sin(t*.12+phase)*.45;line.position.z=z+Math.sin(t*.09+phase)*.16;line.scale.x=4+phase%3+Math.sin(t*.17+phase)*.3;}));
    batch(land);
  }

  // Freeze stable footprint data only after initial poses are applied. No
  // independent clock, renderer, browser listener or instanced-only shortcut.
  function update(time, _delta = 0, motion = true) {
    if (disposed || !motion || !Number.isFinite(time)) return;
    clock = Math.max(0, time); animations.forEach(animate => animate(clock)); root.updateMatrixWorld(true);
  }
  update(0);
  for (const [name, anchor] of Object.entries(anchors)) {
    const actor=root.getObjectByName(name);anchor.position=actor.getWorldPosition(new THREE.Vector3()).toArray();
    if (!anchor.bounds) { const bounds=new THREE.Box3().setFromObject(actor);anchor.bounds=[bounds.min.toArray(),bounds.max.toArray()]; }
  }
  const stats=(()=>{
    let triangles=0,staticTriangles=0,staticMeshes=0,movingMeshes=0;
    root.traverse(object=>{if(object.isMesh)triangles+=(object.geometry.index?.count||object.geometry.getAttribute('position').count)/3;});
    staticRoot.traverse(object=>{if(object.isMesh){staticMeshes++;staticTriangles+=(object.geometry.index?.count||object.geometry.getAttribute('position').count)/3;}});
    motionRoots.forEach(g=>g.traverse(object=>{if(object.isMesh)movingMeshes++;}));
    return Object.freeze({regions:Object.keys(MEMORY_VIEWS),triangles,staticTriangles,movingTriangles:triangles-staticTriangles,staticMeshes,movingMeshes,movingRoots:motionRoots.length,...counts});
  })();
  function dispose(){if(disposed)return;disposed=true;root.removeFromParent();animations.length=0;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
  return {root,staticRoot,motionRoots,occluders,stats,anchors,update,getInfo:()=>({...stats,clock,disposed}),dispose};
}
