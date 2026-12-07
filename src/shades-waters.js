import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// These three settings are an authored atlas, not one ancient river network.
// Hesiod's silver-columned Styx dwelling and Iris's golden jug, Homer's
// Cocytus, and the unfinished burial/oar memorial have separate source cards.
// Coordinates, scale, architecture and gestures are contemporary staging.
export const SHADES_WATERS_VIEWS = Object.freeze({
  styx: Object.freeze({
    overview: { target: [103, 23, -178], position: [83, 48, -116], bounds: [[82, 3.4, -191], [124, 56, -158]] },
    source: { target: [103, 27, -182], position: [79, 38, -135], bounds: [[87, 3.4, -190], [119, 56, -174]] },
    oath: { target: [107.5, 6.0, -162.5], position: [91, 13, -139], bounds: [[103, 3.4, -166], [111, 9, -159]] },
  }),
  cocytus: Object.freeze({
    overview: { target: [-214, 9, -66], position: [-204, 38, -30], bounds: [[-229, 3.4, -86], [-198, 30, -44]] },
    channel: { target: [-214, 4.6, -65], position: [-214, 10, -38], bounds: [[-221, 3.4, -79], [-204, 15, -48]] },
    echoes: { target: [-208.6, 5.2, -65], position: [-212, 9, -48], bounds: [[-211, 3.4, -72], [-205, 9, -59]] },
  }),
  'unburied-shore': Object.freeze({
    overview: { target: [-204, 3.2, 113], position: [-166, 27, 157], bounds: [[-223, .6, 96], [-190, 14, 137]] },
    memorial: { target: [-211.5, 3.1, 112.6], position: [-193, 11.5, 137], bounds: [[-217, .6, 105], [-205, 8.5, 118]] },
    waiting: { target: [-208.5, 2.2, 126], position: [-188, 10, 145], bounds: [[-217, .6, 120], [-199, 6.5, 134]] },
  }),
});

