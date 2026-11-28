import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGRenderer } from 'three/addons/renderers/SVGRenderer.js';
import { createVectorMotionLayer } from './vector-motion.js';

// This is a designed, explorable synthesis, not a claim about one ancient map.
// Only the entrance, crossing, guardian gate and court are detailed in phase 1.
const REGIONS = Object.freeze({
  threshold: { x: -25, z: 24, y: 0.6, height: 8.2, radius: 6.0, span: 23 },
  acheron: { x: -14, z: 10.2, y: -0.9, height: 2.6, radius: 6.2, span: 26 },
  'cerberus-gate': { x: -5, z: 1, y: 0.45, height: 7.5, radius: 6.2, span: 24 },
  judgement: { x: 8, z: -7, y: 0.45, height: 6.5, radius: 6.6, span: 25 },
  asphodel: { x: -14, z: -9, y: 0.45, height: 3.5, radius: 7.5, span: 29 },
  palace: { x: 5, z: -23, y: 3.7, height: 11.5, radius: 6.5, span: 27 },
  tartarus: { x: 26, z: 0, y: -4.0, height: 2.0, radius: 7.3, span: 29 },
  elysium: { x: -25, z: -23, y: 1.5, height: 5.5, radius: 7.2, span: 29 },
  'night-house': { x: 27, z: -22, y: 1.8, height: 9.0, radius: 6.5, span: 28 },
});
const PALETTE = { red: '#EF4B32', dark: '#131211', charcoal: '#292723', bone: '#E6D9C7', ink: '#F2EDE5' };

