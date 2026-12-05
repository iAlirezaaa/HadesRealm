import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Authored landscape, rather than a claim to a single ancient underworld map.
// The open meadow and Hermes' guidance recall Odyssey 24.1–18. The independent
// shore-side grove uses the poplars and willows of Odyssey 10.508–515; it is not
// the separate pomegranate tableau beside the royal palace.
export function createShadesLandscape({ parent, webgl = true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('The shades landscape needs a Three.js parent.');
  const root = new THREE.Group();
  root.name = 'shades-and-persephone-grove';
  parent.add(root);
  const staticRoot = new THREE.Group();
  staticRoot.name = 'shades-landscape-static';
  root.add(staticRoot);
  const motionRoots = [], occluders = [], updates = [];
  const geometries = new Set(), materials = new Set();
  let disposed = false;
  const counts = { flowers: 0, poplars: 0, willows: 0, authoredShades: 0 };
  const own = geometry => { geometries.add(geometry); return geometry; };
  const makeMaterial = (color, extra = {}) => {
    const options = { color, side: THREE.DoubleSide, ...extra };
    const material = webgl
      ? new THREE.MeshStandardMaterial({ roughness: 0.94, flatShading: true, ...options })
      : new THREE.MeshLambertMaterial(options);
    materials.add(material);
    return material;
  };
  const M = {
    soil: makeMaterial('#484b40'), path: makeMaterial('#666859'),
    basalt: makeMaterial('#252a26'), bark: makeMaterial('#535950'),
    silver: makeMaterial('#b4b4a2'), stone: makeMaterial('#878879'),
    leaf: makeMaterial('#626c58'), leafLight: makeMaterial('#8b9177'),
    bone: makeMaterial('#d5cbb6'), shade: makeMaterial('#a6b0a4'),
    cloth: makeMaterial('#41483f'), gold: makeMaterial('#b19458'),
    water: makeMaterial('#293b37'), waterLine: makeMaterial('#7c9082'),
    flower: makeMaterial('#ffffff', { vertexColors: true }),
  };
  const G = {
    box: own(new THREE.BoxGeometry(1, 1, 1)),
    cylinder: own(new THREE.CylinderGeometry(1, 1, 1, 6)),
    taper: own(new THREE.CylinderGeometry(0.37, 1, 1, 6)),
    robe: own(new THREE.CylinderGeometry(0.36, 0.66, 1, 6)),
    ico: own(new THREE.IcosahedronGeometry(1, 0)),
    leaf: own(new THREE.OctahedronGeometry(1, 0)),
  };
  const group = (name, container = staticRoot) => {
    const value = new THREE.Group(); value.name = name; container.add(value); return value;
  };
  const moving = name => {
    const value = group(name, root); value.userData.dynamic = true; motionRoots.push(value); return value;
  };
  const mesh = (container, geometry, material, x = 0, y = 0, z = 0, scale = [1, 1, 1]) => {
    const value = new THREE.Mesh(geometry, material);
    value.position.set(x, y, z); value.scale.set(...scale);
    value.castShadow = webgl; value.receiveShadow = webgl;
    container.add(value); return value;
  };
  const box = (p, w, h, d, m, x = 0, y = 0, z = 0) => mesh(p, G.box, m, x, y, z, [w, h, d]);
  const rock = (p, x, y, z, scale, m = M.basalt) => mesh(p, G.ico, m, x, y, z, scale);
  const cylinder = (p, r, h, m, x = 0, y = 0, z = 0) => mesh(p, G.cylinder, m, x, y, z, [r, h, r]);
  function beam(p, a, b, radius, material, taper = false) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const length = from.distanceTo(to);
    const value = mesh(p, taper ? G.taper : G.cylinder, material, 0, 0, 0, [radius, length, radius]);
    value.position.copy(from).add(to).multiplyScalar(0.5);
    value.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    return value;
  }
  function batch(container, renderOrder = 0) {
    container.updateWorldMatrix(true, true);
    const inverse = container.matrixWorld.clone().invert(), buckets = new Map(), originals = [];
    container.traverse(object => {
      if (!object.isMesh) return;
      let geometry = object.geometry.clone();
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
      if (geometry.index) { const indexed = geometry; geometry = indexed.toNonIndexed(); indexed.dispose(); }
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      const hasColor = !!geometry.getAttribute('color');
      for (const name of Object.keys(geometry.attributes)) {
        if (name !== 'position' && name !== 'normal' && !(hasColor && name === 'color')) geometry.deleteAttribute(name);
      }
      if (!buckets.has(object.material)) buckets.set(object.material, []);
      buckets.get(object.material).push(geometry); originals.push(object);
    });
    for (const object of originals) object.removeFromParent();
    for (const [material, parts] of buckets) {
      const geometry = mergeGeometries(parts, false);
      parts.forEach(part => part.dispose());
      if (geometry) {
        const object = mesh(container, own(geometry), material);
        object.renderOrder = renderOrder;
        object.userData.preserveRenderOrder = true;
      }
    }
  }
  // Bare paths are a single shallow surface. No stacked or buried slabs can
  // alternate in the SVG painter; individual segments are at most four units.
  function path(p, points, width, y = 3.43, material = M.path, ends = {}) {
    const vertices = [];
    // Share one mitered cross-section at each bend instead of leaving
    // triangular gaps and coplanar overlaps between independent strips.
    const normals = points.slice(1).map(([bx, bz], i) => {
      const [ax, az] = points[i], dx = bx - ax, dz = bz - az;
      const length = Math.hypot(dx, dz);
      return [-dz / length, dx / length];
    });
    const offsets = points.map((_, i) => {
      const prev = normals[Math.max(0, i - 1)], next = normals[Math.min(i, normals.length - 1)];
      const dot = prev[0] * next[0] + prev[1] * next[1];
      // Bound extreme miters; all current bends retain full normal width.
      const factor = width / 2 / Math.max(0.5, 1 + dot);
      return [(prev[0] + next[0]) * factor, (prev[1] + next[1]) * factor];
    });
    if (ends.start) offsets[0] = ends.start;
    if (ends.end) offsets[offsets.length - 1] = ends.end;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz), steps = Math.ceil(length / 4);
      const crossSection = t => {
        const x = t === 1 ? bx : ax + dx * t, z = t === 1 ? bz : az + dz * t;
        const nx = t === 1 ? offsets[i][0] : offsets[i - 1][0] + (offsets[i][0] - offsets[i - 1][0]) * t;
        const nz = t === 1 ? offsets[i][1] : offsets[i - 1][1] + (offsets[i][1] - offsets[i - 1][1]) * t;
        return [[x + nx, y, z + nz], [x - nx, y, z - nz]];
      };
      for (let j = 0; j < steps; j++) {
        const [a, b] = crossSection(j / steps), [c, d] = crossSection((j + 1) / steps);
        vertices.push(...a, ...c, ...b, ...b, ...c, ...d);
      }
    }
    const geometry = own(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals(); mesh(p, geometry, material);
  }
  // Shared cross-section for separately batched ribbons of different widths.
  // Solve both signed normal projections to preserve the full widths.
  function ribbonJunction(a, b, c, incomingWidth, outgoingWidth) {
    const normal = (p, q) => {
      const dx = q[0] - p[0], dz = q[1] - p[1], length = Math.hypot(dx, dz);
      return [-dz / length, dx / length];
    };
    const n = normal(a, b), m = normal(b, c);
    const det = n[0] * m[1] - n[1] * m[0];
    if (Math.abs(det) < .000001) throw new Error('Ribbon junction requires a nonparallel authored bend');
    return [(incomingWidth * m[1] - outgoingWidth * n[1]) / (2 * det),
      (n[0] * outgoingWidth - m[0] * incomingWidth) / (2 * det)];
  }
  function distanceToPath(x, z, points) {
    let distance = Infinity;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i];
      const dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      distance = Math.min(distance, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return distance;
  }
  function randomGenerator(seed) {
    let state = seed >>> 0;
    return () => { state = (1664525 * state + 1013904223) >>> 0; return state / 4294967296; };
  }

  // One low stalk, two small six-petalled blooms and two basal leaves. Vertex
  // colours keep stems and flowers in one bounded batch in both render paths.
  function flowerGeometry() {
    const positions = [], colors = [];
    const stem = new THREE.Color('#757c65'), petal = new THREE.Color('#d2c9ad');
    function triangle(a, b, c, color) {
      positions.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
    }
    // The flower anchor stays at 3.48 to preserve the blooms. Extend only
    // the stalk below it: .18 * the minimum scale (.48) spans the .08
    // mainland gap, with a small embedding margin for Float32 coordinates.
    const rootY = -.18;
    triangle([-.018, rootY, 0], [.018, rootY, 0], [.012, .87, 0], stem);
    triangle([-.018, rootY, 0], [.012, .87, 0], [-.012, .87, 0], stem);
    triangle([0, rootY, -.018], [0, .87, .012], [0, rootY, .018], stem);
    triangle([0, rootY, -.018], [0, .87, -.012], [0, .87, .012], stem);
    triangle([0, .05, 0], [-.27, .53, .05], [-.11, .16, .06], stem);
    triangle([0, .02, 0], [.31, .4, -.05], [.12, .08, -.12], stem);
    for (const [cx, cy, cz, radius] of [[0, .88, 0, .17], [.13, .58, .04, .135]]) {
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        const tip = [cx + Math.cos(angle) * radius, cy + .035, cz + Math.sin(angle) * radius];
        const side = [cx + Math.cos(angle + .4) * radius * .39, cy, cz + Math.sin(angle + .4) * radius * .39];
        triangle([cx, cy - .045, cz], tip, side, petal);
      }
    }
    const geometry = own(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals(); return geometry;
  }
  G.flower = flowerGeometry();
  const meadow = group('asphodel-native-meadow'), meadowPaths = group('asphodel-bare-paths');
  const westPath = [[-34, -24], [-58, -38], [-77, -48], [-98, -43], [-121, -34], [-146, -30], [-170, -17], [-187, -10]];
  const northPath = [[-77, -48], [-84, -61], [-84, -76], [-95, -91], [-106, -101]];
  const grovePath = [[-187, -10], [-195, -9], [-201, -5], [-208, 3], [-218, 8]];
  const groveJoin = ribbonJunction(westPath.at(-2), westPath.at(-1), grovePath[1], 3.5, 3.6);
  path(meadowPaths, westPath, 3.5, 3.43, M.path, {end: groveJoin});
  path(meadowPaths, northPath, 2.6, 3.435, M.soil);
  const rnd = randomGenerator(0x41535048);
  const meadowClear = (x, z) => (
    (x > -151 && x < -109 && z > -91 && z < -62) ||
    Math.hypot(x + 77, z + 48) < 5.4 ||
    distanceToPath(x, z, westPath) < 2.5 || distanceToPath(x, z, northPath) < 2
  );
  // Long graphic drifts leave empty channels through the existing soul crowd.
  for (let i = 0; i < 790; i++) {
    const x = -161 + rnd() * 119, z = -101 + rnd() * 92;
    if (meadowClear(x, z)) continue;
    const wave = Math.sin((x + z * .62) * .095);
    if (wave < -.4 && rnd() < .75) continue;
    const scale = .48 + rnd() * .52;
    const bloom = mesh(meadow, G.flower, M.flower, x, 3.48, z, [scale, scale, scale]);
    bloom.rotation.y = rnd() * Math.PI * 2; counts.flowers++;
  }
  // Low boundary outcrops sit outside the populated core. The meadow remains
  // open ground, rather than a boulevard of buildings or columns.
  for (const [x, z, s] of [[-161,-8,1.4],[-146,-9,1],[-58,-8,1.1],[-43,-60,1.3],[-45,-85,1.8],[-112,-107,1.2],[-157,-57,1]]) {
    rock(meadow, x, 3.8, z, [s * 1.7, s * .7, s], M.bark);
    rock(meadow, x + s * 1.9, 3.65, z + .8, [s, s * .35, s * .65], M.basalt);
  }
  // The ancient evidence supplies a guiding figure and wand; the meeting at
  // this particular bend and its restrained palette are project staging.
  // Hermes' sandal soles are at local y=0. Rest them on the west path
  // (3.43); its north spur rises only .005 at the shared junction.
  const guide = moving('asphodel-Hermes-guide'); guide.position.set(-77, 3.43, -48);
  const hermes = group('Hermes-Psychopompos', guide); hermes.rotation.y = -.46;
  mesh(hermes, G.robe, M.cloth, 0, 1.45, 0, [.8, 1.55, .7]);
  box(hermes, 1.02, .29, .6, M.cloth, 0, 2.26, -.03);
  for (const side of [-1, 1]) {
    cylinder(hermes, .14, 1.13, M.bone, side * .26, .58, 0);
    box(hermes, .29, .16, .54, M.bark, side * .26, .08, .15);
    // Small winged sandal silhouettes, grounded in the met-charon object.
    mesh(hermes, G.leaf, M.gold, side * .43, .31, -.05, [.12, .29, .065]).rotation.z = -side * .7;
  }
  const guideHead = group('Hermes-head', hermes); guideHead.position.set(0, 2.76, 0);
  rock(guideHead, 0, 0, 0, [.3, .38, .29], M.bone);
  // Bridge the shoulder and head volumes without moving the head pivot.
  cylinder(hermes, .13, .26, M.bone, 0, 2.48, 0).name = 'Hermes-neck';
  cylinder(guideHead, .54, .08, M.bark, 0, .31, 0);
  rock(guideHead, 0, .37, -.02, [.32, .15, .29], M.cloth);
  const guideArm = group('Hermes-guiding-arm', hermes); guideArm.position.set(-.53, 2.2, 0);
  beam(guideArm, [0, 0, 0], [-.56, -.14, .19], .12, M.bone);
  beam(guideArm, [-.56, -.14, .19], [-.93, .1, .3], .105, M.bone);
  rock(guideArm, -.98, .1, .31, [.14, .11, .12], M.bone);
  beam(hermes, [.49, 2.15, 0], [.68, 1.31, .22], .12, M.bone);
  cylinder(hermes, .045, 3.1, M.gold, .72, 1.65, .26);
  const wandGeometry = own(new THREE.TorusGeometry(.22, .032, 3, 10));
  mesh(hermes, wandGeometry, M.gold, .72, 3.24, .26, [1, .84, 1]);
  cylinder(hermes, .045, .44, M.gold, .72, 3.34, .26);
  updates.push(time => {
    guideHead.rotation.y = -.18 + Math.sin(time * .31) * .16;
    guideArm.rotation.z = -.12 + Math.sin(time * .42) * .09;
    hermes.rotation.y = -.46 + Math.sin(time * .19) * .04;
  });
  // Keep the upper robe and listening gesture unchanged, but anchor the
  // hem to the mainland reference floor (3.4). The tiny embedding margin
  // avoids a visible gap after Float32 batching.
  function groundShadeRobe(person, robe) {
    const bottom = (3.395 - person.position.y) / person.scale.y;
    const top = 1.27;
    robe.position.y = (top + bottom) / 2;
    robe.scale.y = top - bottom;
  }
  function shade(container, name, x, z, facing = 0, height = 1.7) {
    const person = group(name, container); person.position.set(x, 3.55, z); person.rotation.y = facing;
    person.scale.setScalar(height / 1.7);
    const robe = mesh(person, G.robe, M.shade, 0, .66, 0, [.45, 1.22, .39]);
    groundShadeRobe(person, robe);
    rock(person, 0, 1.47, 0, [.18, .24, .18], M.bone);
    for (const side of [-1, 1]) beam(person, [side * .21, 1.12, 0], [side * .31, .53, .13], .065, M.shade);
    counts.authoredShades++; return {person, robe};
  }
  for (const [i, x, z, facing] of [[0,-80,-44,.75],[1,-83,-42,1.1],[2,-85,-46,.6]]) {
    const walker = moving('asphodel-near-shade-' + i);
    const {person, robe} = shade(walker, 'Shade-listening-' + i, x, z, facing, 1.65 + i * .06);
    updates.push(time => {
      person.position.y = 3.55 + Math.sin(time * .51 + i * 2) * .055;
      person.rotation.y = facing + Math.sin(time * .28 + i) * .08;
      groundShadeRobe(person, robe);
    });
  }
  for (const [x, z] of [[-71,-53],[-69,-56],[-89,-51]]) shade(meadow, 'Meadow-silent-shade', x, z, -.5);

  const grove = group('persephone-grove-native-trees'), grovePaths = group('persephone-grove-shore');
  const poplarAisle = [[-201, -5], [-202, -16], [-199, -28], [-201, -37]];
  path(grovePaths, grovePath, 3.6, 3.43, M.path, {start: groveJoin});
  path(grovePaths, poplarAisle, 2.7, 3.435, M.soil);
  // A quiet inlet beside the grove. It is an authored edge of water, not a
  // claim that this patch is the full cosmic Oceanus or the Charon crossing.
  const shore = [[-227,-21],[-220,-17],[-218,-9],[-220,-1],[-217,7],[-221,16],[-229,18]];
  path(grovePaths, shore, 7, 3.455, M.water);
  for (let i = 0; i < shore.length - 1; i++) {
    const [x, z] = shore[i]; rock(grove, x + 4, 3.8, z, [1.2, .45, 1.7], M.bark);
  }
  function poplar(x, z, height, lean = 0) {
    counts.poplars++;
    const tree = group('Grove-poplar-' + counts.poplars, grove); tree.position.set(x, 3.4, z);
    const topX = lean * height;
    const trunk = beam(tree, [0, 0, 0], [topX, height * .76, .35], .63, M.silver, true);
    for (const side of [-1,1]) {
      beam(tree, [0, height * .34, .06], [topX + side * 2.05, height * .68, -.2], .24, M.bark, true);
      beam(tree, [0, .35, 0], [side * 2.15, .05, side * .8], .25, M.bark, true);
    }
    // Silver bark scars are grouped into a few broad patches, not surface noise.
    // Attach each scar to the actual tapered hexagonal trunk, not a fixed
    // tree-space Z plane. Its centre straddles the front-left face.
    const face = -Math.PI / 6;
    for (let i = 0; i < 3; i++) {
      const t = (3.5 + i * 3.1) / trunk.scale.y;
      const apothem = (1 - .63 * t) * Math.cos(Math.PI / 6);
      const scar = box(trunk, .24 / trunk.scale.x, .12 / trunk.scale.y, .075 / trunk.scale.z,
        M.bark, Math.sin(face) * apothem, t - .5, Math.cos(face) * apothem);
      scar.rotation.y = face;
    }
    for (let layer = 0; layer < 4; layer++) {
      const y = height * (.47 + layer * .135), r = layer === 3 ? 1.55 : 2.5 - layer * .17;
      rock(tree, topX * y / height + Math.sin(layer + x) * .4, y, Math.cos(layer + z) * .3, [r, height * .17, r * .74], layer % 3 ? M.leaf : M.leafLight);
    }
  }
  const poplarLocations = [
    // The northern opening keeps the Cocytus approach and its camera clear.
    [-221,-34,30,-.035],[-193,-35,34,.025],
    [-184,-31,27,.035],[-176,-25,26,-.02],[-173,-17,31,-.025],[-177,-1,28,.025],
    [-183,9,32,.02],[-195,15,30,-.025],[-207,15,27,-.03],[-222,14,29,.025],
    [-226,-9,33,.02],[-219,-24,24,-.03],[-209,-25,31,.02],[-191,-24,29,-.02],
    [-186,-15,25,.03],[-213,5,28,-.025],
  ];
  poplarLocations.forEach(location => poplar(...location));
  function hangingFrond(container, from, length, drift, material) {
    const vertices = [], sections = 6;
    for (let i = 0; i < sections; i++) {
      const t = i / sections, u = (i + 1) / sections;
      const at = value => [from[0] + Math.sin(value * Math.PI * .7) * drift, from[1] - length * value, from[2] + Math.sin(value * 2.8) * .45];
      const a = at(t), b = at(u), width = .38 * (1 - t * .75);
      vertices.push(a[0] - width,a[1],a[2],a[0] + width,a[1],a[2],b[0],b[1],b[2]);
      if (i % 2 === 0) {
        const leaf = mesh(container, G.leaf, material, a[0], a[1] - .3, a[2], [.35, 1.0, .13]); leaf.rotation.z = -.2;
      }
    }
    const geometry = own(new THREE.BufferGeometry()); geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3)); geometry.computeVertexNormals();
    mesh(container, geometry, material);
  }
  function willow(x, z, height, phase, animated) {
    counts.willows++;
    const tree = group('Grove-willow-' + counts.willows, grove); tree.position.set(x, 3.4, z);
    beam(tree, [0,0,0], [.8,height*.63,-.3], .85, M.bark, true);
    for (const side of [-1,1]) {
      beam(tree,[.55,height*.34,0],[side*4.4,height*.72,side*.6],.34,M.bark,true);
      beam(tree,[0,.8,0],[side*2.8,.08,side*1.1],.32,M.bark,true);
    }
    for (let i = 0; i < 5; i++) {
      const angle = i / 5 * Math.PI * 2;
      rock(tree, Math.cos(angle)*3.3,height*.72+Math.sin(i)*.4,Math.sin(angle)*2.7,[3.7,2.5,3],i%3?M.leaf:M.leafLight);
    }
    const veil = animated ? moving('grove-willow-bough-' + counts.willows) : group('Grove-willow-still-fronds', grove);
    veil.position.set(x,3.4+height*.73,z);
    for (let i = 0; i < 7; i++) {
      const angle = i / 7 * Math.PI * 2 + .2;
      const length = height * (.33 + (i % 3) * .07);
      hangingFrond(veil,[Math.cos(angle)*4.1,0,Math.sin(angle)*3.7],length,Math.cos(angle)*.7,i%3?M.leaf:M.leafLight);
    }
    if (animated) {
      batch(veil);
      updates.push(time => { veil.rotation.z = Math.sin(time*.38+phase)*.018; veil.rotation.x = Math.sin(time*.29+phase)*.013; });
    }
  }
  willow(-213,-13,17,.7,true);
  willow(-218,1,16,2.4,true);
  willow(-190,3,18,3.7,true);
  willow(-187,-37,15,1.5,false);
  willow(-178,-36,16,4.7,false);
  // A fragmentary threshold marks the designed approach. It does not turn
  // the Homeric grove into a palace courtyard or an archaeological replica.
  for (const [x, z] of [[-181,-15],[-181,-6]]) {
    box(grove,2.3,.4,2.3,M.basalt,x,3.6,z);
    cylinder(grove,.61,7.2,M.stone,x,7.4,z);
    box(grove,1.8,.45,1.8,M.bone,x,11.2,z);
  }
  // Extend the lintel underside to both capital tops; retain its upper face.
  box(grove,1.5,.635,10.7,M.stone,-181,11.7425,-10.5);
  box(grove,1.65,.17,10.95,M.bone,-181,12.14,-10.5);
  // Low stele and offerings at the edge of the opening; no invented lettering.
  // Extend only the two offering supports down to mainland level (3.4).
  box(grove,2.1,.45,1.7,M.basalt,-194,3.625,-18);
  box(grove,1.35,3.1,.65,M.stone,-194,5.35,-18);
  rock(grove,-194,7.02,-18,[.8,.54,.41],M.bone);
  cylinder(grove,.42,.5,M.gold,-192.5,3.65,-17.9);
  cylinder(grove,.21,.6,M.bark,-192.5,4.18,-17.9);
  const groveRandom = randomGenerator(0x47524f56);
  for (let i = 0; i < 96; i++) {
    const x = -223 + groveRandom()*47, z = -37 + groveRandom()*53;
    if (distanceToPath(x,z,grovePath)<2.5 || distanceToPath(x,z,poplarAisle)<2 || (x>-208&&x<-191&&z>-15&&z<5)) continue;
    const scale = .5 + groveRandom()*.36;
    // Keep the existing random stream for all dry-land flowers. The inlet
    // has 7-unit width and mitered corners (up to 3.895 from its centreline);
    // a 4.5-unit buffer also covers the largest flower's horizontal footprint.
    const rotation = groveRandom()*Math.PI*2;
    if (distanceToPath(x,z,shore) < 4.5) continue;
    mesh(grove,G.flower,M.flower,x,3.48,z,[scale,scale,scale]).rotation.y=rotation;
    counts.flowers++;
  }
  for (const [x,z,rotation] of [[-197,-5,.7],[-200,-3,-.3],[-205,1,.5],[-190,-11,-.5]]) shade(grove,'Grove-silent-shade',x,z,rotation);
  const waterMotion = moving('grove-water-and-reeds');
  // Keep the entire horizontal ripple sweep inside the mitered inlet.
  waterMotion.position.set(-218,3.49,8);
  for (let i = 0; i < 5; i++) {
    const ripple = box(waterMotion, 1.3 + i*.35, .015, .045, M.waterLine, -.8 + i*.11, .02, -1.8 + i*.8);
    updates.push(time=>{ripple.position.x=-.8+i*.11+Math.sin(time*.46+i)*.3;});
  }
  for (let i = 0; i < 6; i++) {
    const stalk = mesh(grove,G.leaf,M.leafLight,-216.3+i*.27,4.17,9+(i%3)*.3,[.1,.8,.085]); stalk.rotation.z=(i%2?1:-1)*.18;
  }
  batch(meadow); batch(meadowPaths, -3);
  batch(grove); batch(grovePaths, -3);
  occluders.push(meadow, grove);
  const statistics = (() => {
    let triangles = 0, staticMeshes = 0, movingMeshes = 0;
    root.traverse(object => {
      if (!object.isMesh) return;
      triangles += (object.geometry.index?.count || object.geometry.getAttribute('position').count) / 3;
    });
    staticRoot.traverse(object => { if (object.isMesh) staticMeshes++; });
    motionRoots.forEach(part => part.traverse(object=>{if(object.isMesh)movingMeshes++;}));
    return Object.freeze({ regions:2, triangles, staticMeshes, movingMeshes, movingRoots:motionRoots.length, ...counts });
  })();
  function update(elapsed) {
    if (disposed) return;
    const time = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
    for (const animate of updates) animate(time);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    root.removeFromParent();
    updates.length = 0;
  }
  update(0);
  return { root, staticRoot, motionRoots, occluders, update, getInfo:()=>({...statistics}), dispose };
}