export function createShadesWaters({ parent, webgl = true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('The waters need a Three.js parent.');
  const root = new THREE.Group(); root.name = 'shades-waters'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name = 'shades-water-landscapes'; root.add(staticRoot);
  const motionRoots = [], occluders = [], updates = [];
  const geometries = new Set(), materials = new Set(), regions = [];
  let disposed = false, elapsed = 0, figureCount = 0;
  const ownGeometry = geometry => { geometries.add(geometry); return geometry; };
  const material = (color, metalness = 0) => {
    const result = webgl
      ? new THREE.MeshStandardMaterial({ color, metalness, roughness: .86, flatShading: true })
      : new THREE.MeshLambertMaterial({ color, flatShading: true });
    materials.add(result); return result;
  };
  const M = {
    basalt: material('#252824'), dark: material('#171d1b'), cut: material('#464b42'),
    stone: material('#74786b'), bone: material('#c9c3ad'), ivory: material('#dfd4bb'),
    silver: material('#b9c6bd', .34), gold: material('#b5985f', .42),
    water: material('#344541', .18), flow: material('#899a91', .1),
    ash: material('#595d52'), cloth: material('#92998c'), skin: material('#c2c5b4'),
    clay: material('#735e46'), red: material('#ef4b32'),
  };
  const G = {
    box: ownGeometry(new THREE.BoxGeometry(1, 1, 1)),
    cylinder: ownGeometry(new THREE.CylinderGeometry(1, 1, 1, 8)),
    robe: ownGeometry(new THREE.CylinderGeometry(.38, .7, 1, 7)),
    cone: ownGeometry(new THREE.ConeGeometry(1, 1, 6)),
    rock: ownGeometry(new THREE.IcosahedronGeometry(1, 0)),
  };
  const mesh = (group, geometry, mat, x = 0, y = 0, z = 0, scale = [1, 1, 1]) => {
    const object = new THREE.Mesh(geometry, mat); object.position.set(x, y, z); object.scale.set(...scale);
    object.castShadow = object.receiveShadow = webgl; group.add(object); return object;
  };
  const box = (p, w, h, d, m, x = 0, y = 0, z = 0) => mesh(p, G.box, m, x, y, z, [w, h, d]);
  const cylinder = (p, r, h, m, x = 0, y = 0, z = 0) => mesh(p, G.cylinder, m, x, y, z, [r, h, r]);
  const rock = (p, m, x, y, z, sx, sy, sz) => mesh(p, G.rock, m, x, y, z, [sx, sy, sz]);
  function beam(p, a, b, width, m, depth = width) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), direction = to.clone().sub(from);
    const object = box(p, width, direction.length(), depth, m);
    object.position.copy(from).add(to).multiplyScalar(.5);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); return object;
  }
  function stage(id, position) {
    const group = new THREE.Group(); group.name = id + '-landscape'; group.position.set(...position); staticRoot.add(group);
    regions.push(id); return group;
  }
  function moving(id, position) {
    const group = new THREE.Group(); group.name = id; group.position.set(...position); root.add(group); motionRoots.push(group); return group;
  }
  // Merging per region/material bounds draw calls while retaining real geometry
  // in SVG. No full buried ground planes are retained below other floor layers.
  function batch(group) {
    group.updateWorldMatrix(true, true);
    const inverse = group.matrixWorld.clone().invert(), buckets = new Map(), originals = [];
    group.traverse(object => {
      if (!object.isMesh) return;
      let geometry = object.geometry.clone();
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
      if (geometry.index) { const flat = geometry.toNonIndexed(); geometry.dispose(); geometry = flat; }
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      if (!geometry.getAttribute('uv')) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 2), 2));
      if (!buckets.has(object.material)) buckets.set(object.material, []);
      buckets.get(object.material).push(geometry); originals.push(object);
    });
    originals.forEach(object => object.removeFromParent());
    for (const [mat, pieces] of buckets) {
      const geometry = mergeGeometries(pieces, false); pieces.forEach(piece => piece.dispose());
      if (geometry) mesh(group, ownGeometry(geometry), mat);
    }
    occluders.push(group);
  }
  function flatRing(p, inner, outer, zScale, mat, x, y, z, segments = 32, radial = 3, start = 0, length = Math.PI*2) {
    const geometry = ownGeometry(new THREE.RingGeometry(inner, outer, segments, radial, start, length)); geometry.rotateX(-Math.PI / 2);
    return mesh(p, geometry, mat, x, y, z, [1, 1, zScale]);
  }
  function paving(p, points, width = 3, mat = M.stone) {
    for (let segment = 0; segment < points.length - 1; segment++) {
      const a = new THREE.Vector3(...points[segment]), b = new THREE.Vector3(...points[segment + 1]);
      const count = Math.ceil(a.distanceTo(b) / 2.1), angle = Math.atan2(b.x - a.x, b.z - a.z);
      for (let i = 0; i < count; i++) {
        const point = a.clone().lerp(b, (i + .5) / count);
        box(p, width, .08, a.distanceTo(b) / count * .88, mat, point.x, point.y, point.z).rotation.y = angle;
      }
    }
  }
  function column(p, x, z, height, radius = .7, base = 0) {
    box(p, radius * 3.1, .45, radius * 3.1, M.cut, x, base + .225, z);
    cylinder(p, radius * 1.3, .35, M.silver, x, base + .62, z);
    const geometry = ownGeometry(new THREE.CylinderGeometry(radius * .86, radius, height - 1.7, 16));
    const points = geometry.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      const a = Math.atan2(points.getZ(i), points.getX(i)), factor = 1 + .045 * Math.cos(a * 8);
      points.setX(i, points.getX(i) * factor); points.setZ(i, points.getZ(i) * factor);
    }
    geometry.computeVertexNormals(); mesh(p, geometry, M.silver, x, base + .8 + (height - 1.7) / 2, z);
    cylinder(p, radius * 1.32, .38, M.silver, x, base + height - .64, z);
    box(p, radius * 3, .48, radius * 3, M.bone, x, base + height - .22, z);
  }
  function pediment(p, width, height, depth, x, y, z, mat = M.cut) {
    const shape = new THREE.Shape(); shape.moveTo(-width / 2, 0); shape.lineTo(width / 2, 0); shape.lineTo(0, height); shape.closePath();
    const geometry = ownGeometry(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })); geometry.translate(0, 0, -depth / 2);
    mesh(p, geometry, mat, x, y, z);
  }
  function jug(p, x, y, z, scale = 1, mat = M.clay) {
    const profile = [[.1, 0], [.27, .08], [.43, .35], [.4, .73], [.2, .93], [.16, 1.2], [.25, 1.3]];
    const geometry = ownGeometry(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r * scale, h * scale)), 8));
    mesh(p, geometry, mat, x, y, z);
    beam(p, [x + .19 * scale, y + 1.12 * scale, z], [x + .62 * scale, y + .85 * scale, z], .085 * scale, mat);
    beam(p, [x + .62 * scale, y + .85 * scale, z], [x + .39 * scale, y + .47 * scale, z], .085 * scale, mat);
  }
  function person(p, name, x, y, z, height = 1.8, robe = M.cloth) {
    figureCount++;
    const actor = new THREE.Group(); actor.name = name; actor.position.set(x, y, z); actor.scale.setScalar(height / 1.8); p.add(actor);
    mesh(actor, G.robe, robe, 0, .62, 0, [.56, 1.24, .48]);
    box(actor, .64, .22, .37, robe, 0, 1.16, 0);
    const head = new THREE.Group(); head.position.set(0, 1.47, 0); actor.add(head);
    rock(head, M.skin, 0, .08, 0, .18, .23, .18); rock(head, robe, 0, .14, -.09, .19, .22, .14);
    box(head, .065, .12, .08, M.skin, 0, .09, .17);
    const arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(side * .31, 1.18, 0); actor.add(arm);
      cylinder(arm, .09, .49, robe, 0, -.21, 0); rock(arm, M.skin, 0, -.49, .015, .10, .11, .09); arms.push(arm);
    }
    return { root: actor, head, left: arms[0], right: arms[1] };
  }
  function stele(p, x, y, z, height, width, mat = M.stone) {
    box(p, width * 1.5, .26, .9, M.cut, x, y + .13, z);
    box(p, width, height, .38, mat, x, y + .26 + height / 2, z);
    pediment(p, width * 1.2, width * .35, .45, x, y + height + .27, z, mat);
    // Blank recessed field and abstract bands, not a fabricated inscription.
    box(p, width * .69, height * .68, .035, M.dark, x, y + height * .55 + .26, z + .208);
    box(p, width * .65, .065, .05, M.bone, x, y + height * .83, z + .23);
  }

  // STYX — the silver columns and cold falling source belong to Hesiod's
  // dwelling. The collecting figure is Iris; this is not Charon's crossing.
  {
    const origin = [103, 3.4, -174], s = stage('styx', origin);
    for (let i = 0; i < 8; i++) {
      const x = -17.5 + i * 5.0, h = 34 + (i * 11 % 23), z = -12.8 - (i % 2) * .75;
      const cliff = rock(s, i % 3 ? M.basalt : M.dark, x, h * .45, z, 4.3, h * .57, 3.0); cliff.rotation.y = i * .22;
      box(s, 2.0, h * .84, 2.8, M.cut, x - .7, h * .42, z + 1.7);
    }
    // The residence is held inside the cliff rather than standing in a plaza.
    box(s, 23, 31, .6, M.dark, 0, 18.4, -10.6);
    for (const x of [-13, 13]) column(s, x, -8.9, 32, .92);
    box(s, 29.0, 1.45, 3.7, M.cut, 0, 32.6, -9.0);
    box(s, 29.6, .36, 4.0, M.silver, 0, 33.5, -9.0);
    pediment(s, 30, 6.2, 3.6, 0, 33.7, -9, M.basalt);
    beam(s, [-15, 33.8, -6.95], [0, 40, -6.95], .28, M.silver);
    beam(s, [0, 40, -6.95], [15, 33.8, -6.95], .28, M.silver);
    // A thin fissure releases a continuous dark ribbon. Small moving streaks
    // travel down this surface, instead of making the whole cliff shimmer.
    box(s, 5.2, 40, .15, M.dark, 0, 22, -8.2);
    for (let i = 0; i < 4; i++) box(s, .7 + (i % 2) * .15, 38 - i * 1.2, .10, M.water, -1.38 + i * .9, 21 - i * .35, -8.01);
    flatRing(s, 0, 11.7, .82, M.water, 0, .12, 1, 40, 4);
    // Open the western rim at the downstream channel instead of damming it.
    for(const [start,length] of [[0,Math.PI-.30],[Math.PI+.30,Math.PI-.30]]){
      flatRing(s,11.7,12.6,.82,M.stone,0,.16,1,40,1,start,length);
      flatRing(s,12.7,15.0,.82,M.cut,0,.11,1,40,1,start,length);
    }
    paving(s, [[9.3, .12, 16], [11.5, .12, 11.2], [13.7, .12, 5.5]], 4.2, M.stone);
    for (let i = 0; i < 7; i++) {
      const a = .12 + i / 6 * Math.PI * .86;
      const x = Math.cos(a) * 14, z = 1 + Math.sin(a) * 11.3;
      box(s, 1.9, .5, 1.9, M.basalt, x, .3, z);
      cylinder(s, .36, 2.8, M.cut, x, 1.9, z);
      cylinder(s, .51, .12, M.silver, x, 3.35, z);
    }
    // A small oath-water basin gives Iris an object and a readable action.
    cylinder(s, .72, .33, M.basalt, 4.1, .25, 11.1);
    cylinder(s, .4, 1.4, M.stone, 4.1, 1.06, 11.1);
    const bowl = ownGeometry(new THREE.CylinderGeometry(1.0, .59, .53, 12, 1, true));
    mesh(s, bowl, M.silver, 4.1, 1.94, 11.1);
    flatRing(s, 0, .87, 1, M.water, 4.1, 2.09, 11.1, 16, 1);
    for (const x of [-17, 17]) rock(s, M.basalt, x, 2.7, -5, 3.0, 4.6, 4.0);
    batch(s);
    const water = moving('styx-descending-water', origin), streaks = [];
    for (let stream = 0; stream < 3; stream++) for (let i = 0; i < 6; i++) {
      const part = box(water, .12 + stream * .025, 1.2 + i % 2, .08, M.flow, -1 + stream, 5 + i * 6.2, -7.90);
      streaks.push({ part, phase: (i / 6 + stream * .11) % 1 });
    }
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const ring = flatRing(water, 1.1, 1.16, .62, M.flow, 0, .145, -5.6, 20, 1); rings.push({ ring, phase: i / 3 });
    }
    const court = moving('styx-oath-witnesses', origin);
    const styx = person(court, 'Styx-at-the-source', -9.8, .18, -6.2, 4.7, M.dark); styx.root.rotation.y = .25;
    styx.left.rotation.x = -.78; styx.left.rotation.z = -.15; styx.right.rotation.x = -.23;
    // Silver edge is kept small: the divine figure still reads as one mantle.
    box(styx.root, .055, 1.13, .035, M.silver, -.1, .67, .36);
    const iris = person(court, 'Iris-bearing-oath-water', 5.0, .18, 12.2, 3.35, M.bone); iris.root.rotation.y = -.3;
    iris.left.rotation.x = -.88; iris.right.rotation.x = -.93;
    const goldenJug = new THREE.Group(); goldenJug.name = 'Iris-golden-jug'; iris.root.add(goldenJug); goldenJug.position.set(-.12, .7, .45); goldenJug.rotation.x = -.12;
    jug(goldenJug, 0, 0, 0, .64, M.gold);
    updates.push(time => {
      streaks.forEach(({ part, phase }) => { part.position.y = 2.7 + 36.5 * (1 - ((time * .095 + phase) % 1)); });
      rings.forEach(({ ring, phase }) => { const p = (time * .19 + phase) % 1; ring.scale.set(.35 + p * 2.9, 1, (.35 + p * 2.9) * .62); ring.visible = p < .88; });
      iris.head.rotation.x = .10 + Math.sin(time * .3) * .08; iris.head.rotation.y = Math.sin(time * .19) * .1;
      iris.left.rotation.x = -.88 + Math.sin(time * .3) * .07; goldenJug.rotation.x = -.12 + Math.sin(time * .3) * .065;
      styx.head.rotation.y = .15 + Math.sin(time * .16) * .12; styx.right.rotation.z = .06 + Math.sin(time * .2) * .045;
    });
  }

  // COCYTUS — a narrow winding channel within tall, echoing banks. The
  // separate location does not assert one universal Homeric/Platonic route.
  {
    const origin = [-214, 3.4, -66], s = stage('cocytus', origin);
    const centerX = t => Math.sin(t * Math.PI * 1.65 - .7) * 2.25;
    function ribbon(inner, outer, mat, y) {
      const vertices = [];
      for (let i = 0; i < 48; i++) {
        const t0 = i / 48, t1 = (i + 1) / 48, z0 = -17 + t0 * 36, z1 = -17 + t1 * 36;
        const a = [centerX(t0) + inner, y, z0], b = [centerX(t0) + outer, y, z0];
        const c = [centerX(t1) + inner, y, z1], d = [centerX(t1) + outer, y, z1];
        vertices.push(...a, ...c, ...b, ...b, ...c, ...d);
      }
      const geometry = ownGeometry(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.computeVertexNormals(); mesh(s, geometry, mat);
    }
    ribbon(-2.1, 2.1, M.water, .13);
    ribbon(-2.75, -2.1, M.stone, .17); ribbon(2.1, 2.75, M.stone, .17);
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
      const z = -17 + i * 5.5, x = side * (10.2 + Math.sin(i * 1.1) * 1.3), h = side < 0 ? 7.5 + i % 3 * 3.4 : 11.5 + ((i + 1) % 4) * 4.0;
      rock(s, i % 3 ? M.basalt : M.cut, x, h * .43, z, 2.6, h * .58, 3.2).rotation.y = side * i * .21;
      if (i % 2 === 0) box(s, .8, h * .6, 1.6, M.stone, x - side * 1.8, h * .3, z + .8);
    }
    // Broken high stone arch frames the narrow northern source, leaving the
    // lower banks open enough for the near views to see water and people.
    for (const x of [-8.0, 8.0]) {
      box(s, 2.6, 18, 3.2, M.cut, x, 9, -17.5);
      box(s, 3.4, .7, 4.0, M.bone, x, 18.3, -17.5);
    }
    beam(s, [-8, 18.8, -17.5], [-2.5, 23.2, -17.5], 2.0, M.cut, 3);
    beam(s, [8, 18.8, -17.5], [2.3, 23.5, -17.5], 2.0, M.cut, 3);
    for (let i = 0; i < 12; i++) {
      const t = i / 11, z = -14 + t * 31, x = centerX((z + 17) / 36) + 4.2;
      box(s, 2.1, .13, 1.45, i % 3 ? M.cut : M.stone, x, .14, z).rotation.y = -.1 + Math.sin(t * Math.PI) * .22;
    }
    // A low dry-stone threshold gives a tangible route along the bank.
    for (let i = 0; i < 3; i++) stele(s, 6.3 + i * .95, .12, -7 + i * 8, 3.5 + i * .8, .75, M.ash);
    for (let i = 0; i < 8; i++) rock(s, M.ash, -4.8 - (i % 2) * 1.3, .42, -13 + i * 4.4, .7, .75, .9);
    batch(s);
    const current = moving('cocytus-water-reflections', origin), ripples = [];
    for (let i = 0; i < 10; i++) {
      const line = box(current, .55 + (i % 3) * .38, .016, .11, M.flow, 0, .16, 0);
      ripples.push({ line, phase: i / 10 });
    }
    const shades = moving('cocytus-contemplative-shades', origin);
    const witnesses = [
      person(shades, 'Cocytus-standing-shade', 5.6, .24, -4.7, 1.9),
      person(shades, 'Cocytus-listening-shade', 5.0, .24, 5.2, 1.75, M.ash),
      person(shades, 'Cocytus-bent-shade', -5.5, .16, 9.7, 1.65),
    ];
    witnesses[0].root.rotation.y = -1.3; witnesses[1].root.rotation.y = -1.1;
    witnesses[2].root.rotation.y = .8; witnesses[2].root.rotation.x = .14;
    witnesses[0].left.rotation.x = -.7; witnesses[1].right.rotation.x = -.8;
    updates.push(time => {
      ripples.forEach(({ line, phase }) => {
        const t = (time * .022 + phase) % 1; line.position.z = -17 + 36 * t; line.position.x = centerX(t) + Math.sin(phase * 11) * .85;
        line.rotation.y = Math.sin(t * Math.PI * 1.65 - .7) * .12;
      });
      witnesses.forEach((actor, i) => {
        actor.head.rotation.y = Math.sin(time * .23 + i * 2) * .14;
        actor.head.rotation.x = .12 + Math.sin(time * .19 + i) * .045;
        actor.left.rotation.z = -.05 + Math.sin(time * .27 + i) * .04;
      });
    });
  }

  // THE UNBURIED SHORE — the oar alludes to the memorial Elpenor requests
  // on Circe's living-world shore (Odyssey 11), not a claimed ancient Hades
  // monument. Unfinished
  // rites are not moral guilt; there are no forced-labour or waiting gates.
  {
    const origin = [-211, .6, 115], s = stage('unburied-shore', origin);
    paving(s, [[-6, .1, 21], [-3, .1, 11], [1, .1, 2], [4, .1, -8], [14, .1, -16]], 3.4, M.ash);
    // A modest burial mound and oar stay outside the large arrival crowd.
    rock(s, M.cut, -2.5, .7, -3.0, 3.2, 1.2, 2.6);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      rock(s, i % 3 ? M.stone : M.ash, -2.5 + Math.cos(a) * 2.0, .65, -3 + Math.sin(a) * 1.65, .73, .65, .79);
    }
    const oar = new THREE.Group(); oar.name = 'Elpenor-memorial-oar'; oar.position.set(-2.5, 1.15, -3); oar.rotation.z = -.09; s.add(oar);
    box(oar, .15, 4.9, .13, M.stone, 0, 2.45, 0);
    box(oar, .65, 1.55, .14, M.bone, 0, 4.8, 0);
    box(oar, .25, .3, .17, M.bone, 0, .13, 0);
    // A dry, open memorial shelter: the river-facing side has no gate.
    for (const x of [-8.5, -2.5]) {
      box(s, 1.5, .3, 1.5, M.cut, x, .15, -15);
      cylinder(s, .42, 7.0, M.stone, x, 3.75, -15);
      box(s, 1.2, .45, 1.4, M.bone, x, 7.42, -15);
    }
    box(s, 8.0, .6, 2.1, M.cut, -5.5, 7.95, -15);
    pediment(s, 8.7, 2.1, 2.0, -5.5, 8.3, -15, M.stone);
    for (const [x, z, h, w] of [[-9, 3, 3.1, 1.1], [-8, 9, 2.4, .9], [-6.5, 14, 2.7, 1.05], [-6, -7, 2.1, .75]]) stele(s, x, .08, z, h, w);
    // Unlit lamps and small oil vessels belong to memory, not a coin economy.
    for (const [x, z] of [[-8.2, 2.1], [-5.6, 13], [-4.5, -8]]) {
      cylinder(s, .42, .13, M.cut, x, .21, z);
      rock(s, M.clay, x, .37, z, .45, .17, .3);
      jug(s, x - .65, .13, z + .2, .35);
    }
    for (let i = 0; i < 10; i++) {
      const x = -10.7 + (i % 2) * 2.2, z = -16 + i * 4.0;
      rock(s, i % 3 ? M.ash : M.cut, x, .36, z, .6 + i % 2 * .4, .5, .7);
    }
    // Low seats frame an open gathering; they never cover the eastern crowd.
    for (const [x, z, a] of [[0, 11, -.12], [6.3, 12.2, .25]]) {
      const seat = box(s, 3.0, .55, 1.1, M.cut, x, .33, z); seat.rotation.y = a;
    }
    batch(s);
    const waiting = moving('unburied-shore-remembered-shades', origin);
    const elpenor = person(waiting, 'Elpenor-by-the-oar', 1.2, .14, -1.6, 2.0, M.bone); elpenor.root.rotation.y = .3;
    elpenor.left.rotation.x = -.8; elpenor.right.rotation.x = -.55;
    const companions = [
      person(waiting, 'Waiting-shade-remembering', 1.1, .14, 8.6, 1.75),
      person(waiting, 'Waiting-shade-watching', 6.3, .14, 9.8, 1.85, M.ash),
      person(waiting, 'Waiting-shade-returning', 3.4, .14, 17.5, 1.72),
    ];
    companions[0].root.rotation.y = 2.7; companions[1].root.rotation.y = 3.4; companions[2].root.rotation.y = Math.PI;
    companions[0].right.rotation.x = -.85;
    updates.push(time => {
      elpenor.head.rotation.y = .2 + Math.sin(time * .22) * .17;
      elpenor.right.rotation.x = -.55 + Math.sin(time * .32) * .13;
      companions.forEach((actor, i) => { actor.head.rotation.y = Math.sin(time * .16 + i * 1.7) * .18; actor.head.rotation.x = .08 + Math.sin(time * .21 + i) * .04; });
      const pace = .5 - .5 * Math.cos(time * .13);
      companions[2].root.position.z = 17.5 - pace * 4.2;
      companions[2].root.rotation.y = Math.sin(time * .13) >= 0 ? Math.PI : 0;
      companions[2].left.rotation.x = Math.sin(time * 1.2) * .12;
    });
  }

  function update(time = 0) {
    if (disposed) return;
    elapsed = Number.isFinite(time) ? Math.max(0, time) : elapsed;
    updates.forEach(fn => fn(elapsed));
    root.updateMatrixWorld(true);
  }
  function getInfo() {
    let meshes = 0, staticMeshes = 0, triangles = 0, staticTriangles = 0;
    root.traverse(object => {
      if (!object.isMesh) return;
      meshes++; const count = (object.geometry.index?.count || object.geometry.getAttribute('position').count) / 3;
      triangles += count;
      for (let ancestor = object.parent; ancestor; ancestor = ancestor.parent) if (ancestor === staticRoot) { staticMeshes++; staticTriangles += count; break; }
    });
    return { regions: [...regions], figures: figureCount, namedFigures: ['Styx', 'Iris', 'Elpenor'], meshes, staticMeshes, motionRoots: motionRoots.length, triangles, staticTriangles, elapsed, disposed };
  }
  function dispose() {
    if (disposed) return;
    disposed = true; root.removeFromParent();
    geometries.forEach(geometry => geometry.dispose()); materials.forEach(mat => mat.dispose());
    geometries.clear(); materials.clear(); updates.length = 0; root.clear();
  }
  update(0);
  return { root, staticRoot, motionRoots, occluders, update, getInfo, dispose };
}