export function createUnderworldScene({ canvas, onSelect, onHover, onReady, onError, onLabels, motion, onMotionChange, onViewChange } = {}) {
  if (!canvas?.parentNode) throw new Error('An attached canvas is required for the underworld.');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 900px)');
  const compactLabels = window.matchMedia('(max-width: 1100px)');
  let motionOverride = typeof motion === 'boolean' ? motion : null;
  const motionActive = () => motionOverride ?? !reducedMotion.matches;
  let renderer, fallbackElement = null, vectorMotion = null, webgl = true;
  let width = 1, height = 1, frame = 0, destroyed = false, initialized = false, ready = false, paused = false;
  let dirty = true, updatingFrame = false, lastStaticFrame = -Infinity, lastMovingFrame = -Infinity, lastTick = null, elapsed = 1.5;
  let selected = null, focused = null, hovered = null, framingMode = null, renderMilliseconds = 0;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, mobile.matches ? 1.25 : 1.5);
  const materials = new Set(), motionRoots = [], occluders = [], hitTargets = [], animations = [];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.dark);
  scene.fog = new THREE.Fog(PALETTE.dark, 120, 205);

  try {
    const options = { antialias: true, alpha: false, powerPreference: 'high-performance' };
    const context = canvas.getContext('webgl2', options);
    if (!context) throw new Error('WebGL 2 is unavailable.');
    renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  } catch {
    webgl = false;
    renderer = new SVGRenderer();
    renderer.setQuality('low'); renderer.setPrecision(1); renderer.overdraw = 0.3;
    fallbackElement = renderer.domElement;
    fallbackElement.classList.add('realm-svg-renderer');
    fallbackElement.setAttribute('aria-hidden', 'true'); fallbackElement.setAttribute('focusable', 'false');
    Object.assign(fallbackElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'block' });
    canvas.parentNode.insertBefore(fallbackElement, canvas); canvas.style.background = 'transparent';
  }
  canvas.dataset.renderer = webgl ? 'webgl' : 'svg';
  renderer.setPixelRatio(pixelRatio); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16;
  if (webgl) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

  const camera = new THREE.OrthographicCamera(-46, 46, 35, -35, 0.1, 350);
  const overviewTarget = new THREE.Vector3(0, 0.6, -1);
  const overviewOffset = new THREE.Vector3(43, 62, 78);
  const mobileOffset = new THREE.Vector3(30, 77, 80);
  camera.position.copy(overviewTarget).add(overviewOffset); camera.lookAt(overviewTarget);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(overviewTarget); controls.enableDamping = webgl && motionActive(); controls.dampingFactor = 0.09;
  controls.screenSpacePanning = false; controls.minPolarAngle = Math.PI * 0.17; controls.maxPolarAngle = Math.PI * 0.39;
  controls.minZoom = 0.65; controls.maxZoom = 6; controls.rotateSpeed = 0.48; controls.panSpeed = 0.65;
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  function invalidate() { dirty = true; if (initialized && !updatingFrame) start(); }
  controls.addEventListener('change', invalidate);

  scene.add(new THREE.HemisphereLight(PALETTE.ink, PALETTE.charcoal, 2.2));
  const sun = new THREE.DirectionalLight(PALETTE.ink, webgl ? 3.0 : 0.9);
  sun.position.set(-40, 75, 45); sun.castShadow = webgl;
  sun.shadow.mapSize.set(mobile.matches ? 1024 : 2048, mobile.matches ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -53, right: 53, top: 53, bottom: -53, near: 1, far: 185 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0002;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#b4ab9e', webgl ? 1.05 : 0.28); rim.position.set(35, 40, -45); scene.add(rim);
  if (!webgl) scene.add(new THREE.AmbientLight('#a79e91'));

  function mat(color, extra = {}, basic = false) {
    const result = basic ? new THREE.MeshBasicMaterial({ color, ...extra }) : new THREE.MeshStandardMaterial({ color, roughness: 0.94, flatShading: true, ...extra });
    materials.add(result); return result;
  }
  const M = {
    bone: mat(PALETTE.bone), light: mat(PALETTE.ink), stone: mat('#b9af9f'), shade: mat('#81796d'),
    dark: mat(PALETTE.charcoal), night: mat(PALETTE.dark), rock: mat('#45413b'), ground: mat('#514b43'),
    paleGround: mat('#978d7c'), ash: mat('#71695e'), pale: mat('#c8bcaa'), wood: mat('#4d453b'),
    woodEdge: mat('#8a7c69'), red: mat(PALETTE.red), redDark: mat('#873d30'), leaf: mat('#514f46'),
    blackDog: mat('#282724'), dogEdge: mat('#514b43'), face: mat('#cfc2af'), cloth: mat('#73695b'),
    ember: mat(PALETTE.red, { emissive: PALETTE.red, emissiveIntensity: 0.55 }),
    water: mat('#1d1b18', { side: THREE.DoubleSide }, true), waterEdge: mat('#34312b', { side: THREE.DoubleSide }, true),
    stream: mat('#b4a999', { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }, true),
    eyes: mat(PALETTE.bone, {}, true), void: mat('#0d0d0c', { side: THREE.DoubleSide }, true),
  };
  const mesh = (parent, geometry, material, x = 0, y = 0, z = 0, rotation) => {
    const object = new THREE.Mesh(geometry, material); object.position.set(x, y, z);
    if (rotation) object.rotation.set(...rotation); object.castShadow = true; object.receiveShadow = true;
    parent.add(object); return object;
  };
  const box = (p, w, h, d, m, x = 0, y = 0, z = 0, r) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, r);
  const cylinder = (p, rt, rb, h, m, x = 0, y = 0, z = 0, segments = 8, r) => mesh(p, new THREE.CylinderGeometry(rt, rb, h, webgl ? segments : Math.min(segments, 8)), m, x, y, z, r);
  const stone = (p, radius, m, x = 0, y = 0, z = 0, scale) => {
    const object = mesh(p, new THREE.IcosahedronGeometry(radius, 0), m, x, y, z);
    if (scale) object.scale.set(...scale); return object;
  };
  function batch(group, renderOrder = 0) {
    group.updateWorldMatrix(true, true);
    const inverse = group.matrixWorld.clone().invert(), buckets = new Map(), originals = [];
    group.traverse((object) => {
      if (!object.isMesh || object.userData.dynamic || Array.isArray(object.material)) return;
      let geometry = object.geometry.clone();
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
      if (geometry.index) { const flat = geometry.toNonIndexed(); geometry.dispose(); geometry = flat; }
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      if (!geometry.getAttribute('uv')) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 2), 2));
      for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name);
      if (!buckets.has(object.material)) buckets.set(object.material, []);
      buckets.get(object.material).push(geometry); originals.push(object);
    });
    for (const object of originals) { object.removeFromParent(); object.geometry.dispose(); }
    for (const [material, geometries] of buckets) {
      const combined = mergeGeometries(geometries, false); geometries.forEach((geometry) => geometry.dispose());
      if (combined) { const object = mesh(group, combined, material); object.renderOrder = renderOrder; }
    }
  }
  const world = new THREE.Group(); scene.add(world);
  let seed = 413;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  const waterY = -1.2;
  const riverZ = (x) => 13 + Math.sin(x * 0.12) * 2.8;

  function polygon(points, holes = []) {
    const shape = new THREE.Shape(); points.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    for (const points of holes) { const hole = new THREE.Path(); points.forEach(([x, z], i) => i ? hole.lineTo(x, -z) : hole.moveTo(x, -z)); hole.closePath(); shape.holes.push(hole); }
    return shape;
  }
  function wallGeometry(points, top, bottom, reverse = false) {
    const positions = [];
    points.forEach(([x, z], i) => {
      const [nx, nz] = points[(i + 1) % points.length];
      const a = [x, top, z], b = [nx, top, nz], c = [x * 0.99, bottom, z * 0.99], d = [nx * 0.99, bottom, nz * 0.99];
      positions.push(...a, ...(reverse ? c : b), ...(reverse ? b : c), ...b, ...(reverse ? c : d), ...(reverse ? d : c));
    });
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals(); return geometry;
  }
  function land(points, y, bottom, topMaterial, holes = []) {
    const geometry = new THREE.ShapeGeometry(polygon(points, holes)); geometry.rotateX(-Math.PI / 2);
    const top = mesh(world, geometry, topMaterial, 0, y, 0); top.renderOrder = -4;
    const sideMaterial = mat('#34312c', { side: THREE.DoubleSide });
    const sides = mesh(world, wallGeometry(points, y, bottom), sideMaterial); sides.renderOrder = -5;
    occluders.push(top, sides);
    for (const hole of holes) { const wall = mesh(world, wallGeometry(hole, y, -6.2, true), M.rock); wall.material.side = THREE.DoubleSide; wall.renderOrder = -3; occluders.push(wall); }
  }
  const pitOutline = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; const r = 7.2 + Math.sin(i * 2.7) * 0.35; return [26 + Math.cos(a) * r, Math.sin(a) * r * 0.88]; });
  const mainOutline = [[-35, -16], [-29, -29], [-16, -32], [0, -33], [16, -31], [31, -27], [36, -14], [35, 0], [32, riverZ(32) - 5.2]];
  for (let x = 24; x >= -32; x -= 8) mainOutline.push([x, riverZ(x) - 5.2]);
  land(mainOutline, 0.45, -4.4, M.ground, [pitOutline]);
  const nearOutline = [];
  for (let x = -35; x <= -3; x += 8) nearOutline.push([x, riverZ(x) + 5.2]);
  nearOutline.push([-5, 25], [-15, 31], [-29, 32], [-37, 25]);
  land(nearOutline, 0.6, -3.8, M.ash);

  function riverRibbon(halfWidth, material, y, order) {
    const positions = [], indices = [];
    for (let i = 0; i <= 80; i++) {
      const x = -40 + i, z = riverZ(x);
      positions.push(x, y, z - halfWidth, x, y, z + halfWidth);
      if (i < 80) { const n = i * 2; indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
    }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    const object = mesh(world, geometry, material); object.renderOrder = order; object.castShadow = false;
  }
  riverRibbon(6.0, M.waterEdge, waterY - 0.04, -7);
  riverRibbon(5.4, M.water, waterY, -6);
  const background = mesh(scene, new THREE.PlaneGeometry(250, 250), mat('#171613', {}, true), 0, -7.0, 0, [-Math.PI / 2, 0, 0]); background.renderOrder = -9;

  const staticTerrain = new THREE.Group(); world.add(staticTerrain);
  for (let i = 0; i < 36; i++) {
    const x = -34 + i * 1.9, side = i % 2 ? 1 : -1;
    if (side > 0 && x > -4) continue;
    const r = 0.45 + random() * 0.6;
    const object = stone(staticTerrain, r, i % 3 ? M.rock : M.shade, x, -0.1, riverZ(x) + side * (5.5 + random() * 0.6), [1.5, 1.0, 1.0]);
    object.rotation.y = random() * Math.PI;
  }
  function path(points, width = 0.9, material = M.stone, dashed = false) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const count = Math.max(8, Math.ceil(curve.getLength() / (dashed ? 1.9 : 1.3)));
    for (let i = 0; i < count; i++) {
      const f = i / count, point = curve.getPoint(f), tangent = curve.getTangent(f);
      box(staticTerrain, width, 0.07, dashed ? 0.35 : 0.85, material, point.x, point.y, point.z, [0, Math.atan2(tangent.x, tangent.z), 0]);
    }
  }
  path([[-25, 0.68, 23], [-23, 0.68, 19], [-18, 0.68, 16]], 1.4, M.pale);
  path([[-10, 0.53, 6], [-7, 0.53, 4], [-5, 0.53, 1]], 1.35, M.pale);
  path([[-5, 0.53, -2], [0, 0.53, -5], [8, 0.53, -7]], 1.3, M.pale);
  path([[5, 0.53, -7], [-3, 0.53, -9], [-14, 0.53, -9]], 0.95, M.stone, true);
  path([[-14, 0.53, -11], [-20, 0.53, -16], [-25, 1.6, -23]], 0.8, M.stone, true);
  path([[8, 0.53, -9], [7, 1.8, -16], [5, 3.9, -23]], 1.0, M.stone, true);
  path([[12, 0.53, -6], [17, 0.53, -5], [20, 0.53, -1]], 0.85, M.shade, true);
  path([[12, 0.53, -10], [21, 0.53, -16], [27, 1.9, -22]], 0.75, M.shade, true);
  batch(staticTerrain); occluders.push(staticTerrain);

  const regionGroups = new Map();
  function addRegion(id, build) {
    const entry = REGIONS[id], group = new THREE.Group(), statics = new THREE.Group(), moving = new THREE.Group();
    group.name = 'underworld-' + id; group.position.set(entry.x, entry.y, entry.z); world.add(group); group.add(statics, moving);
    build(statics, moving); batch(statics); occluders.push(statics);
    if (moving.children.length) motionRoots.push(moving);
    regionGroups.set(id, { ...entry, group, statics, moving });
    const hit = mesh(group, new THREE.CylinderGeometry(entry.radius, entry.radius, Math.max(3, entry.height - entry.y), 12), mat('#ffffff', { transparent: true, opacity: 0, depthWrite: false, colorWrite: false }, true), 0, Math.max(3, entry.height - entry.y) / 2 - 0.2, 0);
    hit.userData.id = id; hitTargets.push(hit);
  }
  function steps(parent, width, depth, count = 3, y = 0) {
    for (let i = 0; i < count; i++) box(parent, width - i * 0.32, 0.22, depth - i * 0.32, i ? M.bone : M.shade, 0, y + i * 0.22 + 0.11, 0);
    return y + count * 0.22;
  }
  function column(parent, x, z, base, height, radius = 0.32) {
    cylinder(parent, radius * 0.79, radius, height - 0.25, M.bone, x, base + (height - 0.25) / 2, z, 10);
    cylinder(parent, radius * 1.25, radius * 0.8, 0.15, M.light, x, base + height - 0.18, z, 8);
    box(parent, radius * 2.8, 0.14, radius * 2.8, M.light, x, base + height - 0.035, z);
  }
  function torch(statics, moving, x, y, z, phase) {
    cylinder(statics, 0.12, 0.19, 1.1, M.shade, x, y + 0.55, z, 6);
    cylinder(statics, 0.3, 0.14, 0.2, M.dark, x, y + 1.13, z, 6);
    const flame = cylinder(moving, 0.01, 0.2, 0.72, M.ember, x, y + 1.57, z, 5);
    animations.push((time) => { flame.scale.y = 0.86 + Math.sin(time * 5.2 + phase) * 0.15; flame.rotation.z = Math.sin(time * 2.8 + phase) * 0.09; });
  }
  function poplar(parent, x, z, scale = 1, base = 0) {
    cylinder(parent, 0.12 * scale, 0.22 * scale, 2.1 * scale, M.shade, x, base + 1.05 * scale, z, 5);
    stone(parent, 1, M.pale, x, base + 3.3 * scale, z, [0.72 * scale, 2.2 * scale, 0.68 * scale]);
    stone(parent, 0.72, M.stone, x + 0.15, base + 4.5 * scale, z, [0.75 * scale, 1.5 * scale, 0.7 * scale]);
  }
  addRegion('threshold', (s, a) => {
    for (const side of [-1, 1]) {
      stone(s, 2.4, M.stone, side * 3.1, 2.45, -1.2, [0.85, 1.6, 1.15]);
      stone(s, 1.6, M.shade, side * 4.25, 1.3, -0.35, [1.0, 1.15, 1.1]);
      poplar(s, side * 4.5, 3.0, side < 0 ? 0.75 : 0.6);
    }
    stone(s, 2.9, M.pale, 0, 5.35, -1.4, [1.6, 0.7, 0.9]);
    box(s, 3.5, 4.8, 0.15, M.void, 0, 2.4, -1.75);
    for (let i = 0; i < 5; i++) box(s, 3.3, 0.14, 0.65, i % 2 ? M.stone : M.pale, 0, 0.08 + i * 0.09, 2.6 - i * 0.65);
    torch(s, a, -2.35, 0.1, 1.1, 0.4); torch(s, a, 2.35, 0.1, 1.1, 2.1);
  });

  // Shore details are part of the crossing region; the river itself remains a
  // broad native ribbon rather than a decorative moat around a single city.
  addRegion('acheron', (s) => {
    const docks = [[-3.8, 4.3, -1], [4.1, -3.9, 1]];
    for (const [x, z, direction] of docks) {
      for (let i = 0; i < 7; i++) box(s, 1.7, 0.16, 0.45, i % 3 ? M.wood : M.woodEdge, x, 1.32, z + direction * i * 0.42);
      for (const side of [-1, 1]) for (const step of [0, 2]) cylinder(s, 0.1, 0.13, 2.8, M.wood, x + side * 0.9, 0.45, z + direction * step, 6);
    }
    box(s, 1.8, 0.32, 1.7, M.stone, -3.8, 1.35, 5.2);
    cylinder(s, 0.25, 0.3, 0.9, M.woodEdge, -4.5, 1.95, 6.0, 6);
    box(s, 1.8, 0.23, 1.5, M.stone, 4.1, 1.25, -4.6);
  });

  // Test the ferry's separate hull/rower meshes against the banks. A single
  // screen-facing bound also contains a large area of empty air around the oar
  // and would hide the entire boat whenever that empty area crosses a dock.
  const boat = new THREE.Group(); boat.name = 'acheron-charon-crossing'; boat.userData.motionKind = 'ferry'; scene.add(boat); motionRoots.push(boat);
  const hull = new THREE.Shape(); hull.moveTo(0, -2.75); hull.lineTo(-0.8, -1.75); hull.lineTo(-0.85, 1.7); hull.lineTo(0, 2.7); hull.lineTo(0.85, 1.7); hull.lineTo(0.8, -1.75); hull.closePath();
  const hullGeometry = new THREE.ExtrudeGeometry(hull, { depth: 0.38, bevelEnabled: false }); hullGeometry.rotateX(-Math.PI / 2);
  mesh(boat, hullGeometry, M.wood); box(boat, 1.25, 0.12, 3.5, M.dark, 0, 0.43, 0);
  for (const z of [-1.2, 0.75]) box(boat, 1.5, 0.12, 0.23, M.woodEdge, 0, 0.55, z);
  for (const side of [-1, 1]) box(boat, 0.12, 0.18, 3.5, M.woodEdge, side * 0.8, 0.47, 0);
  // Charon is an elderly human boatman, with a cap, beard and short working
  // tunic. A hooded skeleton would import a different visual tradition.
  cylinder(boat, 0.29, 0.42, 1.05, M.cloth, 0, 1.12, 0.72, 7);
  for (const side of [-1, 1]) box(boat, 0.17, 0.48, 0.2, M.face, side * 0.19, 0.66, 0.76);
  stone(boat, 0.32, M.face, 0, 1.86, 0.75, [0.9, 1.12, 0.9]);
  cylinder(boat, 0.26, 0.02, 0.48, M.pale, 0, 1.57, 1.02, 5, [0.15, 0, 0]);
  cylinder(boat, 0.26, 0.36, 0.17, M.dark, 0, 2.16, 0.72, 8);
  box(boat, 0.52, 0.08, 0.2, M.shade, 0, 2.1, 1.0);
  for (const side of [-1, 1]) cylinder(boat, 0.09, 0.11, 0.65, M.face, side * 0.38, 1.43, 0.95, 5, [0.5, 0, -side * 0.8]);
  batch(boat);
  const oar = new THREE.Group(); oar.position.set(0.76, 1.35, 0.85); boat.add(oar);
  box(oar, 0.09, 0.09, 3.5, M.woodEdge, 0.08, -0.25, 0.5, [0.18, -0.6, -0.15]);
  box(oar, 0.31, 0.08, 0.65, M.stone, 0.94, -0.48, 1.77, [0.18, -0.6, -0.15]);
  batch(oar);
  const crossingStart = new THREE.Vector3(-17.7, waterY + 0.14, riverZ(-17.7) + 2.0);
  const crossingEnd = new THREE.Vector3(-10.1, waterY + 0.14, riverZ(-10.1) - 2.0);
  const crossingYaw = Math.atan2(crossingEnd.x - crossingStart.x, crossingEnd.z - crossingStart.z);
  animations.push((time) => {
    const phase = (time + 10) * Math.PI * 2 / 44, travel = 0.5 - Math.cos(phase) * 0.5;
    boat.position.lerpVectors(crossingStart, crossingEnd, travel); boat.position.y += Math.sin(time * 1.15) * 0.055;
    boat.rotation.set(Math.sin(time * 0.8) * 0.02, crossingYaw, Math.sin(time * 0.93) * 0.035);
    oar.rotation.y = Math.sin(time * 1.7) * 0.35; oar.rotation.x = Math.sin(time * 1.7 + 0.4) * 0.15;
  });

  const shadeMaterial = mat('#d2c5b2', { transparent: true, opacity: 0.79, side: THREE.DoubleSide });
  const shadeFold = mat('#a89b88', { transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const shadePose = [];
  for (let i = 0; i < 12; i++) {
    const shade = new THREE.Group(); shade.name = 'acheron-shade-' + (i + 1); shade.userData.motionRadius = 0.75; scene.add(shade); motionRoots.push(shade);
    cylinder(shade, 0.28, 0.52, 1.25, shadeMaterial, 0, 0.82, 0, 6);
    stone(shade, 0.38, shadeMaterial, 0, 1.65, 0, [0.9, 1.2, 0.85]);
    const face = mesh(shade, new THREE.CircleGeometry(0.15, 6), M.void, 0, 1.64, 0.31); face.scale.y = 1.3;
    cylinder(shade, 0.3, 0, 0.7, shadeFold, 0, 0.05, -0.15, 5, [0.28, 0, 0]);
    batch(shade); shade.scale.setScalar(0.78 + i % 4 * 0.085); shadePose.push({ shade, x: -32 + i * 5.4, lane: (i % 3 - 1) * 1.05, phase: i * 1.63 });
  }
  animations.push((time) => {
    for (const entry of shadePose) {
      const x = -34 + ((entry.x + 34 + time * (0.25 + entry.phase % 0.12)) % 66);
      entry.shade.position.set(x, waterY + 0.25 + Math.sin(time * 1.4 + entry.phase) * 0.14, riverZ(x) + entry.lane + Math.sin(time * 0.3 + entry.phase) * 0.28);
      entry.shade.rotation.set(0, 0.55 + Math.sin(time * 0.32 + entry.phase) * 0.25, Math.sin(time * 0.7 + entry.phase) * 0.04);
    }
  });
  const currents = [];
  for (let i = 0; i < 10; i++) {
    const root = new THREE.Group(); root.name = 'acheron-current-' + i; root.userData.motionRadius = 0.8; scene.add(root); motionRoots.push(root);
    const stripe = box(root, 2.8 + i % 3, 0.01, 0.045, M.stream); stripe.castShadow = false; stripe.renderOrder = -6;
    currents.push({ root, offset: i * 7.2, lane: i % 2 ? 2.4 : -2.4 });
  }
  animations.push((time) => { currents.forEach(({ root, offset, lane }) => { const x = -37 + ((offset + time * 0.72) % 75); root.position.set(x, waterY + 0.06, riverZ(x) + lane); root.rotation.y = -Math.atan(Math.cos(x * 0.12) * 0.336); }); });

  addRegion('cerberus-gate', (s, a) => {
    const floor = steps(s, 10.1, 5.3, 3);
    for (const x of [-3.5, 3.5]) for (const z of [-1.5, 1.2]) column(s, x, z, floor, 4.65, 0.48);
    box(s, 8.4, 0.65, 3.8, M.bone, 0, floor + 4.8, -0.15);
    box(s, 8.8, 0.19, 4.1, M.light, 0, floor + 5.22, -0.15);
    for (let x = -3.6; x <= 3.6; x += 0.8) box(s, 0.15, 0.39, 0.08, M.shade, x, floor + 4.83, 1.8);
    for (const side of [-1, 1]) {
      box(s, 2.4, 2.4, 1.25, M.dark, side * 5.2, 1.4, -0.7);
      box(s, 2.65, 0.2, 1.5, M.stone, side * 5.2, 2.69, -0.7);
      box(s, 0.34, 4.0, 2.7, M.wood, side * 2.55, floor + 2.0, -1.7, [0, side * 0.38, 0]);
      box(s, 0.08, 3.5, 0.14, M.redDark, side * 2.74, floor + 2.0, -0.4);
      torch(s, a, side * 4.2, floor, 2.2, side * 1.9);
    }
    const dog = new THREE.Group(); dog.position.set(0.35, floor + 0.1, 3.15); a.add(dog); dog.name = 'three-headed-cerberus';
    const torso = stone(dog, 1, M.blackDog, 0, 1.35, -0.4, [1.55, 0.85, 1.05]);
    stone(dog, 0.9, M.dogEdge, 0, 1.24, -1.1, [1.25, 0.83, 1.0]);
    for (const x of [-1.0, 1.0]) for (const z of [-1.1, 0.3]) {
      box(dog, 0.39, 1.05, 0.45, M.blackDog, x, 0.67, z, [0.05, 0, x * 0.08]);
      stone(dog, 0.33, M.dogEdge, x, 0.22, z + 0.22, [0.95, 0.55, 1.5]);
    }
    const heads = [];
    for (const side of [-1, 0, 1]) {
      const head = new THREE.Group(); dog.add(head); head.position.set(side * 0.95, 1.95 + (side ? 0 : 0.28), 0.7 - Math.abs(side) * 0.15); head.rotation.y = side * 0.24;
      cylinder(head, 0.39, 0.5, 0.85, M.blackDog, 0, -0.3, -0.15, 6, [0.35, 0, 0]);
      stone(head, 0.6, M.blackDog, 0, 0.23, 0.11, [0.83, 1.0, 1.12]);
      box(head, 0.57, 0.36, 0.65, M.dogEdge, 0, 0.01, 0.7);
      box(head, 0.44, 0.14, 0.08, M.night, 0, 0.12, 1.04);
      box(head, 0.46, 0.055, 0.47, M.night, 0, -0.14, 0.72);
      for (const x of [-0.34, 0.34]) {
        cylinder(head, 0.015, 0.22, 0.56, M.blackDog, x, 0.85, -0.05, 4, [0.05, 0, -x * 0.5]);
        mesh(head, new THREE.CircleGeometry(0.065, 5), M.eyes, x * 0.8, 0.37, 0.61);
      }
      batch(head); heads.push({ head, side });
    }
    const tail = new THREE.Group(); tail.position.set(0.2, 1.45, -1.3); dog.add(tail);
    const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.8, 0.4, -0.8), new THREE.Vector3(1.35, 1.3, -0.6), new THREE.Vector3(1.05, 1.8, 0), new THREE.Vector3(0.65, 1.55, 0.25)]);
    mesh(tail, new THREE.TubeGeometry(tailCurve, 12, 0.12, 4, false), M.dogEdge);
    stone(tail, 0.21, M.blackDog, 0.65, 1.55, 0.3, [1.25, 0.7, 1]);
    batch(tail);
    animations.push((time) => {
      torso.scale.y = 0.85 + Math.sin(time * 1.7) * 0.026;
      heads.forEach(({ head, side }) => { head.rotation.y = side * 0.24 + Math.sin(time * 0.51 + side * 1.8) * 0.11; head.rotation.x = Math.sin(time * 0.72 + side * 2) * 0.045; });
      tail.rotation.z = Math.sin(time * 0.62) * 0.075;
    });
  });

  addRegion('judgement', (s, a) => {
    const floor = steps(s, 11.8, 7.3, 3);
    for (const x of [-5.0, -2.5, 2.5, 5.0]) column(s, x, -2.65, floor, 4.05, 0.29);
    box(s, 11.1, 0.4, 0.72, M.bone, 0, floor + 4.16, -2.65);
    box(s, 11.3, 0.14, 0.9, M.light, 0, floor + 4.43, -2.65);
    for (const [index, x] of [-3.6, 0, 3.6].entries()) {
      const rise = index === 1 ? 0.33 : 0;
      box(s, 2.35, 0.32 + rise, 2.7, M.stone, x, floor + (0.32 + rise) / 2, -0.25);
      box(s, 1.7, 0.24, 1.6, M.shade, x, floor + 0.82 + rise, -0.45);
      box(s, 1.7, 2.6, 0.28, M.dark, x, floor + 1.7 + rise, -1.18);
      for (const side of [-1, 1]) { box(s, 0.18, 1.38, 1.55, M.stone, x + side * 0.86, floor + 1.05 + rise, -0.45); box(s, 0.27, 0.16, 1.75, M.bone, x + side * 0.86, floor + 1.75 + rise, -0.45); }
      cylinder(s, 0.39, 0.72, 1.55, index === 1 ? M.bone : M.stone, x, floor + 1.58 + rise, -0.33, 7);
      box(s, 1.05, 0.35, 0.98, M.bone, x, floor + 0.75 + rise, 0.22);
      stone(s, 0.33, M.face, x, floor + 2.55 + rise, -0.22, [0.9, 1.15, 0.92]);
      cylinder(s, 0.22, 0.02, 0.5, M.pale, x, floor + 2.26 + rise, 0.02, 5, [0.15, 0, 0]);
      cylinder(s, 0.34, 0.34, 0.065, M.shade, x, floor + 2.74 + rise, -0.2, 10);
      if (index === 1) {
        cylinder(s, 0.045, 0.05, 2.7, M.woodEdge, x + 0.72, floor + 1.65 + rise, 0.6, 5);
        stone(s, 0.14, M.bone, x + 0.72, floor + 3.06 + rise, 0.6);
      } else if (index === 0) {
        cylinder(s, 0.1, 0.1, 0.9, M.light, x, floor + 1.25 + rise, 0.55, 6, [0, 0, Math.PI / 2]);
        box(s, 0.6, 0.1, 0.55, M.pale, x, floor + 1.25 + rise, 0.55, [0.15, 0, 0]);
      } else box(s, 0.7, 0.1, 0.6, M.dark, x, floor + 1.27 + rise, 0.59, [-0.2, 0, 0]);
    }
    torch(s, a, -5.2, floor, 2.65, 1.3); torch(s, a, 5.2, floor, 2.65, 3.6);
    // The branching paths belong to the designed navigation; no visitor is
    // assigned a moral score or sent to a destination as a punishment.
    for (const x of [-2.3, 0, 2.3]) box(s, 0.55, 0.07, 1.1, M.pale, x, 0.08, 4.2);
  });

  function flower(parent, x, z, base, scale = 1) {
    cylinder(parent, 0.035, 0.045, 0.6 * scale, M.shade, x, base + 0.3 * scale, z, 4);
    const bloom = new THREE.Shape();
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6, radius = (i % 2 ? 0.09 : 0.28) * scale;
      if (i) bloom.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else bloom.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    bloom.closePath();
    const geometry = new THREE.ShapeGeometry(bloom); geometry.rotateX(-Math.PI / 2);
    mesh(parent, geometry, M.pale, x, base + 0.65 * scale, z);
  }
  addRegion('asphodel', (s) => {
    const field = cylinder(s, 6.8, 7.3, 0.13, M.paleGround, 0, 0.07, 0, 18); field.scale.z = 0.73;
    for (let i = 0; i < 38; i++) {
      const angle = i * 2.399, radius = 1.0 + Math.sqrt(i / 38) * 5.4;
      flower(s, Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7, 0.2, 0.7 + random() * 0.5);
    }
    for (let i = 0; i < 6; i++) stone(s, 0.45, M.stone, -5.5 + i * 2.2, 0.17, -3.9, [1.7, 0.5, 1]);
  });
  addRegion('palace', (s) => {
    stone(s, 5.3, M.rock, 0, -1.25, 0, [1.3, 0.6, 1.0]);
    steps(s, 10.2, 7.0, 3);
    box(s, 7.7, 3.7, 4.6, M.dark, 0, 2.5, -0.35);
    for (const x of [-3.2, -1.08, 1.08, 3.2]) column(s, x, 2.15, 0.65, 4.5, 0.33);
    box(s, 8.3, 0.5, 5.5, M.shade, 0, 5.2, 0);
    const roofShape = new THREE.Shape(); roofShape.moveTo(-4.4, 0); roofShape.lineTo(4.4, 0); roofShape.lineTo(0, 1.45); roofShape.closePath();
    const roofGeometry = new THREE.ExtrudeGeometry(roofShape, { depth: 5.8, bevelEnabled: false }); roofGeometry.translate(0, 0, -2.9);
    mesh(s, roofGeometry, M.rock, 0, 5.45, 0);
    box(s, 1.6, 3.0, 0.1, M.void, 0, 2.15, 2.04);
    for (let i = 0; i < 7; i++) box(s, 3.1, 0.18, 0.53, M.shade, 0, 0.05 - i * 0.36, 3.6 + i * 0.45);
  });
  addRegion('tartarus', (s) => {
    const bottom = cylinder(s, 4.9, 4.9, 0.08, M.void, 0, -2.16, 0, 20); bottom.castShadow = false; bottom.renderOrder = -2;
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2, radius = 6.8;
      stone(s, 0.9, i % 3 ? M.rock : M.shade, Math.cos(a) * radius, 4.5, Math.sin(a) * radius * 0.88, [1.25, 0.7, 0.8]);
      if (i % 2 === 0) {
        const crack = box(s, 0.10, 3.6, 0.13, M.ember, Math.cos(a) * 5.8, 0.8, Math.sin(a) * 5.8 * 0.88, [0.18 * Math.cos(a), 0, -0.18 * Math.sin(a)]); crack.castShadow = false;
      }
    }
    for (const side of [-1, 1]) box(s, 0.7, 3.1, 0.65, M.woodEdge, -4.8, 4.75, side * 1.9);
    box(s, 0.8, 0.45, 4.6, M.stone, -4.8, 6.4, 0);
    for (let z = -1.5; z <= 1.5; z += 0.6) box(s, 0.13, 2.8, 0.12, M.woodEdge, -4.8, 4.9, z);
  });
  addRegion('elysium', (s) => {
    const field = cylinder(s, 6.3, 7.3, 0.75, M.paleGround, 0, -0.1, 0, 18); field.scale.z = 0.82;
    const clearing = cylinder(s, 4.9, 5.3, 0.12, M.stone, 0, 0.33, 0, 18); clearing.scale.z = 0.8;
    for (const [x, z] of [[-4.3, -1.9], [3.7, -2.9], [4.3, 1.8], [-3.7, 2.4]]) {
      cylinder(s, 0.15, 0.29, 2.0, M.shade, x, 1.25, z, 5);
      stone(s, 1.1, M.leaf, x, 2.75, z, [1.35, 0.8, 1.1]);
      stone(s, 0.75, M.pale, x + 0.45, 3.05, z - 0.2, [1.2, 0.7, 1.2]);
    }
    for (let i = 0; i < 12; i++) flower(s, Math.cos(i * 2.4) * (1.5 + i * 0.23), Math.sin(i * 2.4) * (1.3 + i * 0.19), 0.45, 0.7);
    const pool = cylinder(s, 1.7, 1.8, 0.05, M.waterEdge, -0.3, 0.44, 0.3, 16); pool.scale.z = 0.65;
  });
  addRegion('night-house', (s) => {
    for (const [x, z, scale] of [[-3, -0.8, 1.1], [3, -1.2, 1.25], [0, -3.2, 1.25]]) stone(s, 2.6, M.dark, x, 2.1, z, [0.95, scale * 1.6, 1.2]);
    stone(s, 3.1, M.rock, 0, 5.4, -1.2, [1.8, 0.65, 0.9]);
    for (const x of [-1.35, 1.35]) box(s, 1.65, 3.8, 0.08, M.void, x, 1.9, 0.05);
    for (let i = 0; i < 9; i++) stone(s, 0.11, M.pale, -3.4 + i * 0.85, 4.65 + Math.sin(i * 1.6) * 0.4, 1.0, [0.8, 1.6, 0.8]);
  });

  // Sparse rock spines and pale poplars shape the world edge without disguising
  // the future regions as already complete towns.
  const horizon = new THREE.Group(); world.add(horizon);
  for (let i = 0; i < 11; i++) {
    const x = -31 + i * 6.2, z = -29 + Math.sin(i * 1.7) * 1.4;
    if (Math.abs(x - 5) < 7 || Math.abs(x - 27) < 6 || Math.abs(x + 25) < 6) continue;
    stone(horizon, 1.4 + random(), M.rock, x, 1.5, z, [1.1, 1.5 + random(), 0.85]);
  }
  for (const [x, z, size] of [[-29, 1, 0.7], [-26, -3, 0.62], [-20, 1, 0.68], [16, -18, 0.58], [32, -13, 0.7]]) poplar(horizon, x, z, size, 0.45);
  batch(horizon); occluders.push(horizon);

  const selectMaterial = mat(PALETTE.red, { transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }, true);
  const hoverMaterial = mat(PALETTE.bone, { transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }, true);
  const selectedRing = mesh(scene, new THREE.RingGeometry(0.97, 1.0, 48), selectMaterial, 0, 0.7, 0, [-Math.PI / 2, 0, 0]);
  const hoverRing = mesh(scene, new THREE.RingGeometry(0.985, 1.0, 40), hoverMaterial, 0, 0.69, 0, [-Math.PI / 2, 0, 0]);
  selectedRing.visible = hoverRing.visible = false; selectedRing.castShadow = hoverRing.castShadow = false;
  if (!webgl) vectorMotion = createVectorMotionLayer({ scene, camera, canvas, roots: motionRoots, occluders });

  function ringAt(ring, id) {
    const entry = REGIONS[id]; ring.visible = Boolean(entry);
    if (!entry) return;
    const y = id === 'acheron' ? waterY + 0.08 : id === 'tartarus' ? 0.57 : entry.y + 0.16;
    ring.position.set(entry.x, y, entry.z); ring.scale.setScalar(entry.radius);
  }
  function select(id) { selected = REGIONS[id] ? id : null; ringAt(selectedRing, selected); hoverRing.visible = Boolean(hovered) && hovered !== selected; invalidate(); }
  const projection = new THREE.Vector3();
  function emitLabels() {
    if (!onLabels || destroyed) return;
    camera.updateMatrixWorld();
    const labels = Object.entries(REGIONS).map(([id, region]) => {
      projection.set(region.x, region.height, region.z).project(camera);
      return { id, x: (projection.x * 0.5 + 0.5) * width, y: (-projection.y * 0.5 + 0.5) * height, visible: (!focused || id === focused) && projection.z > -1 && projection.z < 1 && Math.abs(projection.x) < 1.02 && Math.abs(projection.y) < 1.02 };
    });
    if (compactLabels.matches && !focused) {
      const placed = [], offsets = [[0, 0]];
      for (const distance of [24, 46, 68]) for (const [x, y] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) offsets.push([x * distance, y * distance]);
      for (const label of labels) {
        if (!label.visible) continue;
        for (const [dx, dy] of offsets) {
          const x = label.x + dx, y = label.y + dy;
          if (x < 24 || x > width - 24 || y < 24 || y > height - 24 || placed.some((other) => Math.abs(x - other.x) < 46 && Math.abs(y - other.y) < 46)) continue;
          label.x = x; label.y = y; break;
        }
        placed.push(label);
      }
    }
    onLabels(labels);
  }
  function setOverviewPose() { controls.target.copy(overviewTarget); camera.position.copy(overviewTarget).add(mobile.matches ? mobileOffset : overviewOffset); camera.zoom = 1; }
  function focus(id) {
    const region = REGIONS[id]; if (!region) { resetCamera(); return; }
    focused = id; select(id);
    controls.target.set(region.x, id === 'tartarus' ? -1.0 : region.y + 1.3, region.z);
    camera.position.copy(controls.target).add(mobile.matches ? mobileOffset : overviewOffset);
    camera.zoom = THREE.MathUtils.clamp((camera.right - camera.left) / region.span, 1, controls.maxZoom);
    camera.updateProjectionMatrix(); controls.update(); emitLabels(); invalidate(); onViewChange?.(id);
  }
  function resetCamera() {
    focused = null; setOverviewPose(); camera.updateProjectionMatrix(); controls.update(); emitLabels(); invalidate(); onViewChange?.(null);
  }
  function zoom(delta) {
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * (delta > 0 ? 1.18 : 1 / 1.18), controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix(); emitLabels(); invalidate();
  }
  function resize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect(); width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    const aspect = width / height, mode = mobile.matches ? 'mobile' : 'desktop';
    // Keep the same base frustum in both modes. Region framing is zoom-only,
    // so a panel resize cannot crop the overview when focus is later cleared.
    const vertical = Math.max(67, 91 / aspect);
    camera.left = -vertical * aspect / 2; camera.right = vertical * aspect / 2; camera.top = vertical / 2; camera.bottom = -vertical / 2;
    if (mode !== framingMode && !focused) setOverviewPose();
    framingMode = mode;
    if (focused) camera.zoom = THREE.MathUtils.clamp((camera.right - camera.left) / REGIONS[focused].span, 1, controls.maxZoom);
    camera.updateProjectionMatrix(); controls.update(); renderer.setSize(width, height, false); vectorMotion?.setSize(width, height);
    if (fallbackElement) { fallbackElement.style.width = width + 'px'; fallbackElement.style.height = height + 'px'; }
    emitLabels(); invalidate();
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas); resize();

  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), pointers = new Set();
  let down = null, dragging = false;
  function pick(event) {
    const rect = canvas.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera); return raycaster.intersectObjects(hitTargets, false)[0]?.object.userData.id || null;
  }
  function hover(id) {
    if (hovered === id) return;
    hovered = id; ringAt(hoverRing, id); hoverRing.visible = Boolean(id) && id !== selected;
    canvas.style.cursor = id ? 'pointer' : dragging ? 'grabbing' : 'grab'; onHover?.(id); invalidate();
  }
  function pointerDown(event) {
    pointers.add(event.pointerId); if (event.button !== 0 || pointers.size > 1) { down = null; dragging = true; return; }
    down = { x: event.clientX, y: event.clientY, id: event.pointerId }; dragging = false;
  }
  function pointerMove(event) {
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) >= 7) { dragging = true; hover(null); canvas.style.cursor = 'grabbing'; }
    if (!dragging && event.pointerType !== 'touch') hover(pick(event));
  }
  function pointerUp(event) {
    const click = down && down.id === event.pointerId && !dragging && pointers.size === 1 && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 7;
    pointers.delete(event.pointerId); if (click) { const id = pick(event); if (id) { select(id); onSelect?.(id); } }
    down = null; if (!pointers.size) dragging = false; canvas.style.cursor = hovered ? 'pointer' : 'grab';
  }
  function pointerCancel(event) { pointers.delete(event.pointerId); down = null; dragging = false; }
  function pointerLeave() { if (!dragging) hover(null); }
  const pointerHandlers = { pointerdown: pointerDown, pointermove: pointerMove, pointerup: pointerUp, pointercancel: pointerCancel, pointerleave: pointerLeave };
  Object.entries(pointerHandlers).forEach(([event, handler]) => canvas.addEventListener(event, handler));
  canvas.style.touchAction = 'none'; canvas.style.cursor = 'grab';

  function getInfo() {
    return { renderer: webgl ? 'webgl' : 'svg', webgl, revision: THREE.REVISION, regions: 9, detailedRegions: 4, souls: 12, focused, motion: motionActive(), reducedMotion: reducedMotion.matches, staticPose: !motionActive(), renderMilliseconds: Math.round(renderMilliseconds), triangles: webgl ? renderer.info.render.triangles : renderer.info.render.faces, vectorMotion: vectorMotion?.getInfo() };
  }
  function animate(now) {
    frame = 0; if (destroyed || paused || document.hidden) return;
    updatingFrame = true; controls.update();
    const x = THREE.MathUtils.clamp(controls.target.x, -38, 38), z = THREE.MathUtils.clamp(controls.target.z, -34, 33);
    camera.position.x += x - controls.target.x; camera.position.z += z - controls.target.z;
    controls.target.x = x; controls.target.z = z; camera.lookAt(controls.target);
    const moving = motionActive(), staticDue = dirty || !ready;
    if (!webgl && ((staticDue && now - lastStaticFrame < 80) || (!staticDue && moving && now - lastMovingFrame < 1000 / 15))) { updatingFrame = false; frame = requestAnimationFrame(animate); return; }
    if (!staticDue && !moving) { updatingFrame = false; lastTick = null; return; }
    if (moving && lastTick !== null) elapsed += Math.min(0.15, Math.max(0, (now - lastTick) / 1000));
    lastTick = moving ? now : null; animations.forEach((update) => update(elapsed));
    const started = performance.now();
    try {
      if (webgl) renderer.render(scene, camera);
      else {
        if (staticDue) {
          const visibility = motionRoots.map((root) => root.visible); motionRoots.forEach((root) => { root.visible = false; });
          try { renderer.render(scene, camera); } finally { motionRoots.forEach((root, index) => { root.visible = visibility[index]; }); }
          lastStaticFrame = now;
        }
        vectorMotion.render();
      }
    } catch (error) { updatingFrame = false; paused = true; onError?.(error); return; }
    renderMilliseconds = performance.now() - started; lastMovingFrame = now; dirty = false;
    if (staticDue || !ready) emitLabels();
    if (!ready) { ready = true; onReady?.(getInfo()); }
    updatingFrame = false; if (moving || dirty) frame = requestAnimationFrame(animate);
  }
  function start() { if (!destroyed && !paused && !document.hidden && !frame) frame = requestAnimationFrame(animate); }
  function setPaused(value) { paused = Boolean(value); lastTick = null; if (paused && frame) { cancelAnimationFrame(frame); frame = 0; } else start(); }
  function refreshMotion() { const enabled = motionActive(); controls.enableDamping = webgl && enabled; lastTick = null; canvas.dataset.motion = enabled ? 'playing' : 'paused'; onMotionChange?.(enabled); invalidate(); }
  function setMotion(value) { motionOverride = typeof value === 'boolean' ? value : null; refreshMotion(); }
  function visibilityChange() { lastTick = null; if (document.hidden) { if (frame) cancelAnimationFrame(frame); frame = 0; } else start(); }
  function contextLost(event) { event.preventDefault(); setPaused(true); onError?.(new Error('The graphics context was interrupted. The codex and destinations remain available.')); }
  reducedMotion.addEventListener('change', refreshMotion); document.addEventListener('visibilitychange', visibilityChange);
  if (webgl) canvas.addEventListener('webglcontextlost', contextLost);
  initialized = true; refreshMotion(); start();

  function destroy() {
    if (destroyed) return;
    destroyed = true; if (frame) cancelAnimationFrame(frame);
    controls.removeEventListener('change', invalidate); controls.dispose(); resizeObserver.disconnect();
    reducedMotion.removeEventListener('change', refreshMotion); document.removeEventListener('visibilitychange', visibilityChange);
    canvas.removeEventListener('webglcontextlost', contextLost);
    Object.entries(pointerHandlers).forEach(([event, handler]) => canvas.removeEventListener(event, handler)); vectorMotion?.destroy();
    const disposedGeometries = new Set(), disposedMaterials = new Set();
    scene.traverse((object) => {
      if (object.geometry && !disposedGeometries.has(object.geometry)) { object.geometry.dispose(); disposedGeometries.add(object.geometry); }
      for (const material of Array.isArray(object.material) ? object.material : object.material ? [object.material] : []) if (!disposedMaterials.has(material)) { material.dispose(); disposedMaterials.add(material); }
    });
    materials.forEach((material) => { if (!disposedMaterials.has(material)) material.dispose(); }); renderer.dispose?.(); fallbackElement?.remove();
    delete canvas.dataset.renderer; delete canvas.dataset.motion;
  }
  return { select, focus, resetCamera, zoom, setMotion, setPaused, destroy, getInfo };
}
