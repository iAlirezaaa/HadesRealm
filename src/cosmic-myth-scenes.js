import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COSMIC_MYTH_LAYOUTS } from './cosmic-myth-episodes.js';

// No timers or browser state: pausing the caller clock pauses every figure,
// prop and transition. The static batches remain separate for SVG occlusion.
export function createCosmicMythScenes({ parent, webgl = true } = {}) {
  if (!parent?.isObject3D) throw new TypeError('Cosmic myth scenes need a Three.js parent.');
  const root = new THREE.Group(); root.name = 'cosmic-myth-tableaux'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name = 'cosmic-myth-stages'; root.add(staticRoot);
  const motionRoots = [], occluders = [], geometries = new Set(), materials = new Set(), updates = new Map();
  const offsets = new Map(), batches = [], records = {};
  const cues = { 'alcestis-return': [3, 12, 24], 'psyche-descent': [3, 15, 26], 'titan-war': [3, 15, 25], 'plato-judgment': [3, 10, 18] };
  let elapsed = 0, disposed = false;
  const own = g => { geometries.add(g); return g; };
  const mat = (color, extra = {}) => {
    const opts = { color, side: THREE.FrontSide, ...extra };
    const m = webgl ? new THREE.MeshStandardMaterial({ roughness: .88, flatShading: true, ...opts }) : new THREE.MeshLambertMaterial(opts);
    materials.add(m); return m;
  };
  const M = { dark: mat('#20221f'), basalt: mat('#343630'), stone: mat('#79786a'), bone: mat('#d5cab3'), face: mat('#c4b69e'), gold: mat('#aa915a'), bronze: mat('#81724e'), robe: mat('#686b5c'), pale: mat('#aaa998'), red: mat('#984c39'), wing: mat('#c6c1ad') };
  const G = { box: own(new THREE.BoxGeometry()), cyl: own(new THREE.CylinderGeometry(1, 1, 1, 6)), robe: own(new THREE.CylinderGeometry(.38, .68, 1, 6)), head: own(new THREE.OctahedronGeometry()), rock: own(new THREE.IcosahedronGeometry()) };
  const smooth = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  const part = (t, a, b) => smooth((t - a) / (b - a));
  const group = (p, name, at = [0, 0, 0]) => { const g = new THREE.Group(); g.name = name; g.position.set(...at); p.add(g); return g; };
  const layer = p => { for (let n = p; n; n = n.parent) if (Number.isFinite(n.userData.mythOrder)) return n.userData.mythOrder; return 0; };
  function mesh(p, geo, material, at = [0, 0, 0], scale = [1, 1, 1], order = layer(p)) {
    const m = new THREE.Mesh(geo, material); m.position.set(...at); m.scale.set(...scale);
    m.castShadow = m.receiveShadow = webgl; m.renderOrder = webgl ? 0 : order; m.userData.preserveRenderOrder = true; p.add(m); return m;
  }
  const box = (p, w, h, d, m, x = 0, y = 0, z = 0, order = layer(p)) => mesh(p, G.box, m, [x, y, z], [w, h, d], order);
  const orb = (p, m, x, y, z, sx, sy = sx, sz = sx) => mesh(p, G.head, m, [x, y, z], [sx, sy, sz]);
  function beam(p, a, b, width, material) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), delta = B.clone().sub(A);
    const m = mesh(p, G.box, material, [0, 0, 0], [width, delta.length(), width]);
    m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return m;
  }
  function stage(id) {
    const layout = COSMIC_MYTH_LAYOUTS[id], order = id === 'titan-war' ? -8.1 : -.15;
    const s = group(staticRoot, 'stage-' + id, layout.position); s.userData.mythOrder = order; batches.push(s);
    const a = group(root, 'myth-' + id + '-narrative', layout.position); a.userData.dynamic = true; a.userData.mythOrder = id === 'titan-war' ? -8.01 : .2; a.userData.storyId = id; motionRoots.push(a);
    const [w, d] = layout.footprint;
    // The Tartarus terrace reaches the existing pit bed; every other pad rests
    // on its host surface. There are no unsupported floating stage slabs.
    const foundation = id === 'titan-war' ? 6 : .1;
    box(s, w, foundation, d, M.basalt, 0, -foundation / 2, 0, order - .04);
    const deck = box(s, w, .16, d, M.stone, 0, .08, 0, order); deck.name = id + '-support';
    s.userData.surfaceY = layout.position[1] + .16;
    for (const side of [-1, 1]) box(s, w, .06, .20, M.bone, 0, .19, side * (d / 2 - .2), order + .01);
    records[id] = { stage: s, motion: a, floorY: .16, foundationBottom: layout.position[1] - foundation };
    return [s, a];
  }
  function namedStatic(id, name, at = [0, 0, 0]) {
    const origin = COSMIC_MYTH_LAYOUTS[id].position;
    const s = group(staticRoot, name, at.map((v, i) => v + origin[i]));
    s.userData.mythOrder = id === 'titan-war' ? -8.04 : .1; batches.push(s); return s;
  }
  function person(p, name, { height = 2.6, robe = M.robe, seated = false, crown = false, beard = false } = {}) {
    const g = group(p, name); g.scale.setScalar(height / 1.7);
    const clothing = robe.clone(), skin = M.face.clone(); clothing.transparent = skin.transparent = true; materials.add(clothing); materials.add(skin);
    const body = group(g, name + '-body', [0, seated ? .72 : .75, 0]);
    mesh(body, G.robe, clothing, [0, -.18, 0], [.55, seated ? .62 : 1.0, .46]);
    box(body, .63, .23, .42, clothing, 0, .33, 0);
    box(body, .51, .06, .43, M.gold, 0, -.08, 0);
    const head = group(body, name + '-head', [0, .71, 0]);
    orb(head, skin, 0, 0, 0, .21, .245, .20); orb(head, M.dark, 0, .09, -.055, .22, .19, .18);
    box(head, .06, .11, .1, skin, 0, -.025, .19);
    if (beard) orb(head, M.bone, 0, -.18, .10, .17, .23, .13);
    if (crown) { box(head, .44, .08, .36, M.gold, 0, .22, 0); for (let i = -1; i <= 1; i++) box(head, .06, .20, .06, M.gold, i * .16, .32, .12); }
    const arms = [-1, 1].map(side => {
      const a = group(body, name + '-arm-' + side, [side * .32, .32, 0]);
      beam(a, [0, 0, 0], [side * .04, -.40, .035], .13, clothing); orb(a, skin, side * .04, -.45, .035, .08, .10, .08); return a;
    });
    for (const side of [-1, 1]) {
      if (seated) {
        beam(g, [side * .15, .66, 0], [side * .15, .66, .63], .17, clothing);
        beam(g, [side * .15, .66, .63], [side * .15, .08, .63], .14, clothing);
      }
      box(g, .18, .12, .30, M.dark, side * .15, .06, seated ? .70 : .08);
    }
    // Opacity belongs to this actor alone; one fading return cannot alter any
    // other story or the shared palette materials.
    const fades = new Set(); g.traverse(o => { if (!o.isMesh) return; if (![clothing, skin].includes(o.material)) { const m = o.material.clone(); m.transparent = true; materials.add(m); o.material = m; } fades.add(o.material); });
    return { root: g, body, head, arms, fade(value) { const opacity = Math.min(1, Math.max(0, value)); g.visible = opacity > .005; fades.forEach(m => { m.opacity = opacity; }); } };
  }

  // EURIPIDES: the struggle is at the tomb in the living world. Thanatos is
  // not substituted with Hades, and the returning Alcestis remains silent.
  {
    const id = 'alcestis-return', [s, a] = stage(id);
    const tomb = namedStatic(id, 'Alcestis-tomb', [-4.2, .16, -1.5]);
    box(tomb, 4.7, .35, 3.3, M.basalt, 0, .175); box(tomb, 3.9, 1.35, 2.6, M.bone, 0, 1.025); box(tomb, 4.4, .27, 3.0, M.stone, 0, 1.835);
    box(tomb, 1.2, 2.25, .50, M.basalt, 0, 2.0, -1.12); box(tomb, 1.5, .22, .7, M.bone, 0, 3.24, -1.12);
    // These raised surfaces sit above the deck. SVG needs the same ordering:
    // mean face depth can otherwise paint the broad deck over half a slab.
    for (let i = 0; i < 6; i++) box(s, 2.3, .07, 1.6, i % 2 ? M.bone : M.pale, -1 + i * 1.65, .20, 3.8, -.13);
    const hero = person(a, 'Alcestis-Heracles', { height: 3.2, robe: M.robe });
    orb(hero.body, M.gold, 0, .35, -.05, .40, .28, .29);
    const death = person(a, 'Alcestis-Thanatos', { height: 3.0, robe: M.dark });
    const woman = person(a, 'Alcestis-returning', { height: 2.65, robe: M.bone });
    // A modest veil, attached to the head, makes the silent return legible.
    box(woman.head, .44, .45, .10, M.pale, 0, -.015, .20);
    updates.set(id, time => {
      const t = time % 32, approach = part(t, 0, 8), release = part(t, 17, 22), leave = part(t, 22, 29), hold = part(t, 8, 10) * (1 - part(t, 17, 21));
      const end = 1 - part(t, 29, 32);
      hero.root.position.set(-7 + approach * 5 + release * 3 + leave * 5.8, .16, 1.7 + leave * 1.5); hero.root.rotation.y = Math.PI / 2;
      hero.body.rotation.z = -.18 * hold; hero.arms[0].rotation.x = -1.25 * hold; hero.arms[1].rotation.x = -.85 * hold - .45 * release;
      // Retreat along the open foreground, never through the solid tomb.
      death.root.position.set(-.7 - release * 5.7, .16, .7 + release * 3.0); death.root.rotation.y = -Math.PI / 2; death.body.rotation.z = .23 * hold;
      death.arms[0].rotation.x = death.arms[1].rotation.x = -1.05 * hold;
      // Separate parallel walking lanes keep the returning figures distinct
      // throughout the departure, including where their former tracks crossed.
      woman.root.position.set(-.8 + leave * 5.8, .16, 3.4); woman.root.rotation.y = Math.PI / 2; woman.arms[0].rotation.x = -.3 * leave;
      // Entry and replay are held at time zero when paused; Heracles must be
      // fully present there. The existing end-of-cycle transition is retained.
      hero.fade(end); death.fade(end * (1 - .72 * release)); woman.fade(release * end);
    });
  }

  // APULEIUS: the box opens on the return. Cupid wipes the sleep back inside,
  // closes it and wakes Psyche with a light touch of the arrow's tip.
  {
    const id = 'psyche-descent', [s, a] = stage(id);
    const provisions = namedStatic(id, 'Psyche-narrative-provisions', [-6, .16, -2]);
    box(provisions, 2.4, .9, 1.8, M.basalt, 0, .45);
    for (const side of [-1, 1]) { mesh(provisions, G.cyl, M.gold, [side * .55, 1.0, -.25], [.28, .12, .28]); mesh(provisions, G.cyl, M.bronze, [side * .35, .95, .48], [.11, .035, .11]); }
    // As at Alcestis's tomb, the broad deck and the raised paving must not
    // share a painter layer: SVG centroid sorting can cover the stone tops.
    // Keep this layer below the .1 props and .2 actors; WebGL still uses depth.
    for (let i = 0; i < 5; i++) box(s, 1.8, .07, 1.6, M.pale, -5.2 + i * 2.0, .2, 2.4, -.13);
    box(s, 1.65, .9, 1.8, M.basalt, -.15, .61, 0);
    const boxRoot = group(a, 'Psyche-narrative-coffer', [-.15, 1.06, 0]);
    box(boxRoot, 1.25, .65, .85, M.bronze, 0, .325); for (const side of [-1, 1]) box(boxRoot, .09, .66, .87, M.gold, side * .43, .33);
    const lid = group(boxRoot, 'Psyche-narrative-opening-lid', [0, .65, -.425]);
    box(lid, 1.32, .12, .94, M.gold, 0, .06, .425);
    const traveller = person(a, 'Psyche-narrative-traveller', { height: 2.6, robe: M.bone });
    const cupid = person(a, 'Psyche-Cupid-rescuer', { height: 2.35, robe: M.pale });
    const wings = group(cupid.body, 'Psyche-Cupid-wings', [0, .22, -.16]);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const feather = orb(wings, M.wing, side * (.42 + i * .18), .15 + i * .15, -.06, .16, .5 - i * .06, .06); feather.rotation.z = side * (-.65 - i * .15);
    }
    const arrow = group(cupid.arms[1], 'Psyche-Cupid-awakening-arrow', [0, -.45, .04]);
    beam(arrow, [0, -.04, 0], [0, -.04, .72], .025, M.gold); orb(arrow, M.bone, 0, -.04, .76, .045, .045, .09);
    updates.set(id, time => {
      const t = time % 34, approach = part(t, 0, 7), placed = part(t, 7, 9), opening = part(t, 9, 12), sleep = part(t, 12, 16), rescue = part(t, 19, 25), wake = part(t, 25, 29), end = 1 - part(t, 31, 34);
      const resting = sleep * (1 - wake);
      // The approach ends beside the plinth, with clear standing room for the
      // entire robe; the coffer is then placed on the supported top surface.
      traveller.root.position.set(-5.4 + approach * 3.75 - resting * 1.3 + wake * 1.4, .16 + resting * .67, resting * 2.3 + wake * 1.8);
      traveller.root.rotation.set(0, (1 - resting) * Math.PI / 2, -Math.PI / 2 * resting);
      traveller.arms[0].rotation.x = -1.3 * (1 - placed) - .85 * opening * (1 - sleep); traveller.arms[1].rotation.x = -1.3 * (1 - placed) - 1.0 * opening * (1 - sleep);
      // The box is carried in the first beat and set on the supported plinth
      // before opening. It does not teleport from the traveller's hands.
      boxRoot.position.set((-5.4 + approach * 3.75 + .7) * (1 - placed) - .15 * placed, 1.3 - .24 * placed, 0);
      boxRoot.rotation.y = (1 - placed) * Math.PI / 2;
      lid.rotation.x = -1.35 * opening * (1 - part(t, 23, 26));
      cupid.root.position.set(6.5 - rescue * 4.4, .16, -2.2 + rescue * 3.7); cupid.root.rotation.y = -Math.PI / 2;
      cupid.arms[0].rotation.x = -.95 * part(t, 21, 24) * (1 - part(t, 26, 29));
      cupid.arms[1].rotation.x = -1.25 * part(t, 23, 26) * (1 - part(t, 28, 30));
      wings.rotation.y = .08 * Math.sin(Math.PI * rescue);
      traveller.fade(end); cupid.fade(part(t, 17, 20) * end);
    });
  }

  // HESIOD: a narrated memorial, not a new claim that the war was fought in
  // this prison. The representative ally has exactly 100 arms and 50 heads.
  {
    const id = 'titan-war', [s, a] = stage(id);
    // This landing joins the original prison court's south edge at z=14.5.
    box(s, 8, .36, 2.4, M.stone, 0, -.18, -8.8, -8.1);
    const guardian = namedStatic(id, 'Titan-war-Hundred-Hander', [-6.5, .16, 0]);
    orb(guardian, M.basalt, 0, 2.0, 0, 1.0, 1.7, .6); box(guardian, 1.5, 1.7, .9, M.basalt, 0, .85, .1);
    for (const side of [-1, 1]) box(guardian, .7, .42, 1.1, M.stone, side * .46, .21, .3);
    const foreground = group(a, 'Titan-war-allied-arms', [-6.5, .16, 0]);
    const movingArms = [];
    for (const side of [-1, 1]) for (let row = 0; row < 10; row++) for (let lane = 0; lane < 5; lane++) {
      const dynamic = row === 4 && lane === 4;
      const arm = group(dynamic ? foreground : guardian, 'Titan-war-arm-' + (side < 0 ? 'L' : 'R') + row + '-' + lane, [side * .6, 1.25 + row * .22, -.35 + lane * .15]);
      const reach = .85 + lane * .20, rise = (row - 4.5) * .075;
      beam(arm, [0, 0, 0], [side * reach * .55, rise, 0], .09, M.basalt); beam(arm, [side * reach * .55, rise, 0], [side * reach, rise + .16, .10], .08, M.stone);
      box(arm, .19, .11, .15, M.bone, side * (reach + .06), rise + .17, .1); if (dynamic) movingArms.push(arm);
    }
    for (let row = 0; row < 7; row++) for (let col = 0; col < 7; col++) orb(guardian, M.stone, (col - 3) * .23, 3.45 + row * .19, -.33 + row * .04, .10, .14, .10).name = 'Titan-war-head-' + (row * 7 + col);
    orb(guardian, M.bone, 0, 3.9, .5, .34, .46, .29).name = 'Titan-war-head-principal';
    guardian.userData.anatomy = { arms: 100, heads: 50 };
    const west = person(a, 'Titan-war-captive-west', { height: 4.2, robe: M.basalt, beard: true });
    const east = person(a, 'Titan-war-captive-east', { height: 4.5, robe: M.stone, beard: true });
    const gate = group(a, 'Titan-war-bronze-gates', [0, .16, 0]), leaves = [];
    for (const [side, x] of [[-1, 1], [1, 9]]) {
      box(s, .65, 6.8, .85, M.basalt, x, 3.56, -1.8, -8.05);
      const leaf = group(gate, 'Titan-war-gate-' + side, [x, 0, -1.8]);
      for (let i = 0; i < 5; i++) box(leaf, .12, 6.1, .18, M.bronze, -side * i * .8, 3.05, 0);
      for (const y of [.6, 5.5]) box(leaf, 3.3, .16, .24, M.gold, -side * 1.6, y, 0); leaves.push({ leaf, side });
    }
    // Grounded gateposts support each leaf independently. Small post capitals
    // leave the elevated northern sightline open across the prisoners' faces.
    for (const x of [1, 9]) box(s, 1.15, .28, 1.25, M.stone, x, 7.1, -1.8, -8.04);
    const volley = group(a, 'Titan-war-volley'), stones = [];
    for (let i = 0; i < 6; i++) {
      const rock = mesh(volley, G.rock, M.stone, [0, 0, 0], [.36 + i % 2 * .12, .32, .4]); rock.name = 'Titan-war-stone-' + i;
      const rest = new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromEuler(new THREE.Euler(2.2, 3, 1.4)), rock.scale), point = new THREE.Vector3(), positions = G.rock.getAttribute('position');
      let lowest = 0; for (let v = 0; v < positions.count; v++) lowest = Math.min(lowest, point.fromBufferAttribute(positions, v).applyMatrix4(rest).y);
      rock.userData.restY = .16 - lowest; stones.push(rock);
    }
    const bonds = group(a, 'Titan-war-bonds');
    for (let i = 0; i < 2; i++) { const chain = group(bonds, 'Titan-war-bond-' + i, [3 + i * 3.7, 1.8, -3.2]); for (let j = 0; j < 8; j++) { const link = box(chain, .22, .07, .14, M.bronze, -1.3 + j * .35, 0, 0); link.rotation.z = (j % 2 ? 1 : -1) * .4; } }
    updates.set(id, time => {
      const t = time % 34, defeat = part(t, 10, 19), close = part(t, 19, 26), end = 1 - part(t, 31, 34);
      [west, east].forEach((p, i) => { p.root.position.set(3 + i * 3.7, .16, 2 - defeat * 6); p.root.rotation.y = .1 - i * .2; p.body.rotation.x = .05 + defeat * .35; p.arms[0].rotation.x = -.5 * (1 - defeat); p.arms[1].rotation.x = -.4 * (1 - defeat); p.fade(end); });
      movingArms.forEach((arm, i) => { arm.rotation.x = -.65 * (1 - defeat) * Math.sin(t * .8 + i * .8); });
      stones.forEach((rock, i) => {
        const progress = ((t * .26 + i / 6) % 1), landed = part(t, 12 + i * .45, 17 + i * .45), q = progress * (1 - landed) + landed;
        rock.position.set(-4.7 + q * (8.4 + i * .45), 3.0 * (1 - q) + rock.userData.restY + Math.sin(q * Math.PI) * 3.0, -.1 - q * (1.9 + i % 3 * .7));
        rock.rotation.set(q * 2.2, q * 3, q * 1.4); rock.visible = t < 30;
      });
      leaves.forEach(({ leaf, side }) => { leaf.rotation.y = side * Math.PI * .46 * (1 - close); });
      bonds.visible = close > .05; bonds.scale.x = 1; bonds.children.forEach(chain => { chain.scale.x = .75 + close * .25; });
    });
  }

  // GORGIAS alone: the Republic's spindle, lots and choice of lives are not
  // folded into this account. No visitor decision enters this animation.
  {
    const id = 'plato-judgment', [s, a] = stage(id);
    const insignia = namedStatic(id, 'Judgment-rank-left-behind', [-7, .16, 4]);
    box(insignia, 2.3, .5, 2.0, M.basalt, 0, .25); mesh(insignia, G.robe, M.red, [0, 1.0, 0], [.7, 1.1, .5]);
    mesh(insignia, G.cyl, M.gold, [0, 1.63, 0], [.41, .14, .41]); for (let i = 0; i < 5; i++) { const angle = i * Math.PI * 2 / 5; box(insignia, .10, .32, .10, M.gold, Math.cos(angle) * .35, 1.8, Math.sin(angle) * .35); }
    const paths = namedStatic(id, 'Judgment-paths');
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) { const x = side * (1 + i * 1.1), z = 1 - i * .95; const tile = box(paths, 1.4, .08, 1.4, side < 0 ? M.bone : M.basalt, x, .21, z); tile.rotation.y = side * .25; }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 4, z = i === 1 ? -3.8 : -3.1;
      box(s, 2.6, .35, 2.5, M.basalt, x, .335, z, .05); box(s, 2.3, .25, 2.0, M.stone, x, 1.02, z, .08);
      box(s, 2.3, 3.3, .35, M.basalt, x, 1.99, z - .95); box(s, 2.5, .20, .5, M.bone, x, 3.74, z - .95);
    }
    const judges = ['Aeacus', 'Minos', 'Rhadamanthys'].map((name, i) => {
      const actor = person(a, 'Judgment-' + name, { height: 2.9, robe: i === 1 ? M.bone : M.pale, seated: true, beard: true });
      actor.root.position.set((i - 1) * 4, .16, i === 1 ? -3.8 : -3.1); return actor;
    });
    const souls = [person(a, 'Judgment-arriving-soul', { height: 2.0, robe: M.pale }), person(a, 'Judgment-second-soul', { height: 1.9, robe: M.pale })];
    updates.set(id, time => {
      const t = time % 28;
      souls.forEach((soul, i) => {
        const arrival = part(t, i * 1.5, 7 + i * 1.5), departure = part(t, 13 + i, 22 + i), side = i ? 1 : -1;
        soul.root.position.set(side * (.8 + departure * 7), .16, 5.6 - arrival * 3.8 - departure * 6.2);
        soul.root.rotation.y = Math.PI - side * departure * .9; soul.arms[0].rotation.x = -.08 * arrival; soul.arms[1].rotation.x = -.08 * arrival;
        soul.fade((.35 + .65 * part(t, 0, 2)) * (1 - part(t, 24, 28)));
      });
      const deliberation = part(t, 7, 10) * (1 - part(t, 21, 25));
      judges.forEach((judge, i) => { judge.head.rotation.y = (i - 1) * -.12 * deliberation; judge.arms[1].rotation.x = -.75 * deliberation; judge.arms[1].rotation.z = (i - 1) * .30 * part(t, 12, 16); });
    });
  }

  for (const container of batches) {
    container.updateWorldMatrix(true, true); const inverse = container.matrixWorld.clone().invert(), buckets = new Map(), meshes = [];
    container.traverse(o => {
      if (!o.isMesh) return; let geo = o.geometry.clone(); geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      if (geo.index) { const old = geo; geo = geo.toNonIndexed(); old.dispose(); }
      for (const key of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(key)) geo.deleteAttribute(key);
      if (!geo.getAttribute('normal')) geo.computeVertexNormals();
      const key = o.material.uuid + ':' + o.renderOrder;
      if (!buckets.has(key)) buckets.set(key, { material: o.material, order: o.renderOrder, parts: [] });
      buckets.get(key).parts.push(geo); meshes.push(o);
    });
    meshes.forEach(o => o.removeFromParent());
    for (const { material, order, parts } of buckets.values()) { const geo = mergeGeometries(parts, false); parts.forEach(g => g.dispose()); if (geo) mesh(container, own(geo), material, [0, 0, 0], [1, 1, 1], order); }
    occluders.push(container);
  }
  function update(time = 0) {
    if (disposed) return; elapsed = Number.isFinite(time) ? Math.max(0, time) : 0;
    updates.forEach((fn, id) => fn(Math.max(0, elapsed + (offsets.get(id) || 0)))); root.updateMatrixWorld(true);
  }
  function seek(id, chapter = 0) {
    if (disposed || !cues[id]) return false;
    const index = Math.max(0, Math.min(2, Math.trunc(Number(chapter) || 0)));
    offsets.set(id, cues[id][index] - elapsed); update(elapsed); return true;
  }
  function seekTime(id, time) {
    if (disposed || !cues[id] || !Number.isFinite(time) || time < 0) return false;
    offsets.set(id, time - elapsed); update(elapsed); return true;
  }
  function getInfo() {
    let meshes = 0, triangles = 0;
    root.traverse(o => { if (o.isMesh) { meshes++; triangles += (o.geometry.index?.count || o.geometry.getAttribute('position').count) / 3; } });
    return { tableaux: 4, movingRoots: motionRoots.length, meshes, triangles, representativeHundredHanders: 1, representativeTitans: 2, elapsed, disposed };
  }
  function dispose() { if (disposed) return; disposed = true; root.removeFromParent(); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); updates.clear(); }
  update(0);
  return { root, staticRoot, motionRoots, occluders, records, update, seek, seekTime, getInfo, dispose };
}
