import * as THREE from 'three';
import { worldShadowSettings } from './world-shadow.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGRenderer } from 'three/addons/renderers/SVGRenderer.js';
import { createVectorMotionLayer } from './vector-motion.js';
import { WORLD_CAMERA, fitWorldOverview, worldCameraFov, worldFogRange } from './world-camera.js';
import { createWorldFlight, sampleWorldFlight } from './world-flight.js';

import { REGIONS, WORLD_BOUNDS, WORLD_METRICS, RIVER, riverCenterZ, PROCESSION_ROUTES, CROWD_DISTRICTS } from './world-layout.js';
import { createUnderworldPopulation } from './underworld-population.js';
import { createLivingClock, ambientSeconds, ferryPose, ferryTransferTimeline, ferryTransferSample, ferryFarEgressTimeline, ferryFarEgressSample, ferryNearApproachTimeline, ferryNearApproachSample, ferryPassengerSamples } from './living-clock.js';
import { createLivingCreatures } from './living-creatures.js';
import { createSovereignArchitecture } from './underworld-architecture.js';
import { createMythScenes } from './myth-scenes.js';
import { fitPersephoneShot, fitAuthoredMythShot, fitOrpheusShot, fitSisyphusShot, largestHudFreeRect, regionHudFrame } from './myth-framing.js';
import { WORLD_PORTALS, getPassage, samplePassage, passageOverview, passageSurfaceView } from './world-passages.js';
import { createPassageEnvironments } from './passage-environments.js';
import { createPassageState } from './passage-state.js';
import { createShadesLandscape } from './shades-landscape.js';
import { createShadesWaters } from './shades-waters.js';
import { createDepthsEnvironments } from './depths-environments.js';
import { createBlessedEnvironments } from './blessed-environments.js';
import { createPunishmentLandscapes } from './punishment-landscapes.js';
import { createMemoryEnvironments } from './memory-environments.js';
import { createBoundaryEnvironments } from './boundary-environments.js';
import { PHASE_FOUR_REGIONS } from './phase-four-layout.js';
import { PHASE_FIVE_REGIONS } from './phase-five-layout.js';
import { createRoyalExpansionEnvironments } from './royal-expansion-environments.js';
import { createStoryExpansionEnvironments } from './story-expansion-environments.js';
import { WORLD_LANDFORMS, PALACE_TERRACE, BLESSED_TERRACE, ACHERON_CENTRELINE, ACHERON_EXTENT, acheronHalfWidth, acheronSurfaceY } from './world-geography.js';
import { createWorldRelief } from './world-relief.js';
import { createRegionalDetails } from './regional-detail.js';
import { regionExploration, regionView } from './region-explorations.js';
import { MYTH_EPISODES, MYTH_LAYOUTS, mythEpisode } from './myth-episodes.js';
import { WORLD_PLACES } from './world-plan.js';
import { pickWorldTarget } from './world-picking.js';
import { regionLandmarkVisible } from './region-landmark-visibility.js';
import { desktopRegionHudEnabled, fitDesktopRegionEnvelope } from './desktop-region-hud.mjs';

// An expansive spatial interpretation; phase status remains owned by world-plan.
const PALETTE = { red: '#EF4B32', dark: '#131211', charcoal: '#292723', bone: '#E6D9C7', ink: '#F2EDE5' };
const LOCAL_PLACE_IDS = new Set(WORLD_PLACES.filter(place=>place.local).map(place=>place.id));

export function createUnderworldScene({ canvas, onSelect, onHover, onReady, onError, onLabels, motion, onMotionChange, onViewChange, onCameraChange, onMythNarrativeChange, onPassageChange } = {}) {
  if (!canvas?.parentNode) throw new Error('An attached canvas is required for the underworld.');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 900px)');
  const compactLabels = window.matchMedia('(max-width: 1100px)');
  let motionOverride = typeof motion === 'boolean' ? motion : null;
  const motionActive = () => motionOverride ?? !reducedMotion.matches;
  let renderer, fallbackElement = null, vectorMotion = null, webgl = true;
  let width = 1, height = 1, frame = 0, destroyed = false, initialized = false, ready = false, paused = false;
  let dirty = true, updatingFrame = false, lastStaticFrame = -Infinity, lastMovingFrame = -Infinity, lastTick = null, elapsed = 1.5;
  let selected = null, focused = null, hovered = null, framingMode = null, renderMilliseconds = 0, navigationMode = 'pan', cameraView = 'arrival';
  const livingClock = createLivingClock();
  let livingStamp = livingClock.read(false);
  let mythView = null, regionViewIndex = null;
  let lastNarrativeNotice = -Infinity, lastNarrativeKey = '';
  const passageState = createPassageState();
  let lastPassageNotice = -Infinity;
  let passageReturnPose = null;
  let cameraChangePending = true, userNavigating = false;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, mobile.matches ? 1.25 : 1.5);
  const materials = new Set(), motionRoots = [], occluders = [], hitTargets = [], animations = [];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.dark);
  scene.fog = new THREE.Fog(PALETTE.dark, WORLD_CAMERA.fogNear, WORLD_CAMERA.fogFar);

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
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  if (webgl) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }

  const camera = new THREE.PerspectiveCamera(WORLD_CAMERA.desktopFov, 1, 0.2, WORLD_CAMERA.far);
  const overviewTarget = new THREE.Vector3(-47, 1, -39);
  const arrivalTarget = new THREE.Vector3(15, 27, -87);
  const arrivalOffset = new THREE.Vector3(151, 112, 224);
  const overviewOffset = new THREE.Vector3(290, 365, 520);
  const mobileOffset = new THREE.Vector3(225, 540, 685);
  camera.position.copy(overviewTarget).add(overviewOffset); camera.lookAt(overviewTarget);
  const fittedOverviewPosition = camera.position.clone();
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(overviewTarget); controls.enableDamping = webgl && motionActive(); controls.dampingFactor = 0.09;
  controls.screenSpacePanning = false; controls.minPolarAngle = Math.PI * 0.13; controls.maxPolarAngle = Math.PI * 0.43;
  controls.minDistance = 12; controls.maxDistance = WORLD_CAMERA.maxDistance; controls.rotateSpeed = 0.42; controls.panSpeed = 0.88;
  controls.zoomSpeed = 0.9; controls.enableRotate = false;
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
  const interactionTarget = controls.target.clone();
  function invalidate() { dirty = true; cameraChangePending = true; if (initialized && !updatingFrame) start(); }
  function controlsChanged() {
    if (userNavigating && !cameraFlight &&
        (Math.abs(controls.target.x - interactionTarget.x) > 0.00001 || Math.abs(controls.target.z - interactionTarget.z) > 0.00001)) clearFocusForPan();
    interactionTarget.copy(controls.target);
    invalidate();
  }
  controls.addEventListener('change', controlsChanged);

  scene.add(new THREE.HemisphereLight('#c9c6b5', '#11140f', 1.1));
  const sun = new THREE.DirectionalLight(PALETTE.ink, webgl ? 2.25 : 0.72);
  sun.position.set(-140, 255, 165); sun.castShadow = webgl;
  sun.shadow.mapSize.set(mobile.matches ? 1024 : 2048, mobile.matches ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -255, right: 255, top: 255, bottom: -255, near: 1, far: 850 });
  sun.shadow.camera.updateProjectionMatrix();
  Object.assign(sun.shadow,worldShadowSettings({
    mapSize:sun.shadow.mapSize.x,
    cameraSpan:sun.shadow.camera.right-sun.shadow.camera.left,
    depthRange:sun.shadow.camera.far-sun.shadow.camera.near,
    lightDirection:sun.position.clone().sub(sun.target.position).toArray(),
  }));
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#bea77b', webgl ? 1.1 : 0.3); rim.position.set(175, 190, -245); scene.add(rim);
  if (!webgl) scene.add(new THREE.AmbientLight('#858a7b',0.52));

  function mat(color, extra = {}, basic = false) {
    const result = basic ? new THREE.MeshBasicMaterial({ color, ...extra }) : new THREE.MeshStandardMaterial({ color, roughness: 0.94, flatShading: true, ...extra });
    materials.add(result); return result;
  }
  const M = {
    bone: mat(PALETTE.bone), light: mat(PALETTE.ink), stone: mat('#aaa895'), shade: mat('#666a5f'),
    dark: mat(PALETTE.charcoal), night: mat(PALETTE.dark), rock: mat('#35392f'), ground: mat('#292c25'),
    paleGround: mat('#6d7464'), ash: mat('#4d5145'), pale: mat('#c8c2ab'), wood: mat('#3c382f'),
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
      if (!object.isMesh || object.userData.dynamic || object.userData.preserveRenderOrder || Array.isArray(object.material)) return;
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
  const waterY = RIVER.waterY;
  const riverZ = riverCenterZ;

  function polygon(points, holes = []) {
    const shape = new THREE.Shape(); points.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    for (const points of holes) { const hole = new THREE.Path(); points.forEach(([x, z], i) => i ? hole.lineTo(x, -z) : hole.moveTo(x, -z)); hole.closePath(); shape.holes.push(hole); }
    return shape;
  }
  function wallGeometry(points, top, bottom, reverse = false, topScale = 1, bottomScale = .99) {
    const positions = [];
    points.forEach(([x, z], i) => {
      const [nx, nz] = points[(i + 1) % points.length];
      const a = [x * topScale, top, z * topScale], b = [nx * topScale, top, nz * topScale], c = [x * bottomScale, bottom, z * bottomScale], d = [nx * bottomScale, bottom, nz * bottomScale];
      positions.push(...a, ...(reverse ? c : b), ...(reverse ? b : c), ...b, ...(reverse ? c : d), ...(reverse ? d : c));
    });
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals(); return geometry;
  }
  function land(points, y, bottom, topMaterial, holes = [], holeBottom = -68.6, waterline = null) {
    const geometry = new THREE.ShapeGeometry(polygon(points, holes)); geometry.rotateX(-Math.PI / 2);
    const top = mesh(world, geometry, topMaterial, 0, y, 0); top.renderOrder = -4;
    const sideMaterial = mat('#34312c', { side: THREE.DoubleSide });
    const sideMeshes = [];
    if (waterline && waterline.y > bottom && waterline.y < y) {
      // Interpolate the original full-height slope once. Shrinking each half
      // independently would create a ledge and move the exposed coastline.
      const splitScale = 1 - .01 * (y - waterline.y) / (y - bottom);
      const upper = mesh(world, wallGeometry(points, y, waterline.y, false, 1, splitScale), sideMaterial);
      upper.renderOrder = waterline.upperOrder;
      const submerged = mesh(world, wallGeometry(points, waterline.y, bottom, false, splitScale, .99), sideMaterial);
      submerged.renderOrder = waterline.lowerOrder;
      sideMeshes.push(upper, submerged);
    } else {
      const sides = mesh(world, wallGeometry(points, y, bottom), sideMaterial); sides.renderOrder = -5; sideMeshes.push(sides);
    }
    occluders.push(top, ...sideMeshes);
    // Regional lakes supply their own shallow banks; only the original pit
    // asks this helper for inner walls descending to the Tartarus floor.
    for (const hole of holeBottom === null ? [] : holes) {
      // Hole normals face inward. A double-sided wall would paint the external
      // face of the underground cylinder in SVG's painter renderer.
      const wall = mesh(world, wallGeometry(hole, y, holeBottom, true), mat('#45413b', { side: THREE.FrontSide }));
      // All subsurface faces precede the surface and foreground bedrock. WebGL
      // additionally depth-tests; the SVG renderer needs this explicit ordering.
      wall.renderOrder = -8.2; occluders.push(wall);
    }
  }
  // Unified country footprints are shared with the atlas. Keep the original
  // pit's deep inner wall and the Acherusian shallow lake opening separate.
  for(const landform of WORLD_LANDFORMS)land(landform.outline,landform.top,landform.bottom,M[landform.material],landform.holes,landform.holeBottom,landform.waterline);
  land(PALACE_TERRACE,25,3.4,M.rock);
  land(BLESSED_TERRACE,16,3.4,M.paleGround);

  function riverRibbon(extraWidth, material, dy, order) {
    const positions=[],indices=[];
    ACHERON_CENTRELINE.forEach(([x,y,z],i)=>{
      const half=acheronHalfWidth(x)+extraWidth;
      positions.push(x,y+dy,z-half,x,y+dy,z+half);
      if(i<ACHERON_CENTRELINE.length-1){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
    });
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const object=mesh(world,geometry,material);object.renderOrder=order;object.castShadow=false;
  }
  riverRibbon(.9,M.waterEdge,-.04,-7);
  riverRibbon(0,M.water,0,-6);
  // The eastern end enters from an elevated fissure; the western mouth
  // descends to the open-water level instead of terminating mid-country.
  const [ex,ey,ez]=ACHERON_CENTRELINE.at(-1);
  const fall=new THREE.BufferGeometry();fall.setAttribute('position',new THREE.Float32BufferAttribute([
    ex,ey,ez-3.4,ex+4,8,ez-2,ex,ey,ez+3.4,
    ex,ey,ez+3.4,ex+4,8,ez-2,ex+4,8,ez+2
  ],3));fall.computeVertexNormals();const waterfall=mesh(world,fall,M.water);waterfall.name='acheron-headwater-fall';waterfall.renderOrder=-3.6;waterfall.castShadow=false;
  for(const side of [-1,1])stone(world,6,M.rock,ex+4,3,ez+side*6,[1,1.6,1.1]);
  stone(world,5,M.rock,ex+6,9,ez,[1.05,1.1,1.8]);
  const background = mesh(scene, new THREE.PlaneGeometry(2400, 2400), mat('#171613', {}, true), 0, -104, 0, [-Math.PI / 2, 0, 0]); background.renderOrder = -9;

  const staticTerrain = new THREE.Group(); world.add(staticTerrain);
  for (let i = 0; i < 100; i++) {
    const x = -233 + i * 4.7, side = i % 2 ? 1 : -1;
    if (side > 0 && x > -40) continue;
    const radius = 0.6 + random() * 2;
    const object = stone(staticTerrain, radius, i % 3 ? M.rock : M.shade, x, 0.3, riverZ(x) + side * (16.2 + random() * 1.3), [1.6, 1.1, 1.0]);
    object.rotation.y = random() * Math.PI;
  }
  // Replace overlapping entrance paving with continuous, grounded approaches.
  // The solid stair itself owns the intervening walking surface.
  function thresholdRoadVertices(entry, dock) {
    const front = entry.z + (2.6 + .65 / 2) * entry.scale;
    const rear = entry.z + (2.6 - 4 * .65 - .65 / 2) * entry.scale;
    const low = entry.y + .15 * entry.scale;
    const high = entry.y + (.15 + 4 * .09) * entry.scale;
    const bottom = entry.y - .01, half = 7.4 / 2;
    // Enter the near landing through the bay between the portico columns.
    // Use the stone shore threshold's outer face, not the raised timber deck.
    const dockX = dock.x - 13 - 1.4, dockZ = dock.z + 16 + 3.8 + .6;
    const dockTop = dock.y + 1.9 - .08 + .15;
    const runs = [
      [[entry.x, .68, 117], [entry.x, low, front]],
      [[entry.x, high, rear], [-128, .73, 91], [-110, .73, dockZ + 5.6], [dockX, .73, dockZ + 5.6], [dockX, dockTop, dockZ]]
    ];
    const vertices = [];
    const tri = (a, b, c) => vertices.push(...a, ...b, ...c);
    for (const points of runs) {
      const sections = points.map((p, i) => {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
        // At the stair seam the cross-section must be parallel to its edge.
        const stairSeam = p[2] === front || p[2] === rear;
        const dx = stairSeam ? 0 : b[0] - a[0], dz = b[2] - a[2];
        const width = i >= 3 ? .9 : half;
        const length = Math.hypot(dx, dz), ox = dz / length * width, oz = -dx / length * width;
        const left = [p[0] + ox, p[1], p[2] + oz], right = [p[0] - ox, p[1], p[2] - oz];
        return {left, right, floorLeft: [left[0], bottom, left[2]], floorRight: [right[0], bottom, right[2]]};
      });
      for (let i = 1; i < sections.length; i++) {
        const a = sections[i - 1], b = sections[i];
        tri(a.left, a.right, b.left); tri(a.right, b.right, b.left);
        tri(a.left, b.left, a.floorLeft); tri(b.left, b.floorLeft, a.floorLeft);
        tri(a.right, a.floorRight, b.right); tri(b.right, a.floorRight, b.floorRight);
      }
      // Close exposed ends only: stair and dock threshold faces close the seams.
      if (points[0][2] !== rear) {
        const a = sections[0];
        tri(a.left, a.floorLeft, a.right); tri(a.right, a.floorLeft, a.floorRight);
      }
      if (points.at(-1)[2] !== front && points.at(-1)[2] !== dockZ) {
        const b = sections.at(-1);
        tri(b.left, b.right, b.floorLeft); tri(b.right, b.floorRight, b.floorLeft);
      }
    }
    return vertices;
  }
  // Solid mainland roads use one continuous deck and grounded sides.
  // Keep the original spline, width and visible top; dashed trail markers
  // intentionally retain their separate meshes.
  function groundedMainlandRoadVertices(curve, count, pathWidth) {
    const half = pathWidth / 2, bottom = 3.39;
    const sections = Array.from({length: count + 1}, (_, i) => {
      const p = curve.getPoint(i / count), t = curve.getTangent(i / count);
      const length = Math.hypot(t.x, t.z);
      const ox = t.z / length * half, oz = -t.x / length * half;
      const y = p.y + .05;
      const left = [p.x + ox, y, p.z + oz], right = [p.x - ox, y, p.z - oz];
      return {left, right, floorLeft: [left[0], bottom, left[2]], floorRight: [right[0], bottom, right[2]]};
    });
    return groundedRoadSectionVertices(sections);
  }
  // The far-bank landing has an X-aligned outer edge. Use three authored
  // sections instead of turning a full-width spline inside that short seam.
  function northDockRoadVertices(points, pathWidth, shoreWidth) {
    const sections = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const dx = i === 0 ? 0 : b[0] - a[0], dz = i === 0 ? -1 : b[2] - a[2];
      const half = (i === 0 ? shoreWidth : pathWidth) / 2, length = Math.hypot(dx, dz);
      const ox = dz / length * half, oz = -dx / length * half, y = p[1] + .05;
      const left = [p[0] + ox, y, p[2] + oz], right = [p[0] - ox, y, p[2] - oz];
      return {left, right, floorLeft: [left[0], 3.39, left[2]], floorRight: [right[0], 3.39, right[2]]};
    });
    return groundedRoadSectionVertices(sections, false);
  }
  function groundedRoadSectionVertices(sections, closeStart = true) {
    const vertices = [], tri = (a, b, c) => vertices.push(...a, ...b, ...c);
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1], b = sections[i];
      tri(a.left, a.right, b.left); tri(a.right, b.right, b.left);
      tri(a.left, b.left, a.floorLeft); tri(b.left, b.floorLeft, a.floorLeft);
      tri(a.right, a.floorRight, b.right); tri(b.right, a.floorRight, b.floorRight);
    }
    const a = sections[0], b = sections.at(-1);
    if (closeStart) { tri(a.left, a.floorLeft, a.right); tri(a.right, a.floorLeft, a.floorRight); }
    tri(b.left, b.right, b.floorLeft); tri(b.right, b.floorRight, b.floorLeft);
    return vertices;
  }
  // Retain the actual first upward triangle of the far-bank road for the
  // passenger continuation. No second, independently authored road profile.
  let farDockRoadSurface=null;
  function path(points, pathWidth = 4, material = M.stone, dashed = false, shoreWidth = null) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const count = Math.max(8, Math.ceil(curve.getLength() / (dashed ? 5.0 : 3.0)));
    if (!dashed) {
      const geometry = new THREE.BufferGeometry();
      const vertices=shoreWidth === null ? groundedMainlandRoadVertices(curve, count, pathWidth) : northDockRoadVertices(points, pathWidth, shoreWidth);
      if(shoreWidth!==null)farDockRoadSurface=vertices.slice(0,9);
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.computeVertexNormals();
      mesh(staticTerrain, geometry, material);
      return;
    }
    for (let i = 0; i < count; i++) {
      const point = curve.getPoint(i / count), tangent = curve.getTangent(i / count);
      box(staticTerrain, pathWidth, 0.10, dashed ? 1.2 : 3.4, material, point.x, point.y, point.z, [0, Math.atan2(tangent.x, tangent.z), 0]);
    }
  }
  const thresholdRoad = new THREE.BufferGeometry();
  thresholdRoad.setAttribute('position', new THREE.Float32BufferAttribute(thresholdRoadVertices(REGIONS.threshold, REGIONS.acheron), 3));
  thresholdRoad.computeVertexNormals();
  mesh(staticTerrain, thresholdRoad, M.pale);
  // Meet the far dock's actual stone threshold, rather than approaching its side.
  path([[REGIONS.acheron.x + 11, REGIONS.acheron.y + 4.7 - .08 + .15 - .05, REGIONS.acheron.z - 16 - 3.8 - .6], [-63, 3.48, 31], [-38, 3.48, 28]], 8, M.pale, false, 5.6);
  path([[-38, 3.48, 18], [-10, 3.48, 5], [24, 3.48, -3]], 9, M.pale);
  path([[10, 3.48, -17], [-30, 3.48, -23], [-92, 3.48, -48]], 5.2, M.stone, true);
  path([[-105, 3.48, -62], [-116, 3.48, -80], [-127, 16.1, -101]], 5, M.stone, true);
  path([[24, 3.48, -32], [21, 3.48, -48], [20, 3.48, -60]], 8.5, M.stone);
  // The continuous royal stair is built with the acropolis architecture.
  path([[47, 3.48, -10], [68, 3.48, 0], [REGIONS.tartarus.x - REGIONS.tartarus.radius - 3, 3.48, REGIONS.tartarus.z]], 5.8, M.shade, true);
  for (const [from, to, roadWidth] of [[[-116, 3.4, -80], [-127, 16, -101], 8]]) {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to), tangent = end.clone().sub(start);
    const count = Math.ceil(Math.hypot(tangent.x, tangent.z) / 1.8);
    for (let i = 0; i < count; i++) {
      const point = start.clone().lerp(end, (i + 0.5) / count), rise = point.y - 3.4;
      box(staticTerrain, roadWidth, Math.max(0.15, rise), 2, M.rock, point.x, 3.4 + rise / 2, point.z, [0, Math.atan2(tangent.x, tangent.z), 0]);
    }
  }
  path([[67, 3.48, 29], [56, 3.48, 14], [41, 3.48, 0]], 6.2, M.stone);
  createWorldRelief({world,roads:staticTerrain,mesh,box,stone,mat,M,occluders,motionRoots,animations});
  // Repeated paving, stelae, pillars and ruined perimeter architecture create a
  // human scale along long processional avenues without inventing new myths.
  for (let i = 0; i < 14; i++) {
    const x = -27 + i * 4.1, z = 16 - i * 1.45;
    const variation = (i % 3) * 0.25;
    // Keep the capital silhouette; seat the plinth in the mainland and
    // extend each taller shaft upwards rather than floating its capital.
    for (const side of [-1, 1]) {
      box(staticTerrain, 1.4, 0.40, 1.4, M.shade, x, 3.59, z + side * 7);
      cylinder(staticTerrain, 0.33, 0.48, 3.81 + variation, M.stone, x, 5.605 + variation / 2, z + side * 7, 6);
      box(staticTerrain, 1.1, 0.22, 1.1, M.pale, x, 7.61 + variation, z + side * 7);
    }
  }
  for (let i = 0; i < 24; i++) {
    const x = -192 + random() * 112, z = -5 - random() * 87;
    const angle = random() * Math.PI;
    box(staticTerrain, 1.1 + random() * 1.5, 0.5 + random() * 1.4, 0.55, i % 4 ? M.shade : M.stone, x, 3.8, z, [0, angle, (random() - 0.5) * 0.22]);
  }
  batch(staticTerrain); occluders.push(staticTerrain);

  const regionGroups = new Map();
  function addRegion(id, build) {
    const entry = REGIONS[id], group = new THREE.Group(), statics = new THREE.Group(), moving = new THREE.Group();
    group.name = 'underworld-' + id; group.position.set(entry.x, entry.y, entry.z); group.scale.setScalar(entry.scale); world.add(group); group.add(statics, moving);
    build(statics, moving); batch(statics); occluders.push(statics);
    if (moving.children.length) motionRoots.push(moving);
    regionGroups.set(id, { ...entry, group, statics, moving });
    const localRadius = entry.radius / entry.scale, localHeight = Math.max(3, (entry.height - entry.y) / entry.scale);
    const hit = mesh(group, new THREE.CylinderGeometry(localRadius, localRadius, localHeight, 12), mat('#ffffff', { transparent: true, opacity: 0, depthWrite: false, colorWrite: false }, true), 0, localHeight / 2 - 0.2, 0);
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
    // Anchor the base in the bowl while the flame changes height and leans.
    // A centered scale previously opened a visible gap at the shorter poses.
    animations.push((time) => {
      const scale = 0.86 + Math.sin(time * 5.2 + phase) * 0.15;
      const lean = Math.sin(time * 2.8 + phase) * 0.09;
      flame.scale.y = scale; flame.rotation.z = lean;
      const halfHeight = 0.36 * scale;
      flame.position.x = x - halfHeight * Math.sin(lean);
      flame.position.y = y + 1.21 + halfHeight * Math.cos(lean);
    });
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
    // The five arrival treads are solid masonry, not floating slabs.
    // Preserve the tread tops, widths, colours and run; bury the base slightly.
    for (let i = 0; i < 5; i++) {
      const top = 0.15 + i * 0.09, bottom = -0.01;
      box(s, 3.3, top - bottom, 0.65, i % 2 ? M.stone : M.pale, 0, (top + bottom) / 2, 2.6 - i * 0.65);
    }
    // Ground the existing torch stems without changing their flames or phases.
    for (const side of [-1, 1]) {
      box(s, 0.56, 0.13, 0.56, M.stone, side * 2.35, 0.055, 1.1);
    }
    torch(s, a, -2.35, 0.1, 1.1, 0.4); torch(s, a, 2.35, 0.1, 1.1, 2.1);
  });

  // Shore details are part of the crossing region; the river itself remains a
  // broad native ribbon rather than a decorative moat around a single city.
  addRegion('acheron', (s) => {
    for (const [x, z, direction, deck] of [[-13, 16, -1, 1.9], [11, -16, 1, 4.7]]) {
      // Leave a 0.02-unit seam between planks instead of overlapping their coplanar tops.
      for (let i = 0; i < 15; i++) box(s, 5.6, 0.2, 0.66, i % 3 ? M.wood : M.woodEdge, x, deck, z + direction * i * 0.68);
      // The same piles support the deck and the handrails; their lower ends
      // stay fixed while their tops meet the centre of the rail.
      for (const side of [-1, 1]) for (const step of [0, 3, 6, 9]) {
        // Move only the far inner end pile along its existing joist/rail,
        // clearing the deeper low landing without widening the dock corridor.
        const pileRun = direction === 1 && side === -1 && step === 9 ? 8.35 : step;
        cylinder(s, 0.17, 0.24, deck + 3 + 0.85, M.wood, x + side * 2.9, (deck - 3 + 0.85) / 2, z + direction * pileRun, 6);
      }
      for (const side of [-1, 1]) box(s, 0.18, 0.2, 10.4, M.woodEdge, x + side * 2.9, deck + 0.85, z + direction * 4.5);
      box(s, 7.2, 0.45, 4, M.stone, x, deck + 0.02, z - direction * 1.3);
      // Split the 0.345-unit rise from each shore into two walking rises.
      // The stone threshold overlaps the existing landing and embeds in the bank.
      box(s, 5.6, 0.30, 1.2, M.stone, x, deck - 0.08, z - direction * 3.8);
      // Eleven treads halve the walking rise (0.35 -> 0.175). Preserve
      // the old 9.8..13.0 run, end heights, width and stringer envelope.
      for (let i = 0; i < 11; i++) {
        const run = 10.1 + i * 0.26;
        const first = i === 0, last = i === 10;
        const center = first ? 10.02 : last ? 12.78 : run;
        const depth = first || last ? 0.44 : 0.28;
        box(s, 5.2, 0.18, depth, M.wood, x, deck - 0.16 - i * 0.175, z + direction * center);
      }
      // Continuous timber joists carry the planks between piles. Two raked
      // stringers lap into those joists and support all eleven treads.
      // Keep their X envelope inside the previously cleared dock corridor.
      const slope = 0.35 / 0.52, angle = Math.atan(slope);
      const runStart = 9.8, runEnd = 13.0, beamHeight = 0.36;
      const runMid = (runStart + runEnd) / 2;
      const topMid = deck - 0.28 - slope * (runMid - 10.1);
      for (const side of [-1, 1]) {
        box(s, 0.48, 0.30, 10.18, M.wood, x + side * 2.65, deck - 0.23, z + direction * 4.76);
        box(s, 0.36, beamHeight, (runEnd - runStart) / Math.cos(angle), M.wood,
          x + side * 2.35, topMid - beamHeight / 2 * Math.cos(angle),
          z + direction * (runMid - beamHeight / 2 * Math.sin(angle)), [direction * angle, 0, 0]);
      }
      // The far dock is 2.8 units higher than the near dock. Return along
      // its inner edge rather than bridging directly from the high tread.
      // This narrow second flight stays inside the old dock's X envelope;
      // it is a landing only, not a gangway or permission to board.
      if (direction === -1) {
        // Side landing at the final near tread. Keep the old cleared X
        // envelope and a 0.01 drop at the joint instead of coplanar overlap.
        const top=deck-1.83, laneX=x+3, laneZ=z-12.78;
        box(s,1.10,.18,.96,M.woodEdge,laneX,top-.09,laneZ);
        for(const px of [laneX-.30,laneX+.30])for(const dz of [-.27,.27]){
          // Keep the pile head embedded in the landing, below the moving plank.
          const upper=top-.13;
          cylinder(s,.12,.15,upper+3,M.wood,px,(upper-3)/2,laneZ+dz,6);
        }
      }
      if (direction === 1) {
        const top = deck - 1.82, turnZ = z + 13;
        const laneX = x - 3.12, laneWidth = .96;
        const rise = .175, run = .24, count = 14;
        box(s, 2.2, .18, .8, M.woodEdge, x - 2.5, top - .09, turnZ + .4);
        const pile = (px, pz, upper) => cylinder(s,.12,.15,upper+3,M.wood,px,(upper-3)/2,pz,6);
        for (const px of [x-3.3,x-1.7]) pile(px,turnZ+.4,top-.06);
        for(let i=0;i<count;i++){
          box(s,laneWidth,.18,.26,M.wood,laneX,top-rise*(i+1)-.09,turnZ-.11-i*run);
        }
        const endRun=count*run, lowerTop=top-count*rise;
        // Two raked stringers, braced by piles at three points each.
        const returnSlope=rise/run, returnAngle=Math.atan(returnSlope);
        const beamTopAt=u=>top-rise-.14-returnSlope*(u-.11);
        for(const px of [laneX-.24,laneX+.24]){
          box(s,.24,.36,endRun/Math.cos(returnAngle),M.wood,px,
            beamTopAt(endRun/2)-.18*Math.cos(returnAngle),
            turnZ-(endRun/2-.18*Math.sin(returnAngle)),[-returnAngle,0,0]);
          for(const u of [.35,1.8,3.12]) pile(px,turnZ-u,beamTopAt(u)-.10);
          // Support both ends of the longer landing, not just its middle.
          // Recess the pile heads below the hinge sweep; .05 remains embedded.
          pile(px,turnZ-endRun-.18,lowerTop-.13);
          pile(px,turnZ-endRun-.72,lowerTop-.13);
        }
        // A .90-deep working landing provides room for a future hinge.
        // Preserve the original stair seam and finished elevation.
        box(s,laneWidth,.18,.90,M.woodEdge,laneX,lowerTop-.09,turnZ-endRun-.45);
        // Guard the exposed river-facing side of the narrow return flight.
        // Keep the outer edge within the old cleared X envelope; leave the
        // turn and lower landing open for the future boarding connection.
        const railX=laneX-.39, railRise=.82, postEmbed=.06;
        for(const i of [0,4,8,count-1]){
          const treadTop=top-rise*(i+1);
          cylinder(s,.065,.065,railRise+postEmbed,M.wood,railX,
            treadTop+(railRise-postEmbed)/2,turnZ-.11-i*run,6);
        }
        const railSpan=(count-1)*run;
        box(s,.14,.14,railSpan/Math.cos(returnAngle)+.14,M.woodEdge,railX,
          top-rise*(count+1)/2+railRise,turnZ-.11-railSpan/2,[-returnAngle,0,0]);
      }
    }
    // A long Greek portico on the near bank gives the crowd a scale reference.
    for (let i = 0; i < 9; i++) {
      // Seat the shaft into the existing plinth, preserving the capital height.
      column(s, -32 + i * 3.2, 21, 1.83, 5.67, 0.38);
    }
    // One continuous lintel retains the old silhouette without coplanar overlaps.
    box(s, 28.85, 0.38, 2.1, M.shade, -19.2, 7.7, 21);
    const porticoPlinth = box(s, 29, 0.25, 5.6, M.rock, -19.3, 1.72, 21);
    // The road crosses above this low, broad foundation. In SVG the long
    // foundation triangles can sort in front of the road and hide its deck.
    // Draw the foundation after the terrain (-4), before the road and shafts
    // (0); keep its order out of the material batch. WebGL retains depth tests.
    if (porticoPlinth?.isMesh && !webgl) {
      porticoPlinth.renderOrder = -1;
      porticoPlinth.userData.preserveRenderOrder = true;
    }
  });

  // Test the ferry's separate hull/rower meshes against the banks. A single
  // screen-facing bound also contains a large area of empty air around the oar
  // and would hide the entire boat whenever that empty area crosses a dock.
  const boat = new THREE.Group(); boat.name = 'acheron-charon-crossing'; boat.userData.motionKind = 'ferry'; scene.add(boat); motionRoots.push(boat);
  const hull = new THREE.Shape(); hull.moveTo(0, -2.75); hull.lineTo(-0.8, -1.75); hull.lineTo(-0.85, 1.7); hull.lineTo(0, 2.7); hull.lineTo(0.85, 1.7); hull.lineTo(0.8, -1.75); hull.closePath();
  const hullGeometry = new THREE.ExtrudeGeometry(hull, { depth: 0.38, bevelEnabled: false }); hullGeometry.rotateX(-Math.PI / 2);
  mesh(boat, hullGeometry, M.wood); box(boat, 1.25, 0.12, 3.5, M.dark, 0, 0.43, 0);
  for (const z of [-1.2, 0.75]) box(boat, 1.5, 0.12, 0.23, M.woodEdge, 0, 0.55, z);
  // Both settled dock approaches face the boat's positive local X side.
  // Keep the opposite gunwale, and leave a boarding opening aft of the oar
  // between the benches. The sill bears on the hull and laps the main deck;
  // its top is 0.005 below the deck to avoid duplicate coplanar paving.
  box(boat, 0.12, 0.18, 3.5, M.woodEdge, -0.8, 0.47, 0);
  box(boat, 0.12, 0.18, 0.81, M.woodEdge, 0.8, 0.47, -1.345);
  box(boat, 0.12, 0.18, 1.77, M.woodEdge, 0.8, 0.47, 0.865);
  box(boat, 0.24, 0.12, 0.90, M.woodEdge, 0.72, 0.425, -0.48);
  // Charon is an elderly human boatman, with a cap, beard and short working
  // tunic. A hooded skeleton would import a different visual tradition.
  cylinder(boat, 0.29, 0.42, 1.05, M.cloth, 0, 1.12, 0.72, 7);
  for (const side of [-1, 1]) box(boat, 0.17, 0.48, 0.2, M.face, side * 0.19, 0.66, 0.76);
  stone(boat, 0.32, M.face, 0, 1.86, 0.75, [0.9, 1.12, 0.9]);
  cylinder(boat, 0.26, 0.02, 0.48, M.pale, 0, 1.57, 1.02, 5, [0.15, 0, 0]);
  cylinder(boat, 0.26, 0.36, 0.17, M.dark, 0, 2.16, 0.72, 8);
  box(boat, 0.52, 0.08, 0.2, M.shade, 0, 2.1, 1.0);
  cylinder(boat, 0.09, 0.11, 0.65, M.face, -0.38, 1.43, 0.95, 5, [0.5, 0, 0.8]);
  batch(boat);
  // Reserve only the two stern-side standing places that clear the oar's
  // moving inboard shaft. The third narrow-robed shade remains in the queue.
  // Boat-local walking paths start inside the deck; bridge/shore transfer
  // is not enabled until the complete route and UTC window are validated.
  function ferryPassengerPlan() {
    const entry=[.34,.49,-.50];
    return {
      radius:.25,height:1.50,entry,
      berths:[
        {candidateIndex:0,path:[entry,[-.34,.49,-.50],[-.34,.49,-.79]]},
        {candidateIndex:4,path:[entry,[.34,.49,-.79]]},
      ],
      reserve:[8],
    };
  }
  boat.userData.ferryPassengerPlan=ferryPassengerPlan();
  // Hinged working-side rail: close the opening in transit and during
  // quay turns. Raising it does not authorize crossing the absent gangway.
  const boardingGate = new THREE.Group(); boardingGate.name = 'charon-boarding-gate';
  boardingGate.position.set(.8,.47,-.94); boat.add(boardingGate);
  box(boardingGate,.12,.18,.90,M.woodEdge,0,0,.46);
  const oar = new THREE.Group(); oar.position.set(0.76, 1.35, 0.85); boat.add(oar);
  // The blade lies toward positive local X and Z. Match the shaft's yaw
  // to that direction so the two solids overlap throughout the oar swing.
  box(oar, 0.09, 0.09, 3.5, M.woodEdge, 0.08, -0.25, 0.5, [0.18, 0.6, -0.15]);
  box(oar, 0.31, 0.08, 0.65, M.stone, 0.94, -0.48, 1.77, [0.18, 0.6, -0.15]);
  batch(oar);
  // Keep the working hand on a fixed point of the moving shaft, even at the
  // neutral dock pose. Solve in boat-local space so hull yaw/roll cannot break
  // contact. The other arm remains the original free/balancing arm.
  const gripOnShaft = new THREE.Vector3(0, 0, -0.9)
    .applyEuler(new THREE.Euler(0.18, 0.6, -0.15)).add(new THREE.Vector3(0.08, -0.25, 0.5));
  const gripShoulder = new THREE.Vector3(0.22, 1.53, 0.8);
  const gripLength = 0.29;
  const gripUpper = cylinder(boat, 0.09, 0.105, 0.31, M.face, 0, 0, 0, 5);
  const gripLower = cylinder(boat, 0.075, 0.09, 0.31, M.face, 0, 0, 0, 5);
  const gripHand = stone(boat, 0.095, M.face, 0, 0, 0);
  gripUpper.name = 'charon-grip-upper'; gripLower.name = 'charon-grip-lower'; gripHand.name = 'charon-grip-hand';
  const gripTarget = new THREE.Vector3(), gripAxis = new THREE.Vector3();
  const gripElbow = new THREE.Vector3(), gripBend = new THREE.Vector3(), gripSegment = new THREE.Vector3();
  const gripUp = new THREE.Vector3(0, 1, 0);
  function placeGripSegment(mesh, a, b) {
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(gripUp, gripSegment.subVectors(b, a).normalize());
  }
  function updateCharonGrip() {
    gripTarget.copy(gripOnShaft).applyEuler(oar.rotation).add(oar.position);
    gripAxis.subVectors(gripTarget, gripShoulder);
    const reach = gripAxis.length();
    gripAxis.normalize();
    // Project an outward elbow hint onto the plane perpendicular to the reach.
    gripBend.set(1, 0, 0).addScaledVector(gripAxis, -gripAxis.x).normalize();
    gripElbow.copy(gripShoulder).addScaledVector(gripAxis, reach * 0.5)
      .addScaledVector(gripBend, Math.sqrt(Math.max(0, gripLength * gripLength - reach * reach * 0.25)));
    placeGripSegment(gripUpper, gripShoulder, gripElbow);
    placeGripSegment(gripLower, gripElbow, gripTarget);
    gripHand.position.copy(gripTarget);
  }
  // The extruded hull starts at local y=0. Keep its lower face immersed
  // throughout the existing bob/roll, with the deck clear of the water.
  const ferryDraft = 0.10;
  // Moor beside the inner sides of the opposing docks, not underneath their
  // raised decks. The swept hull/rower/oar radius fits between the complete
  // dock assemblies (including stone landings) for every rotation.
  const crossingStart = new THREE.Vector3(-92.9, waterY - ferryDraft, riverZ(-92.9) + 8.5);
  const crossingEnd = new THREE.Vector3(-85.1, waterY - ferryDraft, riverZ(-85.1) - 8.5);
  const crossingYaw = Math.atan2(crossingEnd.x - crossingStart.x, crossingEnd.z - crossingStart.z);
  // Fixed hinge on the supported far return landing. The deployed rigid
  // plank reaches the actual working-side sill, not the hull centre or water.
  function farGangwayLayout(endX,endY,endZ,yaw,waterY,regionZ) {
    const width=.62, thickness=.10;
    const landingX=-88+11-3.12, landingZ=regionZ-16+13-14*.24-.45;
    const landingTop=waterY+4.7-1.82-14*.175;
    const hinge=[landingX-.30,landingTop+.01-thickness/2,landingZ];
    const a=yaw+Math.PI, x=.76, z=-.48;
    const target=[endX+x*Math.cos(a)+z*Math.sin(a),endY+.485+.01-thickness/2,
      endZ-x*Math.sin(a)+z*Math.cos(a)];
    const dx=target[0]-hinge[0],dy=target[1]-hinge[1],dz=target[2]-hinge[2];
    const run=Math.hypot(dx,dz);
    return {hinge,target,landing:[landingX,landingTop,landingZ],width,thickness,length:Math.hypot(run,dy),
      yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,run)};
  }
  const gangwayLayout=farGangwayLayout(crossingEnd.x,crossingEnd.y,crossingEnd.z,crossingYaw,waterY,riverZ(-88));
  const farGangwayRoot=new THREE.Group(); farGangwayRoot.name='acheron-far-gangway';
  farGangwayRoot.position.set(...gangwayLayout.hinge); farGangwayRoot.rotation.y=gangwayLayout.yaw;
  scene.add(farGangwayRoot); motionRoots.push(farGangwayRoot);
  const farGangwayPivot=new THREE.Group(); farGangwayRoot.add(farGangwayPivot);
  const farGangwayDeck=box(farGangwayPivot,gangwayLayout.width,gangwayLayout.thickness,
    gangwayLayout.length,M.woodEdge,0,0,gangwayLayout.length/2);
  farGangwayDeck.name='acheron-far-gangway-deck';
  cylinder(farGangwayRoot,.05,.05,.76,M.wood,0,0,0,8,[0,0,Math.PI/2]);
  const farGangwayStowed=Math.PI/2;
  farGangwayPivot.rotation.x=-farGangwayStowed;
  // The near bridge starts on the supported side landing, not on the
  // rising stair. Its oblique tip lies deeper on the deck than the far
  // tip so both walking edges reach the sill/deck rather than open water.
  function nearGangwayLayout(startX,startY,startZ,yaw,waterY,regionZ) {
    const width=.62, thickness=.10;
    const hinge=[-88-13+3.05,waterY+1.9-1.83+.01-thickness/2,regionZ+16-12.78];
    // Centre the oblique sweep between the raised hinge and forward rail.
    // The previous -.48 target left only ~.017 units during deployment.
    const x=.69,z=-.52;
    const target=[startX+x*Math.cos(yaw)+z*Math.sin(yaw),startY+.485+.01-thickness/2,
      startZ-x*Math.sin(yaw)+z*Math.cos(yaw)];
    const dx=target[0]-hinge[0],dy=target[1]-hinge[1],dz=target[2]-hinge[2],run=Math.hypot(dx,dz);
    return {hinge,target,landing:[-88-13+3,waterY+1.9-1.83,regionZ+16-12.78],width,thickness,length:Math.hypot(run,dy),yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,run)};
  }
  const nearLayout=nearGangwayLayout(crossingStart.x,crossingStart.y,crossingStart.z,crossingYaw,waterY,riverZ(-88));
  // A settled transfer uses the upper face of the actual rigid plank, not
  // its pivot axis. The route joins the supported landing, plank, sill and
  // deck, then the already checked berth paths. No actor follows it yet:
  // bank/stair approaches, body clearance and UTC crossing timing remain gates.
  function ferryTransferRoutes(layout, origin, yaw, plan) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const toWorld=([x,y,z])=>[origin.x+x*c+z*s,origin.y+y,origin.z-x*s+z*c];
    const localZ=p=>(p[0]-origin.x)*s+(p[2]-origin.z)*c;
    const normal=[-Math.sin(layout.yaw)*Math.sin(layout.pitch),
      Math.cos(layout.pitch),-Math.cos(layout.yaw)*Math.sin(layout.pitch)];
    const top=p=>p.map((v,i)=>v+normal[i]*layout.thickness/2);
    const hingeTop=top(layout.hinge),tipTop=top(layout.target);
    // x=.60 is the intentional overlap of the sill and main deck.
    const deckEdge=toWorld([.60,.49,localZ(tipTop)]);
    const prefix=[layout.landing,hingeTop,tipTop,deckEdge];
    return plan.berths.map(({candidateIndex,path})=>({
      candidateIndex,path:[...prefix,...path.map(toWorld)].map(p=>p.slice()),
    }));
  }
  const transferPlan=boat.userData.ferryPassengerPlan;
  const nearTransfer=ferryTransferRoutes(nearLayout,crossingStart,crossingYaw,transferPlan);
  const farTransfer=ferryTransferRoutes(gangwayLayout,crossingEnd,crossingYaw+Math.PI,transferPlan);
  boat.userData.ferryTransferRoutes={
    boarding:nearTransfer,
    disembarking:farTransfer.reverse().map(r=>({candidateIndex:r.candidateIndex,path:r.path.reverse()})),
    reserve:transferPlan.reserve.slice(),
  };
  const nearGangwayRoot=new THREE.Group(); nearGangwayRoot.name='acheron-near-gangway';
  nearGangwayRoot.position.set(...nearLayout.hinge); nearGangwayRoot.rotation.y=nearLayout.yaw;
  scene.add(nearGangwayRoot); motionRoots.push(nearGangwayRoot);
  const nearGangwayPivot=new THREE.Group(); nearGangwayRoot.add(nearGangwayPivot);
  const nearGangwayDeck=box(nearGangwayPivot,nearLayout.width,nearLayout.thickness,nearLayout.length,M.woodEdge,0,0,nearLayout.length/2);
  nearGangwayDeck.name='acheron-near-gangway-deck';
  cylinder(nearGangwayRoot,.05,.05,.76,M.wood,0,0,0,8,[0,0,Math.PI/2]);
  nearGangwayPivot.rotation.x=-farGangwayStowed;
  // Far-bank egress is separate from the timed gangway crossing. It starts
  // at the shared low landing, follows the two actual stair flights, then
  // splits on the high stone landing. The continuous height guide anticipates
  // each riser by a conservative robe radius; it is NOT an actor transform.
  function ferryFarShoreRoutes(layout, plan) {
    const radius=.25, lead=.08;
    const origin=[layout.landing[0]-7.88,layout.landing[1]-.43,layout.landing[2]+6.81];
    let x=7.88,y=.43,z=-6.81;
    const path=[];
    const push=()=>path.push([origin[0]+x,origin[1]+y,origin[2]+z]);
    push();
    function rise(edge,next,direction) {
      z=edge-direction*(radius+lead); push();
      z=edge-direction*radius; y=next; push();
    }
    // Ascend the narrow return flight in the direction of increasing Z.
    for(let i=12;i>=0;i--)rise(-3.11-i*.24-.13,2.88-.175*(i+1),1);
    rise(-3,2.88,1);
    z=-2.6;push(); x=9.1;push();
    // Turn onto the main eleven-tread flight and ascend toward the bank.
    for(let i=9;i>=0;i--){
      const edge=i===0?-5.76:-16+10.1+i*.26+.14;
      rise(edge,4.63-i*.175,-1);
    }
    rise(-6.15,4.8,-1);
    rise(-15.3,4.945,-1);
    z=-16.5;push();
    // First passenger crosses the wide platform before the second arrives.
    // Both endpoints are separate, supported holding positions, not the
    // final onward road; the lower landing must not become a waiting spot.
    return plan.berths.slice().reverse().map(({candidateIndex},i)=>{
      const endX=i===0?12.4:9.1;
      const points=path.map(p=>p.slice());
      if(endX!==x)points.push([origin[0]+endX,origin[1]+y,origin[2]+z]);
      points.push([origin[0]+endX,origin[1]+y,origin[2]-18.3]);
      return {candidateIndex,path:points};
    });
  }
  boat.userData.ferryFarShoreRoutes=ferryFarShoreRoutes(gangwayLayout,transferPlan);
  // Continue from the separate upper holding positions across the actual
  // stone threshold and into the first triangle of the authored road.
  // Keep the conservative robe guide high until the footprint clears the
  // upper landing edge; the road slopes down slightly, so its seam height
  // is a conservative support guide for this short continuation.
  function ferryFarRoadRoutes(shoreRoutes, surface) {
    if(!Array.isArray(surface)||surface.length!==9||!surface.every(Number.isFinite))return [];
    const a=surface.slice(0,3),b=surface.slice(3,6),c=surface.slice(6,9);
    if(a[1]!==b[1]||a[2]!==b[2]||c[1]>a[1]||c[2]>=a[2])return [];
    const radius=.25,lead=.08,platformEdge=a[2]+1.1;
    const release=platformEdge-radius;
    return shoreRoutes.map(({candidateIndex,path})=>{
      const start=path.at(-1).slice(),x=start[0];
      const seam=[x,a[1],a[2]];
      // Move a quarter of the way into the actual upward triangle, keeping
      // the two lanes apart. This is an onward waypoint, not a final exit.
      const road=[x+(c[0]-x)*.25,a[1],a[2]+(c[2]-a[2])*.25];
      return {candidateIndex,path:[start,[x,start[1],release],
        [x,a[1],release-lead],seam,road]};
    });
  }
  boat.userData.ferryFarRoadRoutes=ferryFarRoadRoutes(boat.userData.ferryFarShoreRoutes,farDockRoadSurface);
  // Near-bank approaches end exactly at the supported side landing, where
  // the timed gangway route starts. Build uphill first so each riser can be
  // anticipated by the robe footprint, then reverse for the actual boarding.
  // Holding positions on the stone platform are not yet the moving queue.
  function ferryNearShoreRoutes(layout, plan) {
    const radius=.25, lead=.08;
    const origin=[layout.landing[0]+10,layout.landing[1]-.07,layout.landing[2]-3.22];
    let x=-10,y=.07,z=3.22;
    const path=[layout.landing.slice()];
    const push=()=>path.push([origin[0]+x,origin[1]+y,origin[2]+z]);
    // Turn on the lowest tread before moving toward the next higher riser.
    // At z=3.22 a .25 radius robe would already overlap the higher tread.
    z=3.06;push();
    x=-10.4+radius+lead;push();
    x=-10.4+radius;y=.08;push();
    x=-13;push();
    function rise(edge,next) {
      z=edge-radius-lead;push();
      z=edge-radius;y=next;push();
    }
    for(let i=9;i>=0;i--){
      const edge=i===0?5.76:16-10.1-i*.26-.14;
      rise(edge,1.83-i*.175);
    }
    rise(6.15,2);
    rise(15.3,2.145);
    z=16.5;push();
    return plan.berths.map(({candidateIndex},i)=>{
      const endX=i===0?-14.6:-11.4;
      const points=path.map(p=>p.slice());
      points.push([origin[0]+endX,origin[1]+y,origin[2]+z]);
      points.push([origin[0]+endX,origin[1]+y,origin[2]+18.3]);
      // Lead from two distinct lanes on the existing threshold road through
      // its stone sill to the high landing. The .25 robe envelope anticipates
      // the .175 riser at z=19.3. The road guide stays at its highest top
      // (1.97 local), at most .035 above the supported sloping road footprint.
      // Continue to the approach road where it overlaps the authored waiting-shore
      // corridor. The two stationary staging points are distinct; the crowd's
      // actual identity handoff is a separate step.
      const laneX=i===0?-14.72:-14.08;
      points.push([origin[0]+laneX,origin[1]+y,origin[2]+18.3]);
      points.push([origin[0]+laneX,origin[1]+y,origin[2]+19.3+radius]);
      points.push([origin[0]+laneX,origin[1]+1.97,origin[2]+19.3+radius+lead]);
      points.push([origin[0]+laneX,origin[1]+1.97,origin[2]+20.4]);
      points.push([origin[0]+laneX,origin[1]+1.97,origin[2]+24.2]);
      // Follow the existing corner of Threshold road, outside the portico.
      // Keep the prior lane/sill coordinates and boarding arrival unchanged.
      // The 1.97 guide is at most .04 above the flat road top here.
      points.push([origin[0]+(i===0?-14.65:-14.50),origin[1]+1.97,origin[2]+26]);
      points.push([origin[0]+(i===0?-18.6:-17.8),origin[1]+1.97,origin[2]+(i===0?27.2:26.2)]);
      return {candidateIndex,path:points.reverse()};
    });
  }
  boat.userData.ferryNearShoreRoutes=ferryNearShoreRoutes(nearLayout,transferPlan);
  let ferryTransferSlot=null;
  function updateFerry(stamp) {
    const pose=ferryPose(stamp),time=ambientSeconds(stamp);
    if(ferryTransferSlot!==pose.slot){
      boat.userData.ferryTransferTiming=ferryTransferTimeline(stamp,boat.userData.ferryTransferRoutes);
      boat.userData.ferryFarEgressTiming=ferryFarEgressTimeline(stamp,boat.userData.ferryTransferTiming,boat.userData.ferryTransferRoutes,boat.userData.ferryFarShoreRoutes,boat.userData.ferryFarRoadRoutes);
      boat.userData.ferryNearApproachTiming=ferryNearApproachTimeline(stamp,boat.userData.ferryTransferTiming,boat.userData.ferryTransferRoutes,boat.userData.ferryNearShoreRoutes);
      // The next trip can approach before the current UTC slot ends. Keep
      // its role samples separately identified by their target slot.
      const nextStamp=stamp+180000;
      const nextTransfer=ferryTransferTimeline(nextStamp,boat.userData.ferryTransferRoutes);
      boat.userData.ferryNextApproachTiming=ferryNearApproachTimeline(nextStamp,nextTransfer,boat.userData.ferryTransferRoutes,boat.userData.ferryNearShoreRoutes);
      ferryTransferSlot=pose.slot;
    }
    // Publish the active contact point before applying the bounded actor pool.
    // Native contact and visual acceptance remain independent gates.
    boat.userData.ferryTransferSample=ferryTransferSample(stamp,boat.userData.ferryTransferTiming,boat.userData.ferryTransferRoutes);
    boat.userData.ferryFarEgressSamples=ferryFarEgressSample(stamp,boat.userData.ferryFarEgressTiming);
    boat.userData.ferryNearApproachSamples=[
      ...ferryNearApproachSample(stamp,boat.userData.ferryNearApproachTiming),
      ...ferryNearApproachSample(stamp,boat.userData.ferryNextApproachTiming),
    ];
    boat.userData.ferryPassengerSamples=ferryPassengerSamples(stamp,boat.userData.ferryTransferTiming,transferPlan,
      boat.userData.ferryNearApproachSamples,boat.userData.ferryTransferSample,boat.userData.ferryFarEgressSamples);
    boat.position.lerpVectors(crossingStart, crossingEnd, pose.travel);
    boat.position.y += Math.sin(time * 1.15) * 0.055 * pose.hullMotion;
    boat.rotation.set(Math.sin(time * 0.8) * 0.02 * pose.hullMotion, crossingYaw+pose.turn, Math.sin(time * 0.93) * 0.035 * pose.hullMotion);
    // Dip the blade during the positive yaw sweep; lift it on recovery.
    // The UTC travel envelope returns both rotations to zero at the docks.
    const strokePhase = time * 1.7;
    oar.rotation.y = Math.sin(strokePhase) * 0.35 * pose.stroke;
    oar.rotation.x = (0.28 + 0.32 * Math.cos(strokePhase)) * pose.stroke;
    boardingGate.rotation.x = -Math.PI/2 * pose.gateOpen;
    farGangwayPivot.rotation.x=-(farGangwayStowed+(gangwayLayout.pitch-farGangwayStowed)*pose.farGangway);
    nearGangwayPivot.rotation.x=-(farGangwayStowed+(nearLayout.pitch-farGangwayStowed)*pose.nearGangway);
    updateCharonGrip();
  }

  const shadeMaterial = mat('#d2c5b2', { transparent: true, opacity: 0.79, side: THREE.DoubleSide });
  const shadeFold = mat('#a89b88', { transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  // Create the original near-bank models. The bounded ferry pool below
  // reuses two boarding roles; the other ten retain their queue positions.
  function queueShadePose(index, time) {
    const scale = 0.78 + index % 4 * 0.085;
    // Three narrow-robed shades are the prospective single-file passengers.
    // Preserve their height and hem, and leave the other nine silhouettes
    // unchanged. Eligibility is not permission to cross a moving gangway.
    const boardingCandidate = index % 4 === 0;
    const horizontalScale = scale * (boardingCandidate ? 0.60 : 1);
    const x = -89 + index * 1.25 + Math.sin(time / 13) * 0.25;
    return {
      x, y: 0.6 - 0.195 * scale,
      z: riverZ(x) + 24 + Math.sin(time * 0.18 + index * 1.63) * 0.12,
      yaw: -Math.PI / 2 + Math.sin(time * 0.13 + index * 1.63) * 0.08,
      scale, horizontalScale, boardingCandidate,
    };
  }
  const shadePose = [];
  for (let i = 0; i < 12; i++) {
    const shade = new THREE.Group(); shade.name = 'acheron-shade-' + (i + 1); shade.userData.motionRadius = 0.75; scene.add(shade); motionRoots.push(shade);
    cylinder(shade, 0.28, 0.52, 1.25, shadeMaterial, 0, 0.82, 0, 6);
    stone(shade, 0.38, shadeMaterial, 0, 1.65, 0, [0.9, 1.2, 0.85]);
    const face = mesh(shade, new THREE.CircleGeometry(0.15, 6), M.void, 0, 1.64, 0.31); face.scale.y = 1.3;
    // Raise the trailing fold to the robe hem so grounding does not bury it.
    cylinder(shade, 0.3, 0, 0.7, shadeFold, 0, 0.53, -0.15, 5, [0.28, 0, 0]);
    batch(shade);
    const initial = queueShadePose(i, 0);
    shade.scale.set(initial.horizontalScale, initial.scale, initial.horizontalScale);
    shade.userData.boardingCandidate = initial.boardingCandidate;
    shadePose.push({ shade, index: i });
  }
  function updateShadeQueue(time) {
    for (const {shade,index} of shadePose) {
      const p = queueShadePose(index, time);
      shade.position.set(p.x, p.y, p.z);
      shade.rotation.set(0, p.yaw, 0);
    }
  }
  // Position the queue even before the first ambient tick (paused/reduced motion).
  updateShadeQueue(0);
  animations.push(updateShadeQueue);
  const currents = [];
  for (let i = 0; i < 27; i++) {
    const root = new THREE.Group(); root.name = 'acheron-current-' + i; root.userData.motionRadius = 0.8; scene.add(root); motionRoots.push(root);
    const stripe = box(root, 8.8 + i % 3 * 3, 0.01, 0.13, M.stream); stripe.castShadow = false; stripe.renderOrder = -6;
    currents.push({ root, stripe, offset: i * (ACHERON_EXTENT.maxX-ACHERON_EXTENT.minX)/27, lane: i % 2 ? .54 : -.54 });
  }
  animations.push(time=>currents.forEach(({root,stripe,offset,lane})=>{
    const span=ACHERON_EXTENT.maxX-ACHERON_EXTENT.minX,d=(offset+time*1.72)%span,x=ACHERON_EXTENT.maxX-d;
    root.position.set(x,acheronSurfaceY(x)+.06,riverZ(x)+lane*acheronHalfWidth(x));
    root.rotation.y=-Math.atan(Math.cos(x*.018)*.216);
    stripe.scale.x=Math.max(.015,Math.min(1,d/12,(span-d)/12,acheronHalfWidth(x)/15.3));
  }));

  // Reuse the two eligible queue models and one additional pair for the
  // overlapping next UTC trip. Slot parity preserves identity across UTC.
  // The reserve and nine non-boarding shades remain in the original queue.
  function createFerryPassengerActors() {
    const pool=new Map();
    for(const {shade,index} of shadePose) {
      if(!transferPlan.berths.some(b=>b.candidateIndex===index))continue;
      for(let parity=0;parity<2;parity++){
        const actor=parity===0?shade:shade.clone(true);
        if(parity===1){
          actor.name=shade.name+'-next-trip';
          scene.add(actor); motionRoots.push(actor);
        }
        const parts=[];
        actor.traverse(part=>{
          if(!part.isMesh)return;
          part.material=part.material.clone(); materials.add(part.material);
          parts.push({part,opacity:part.material.opacity,transparent:part.material.transparent,
            depthWrite:part.material.depthWrite,castShadow:part.castShadow});
        });
        pool.set(parity+':'+index,{actor,parts});
      }
    }
    return pool;
  }
  const ferryPassengerActors=createFerryPassengerActors();
  function ferryPassengerYaw(position,path,previousPath,nextPath) {
    // Fixed arc window, independent of frame history and UTC seeks.
    if(!path?.length)return 0;
    // Only connected neighbours extend the heading window. Projection
    // remains on the active phase, even near a parallel return flight.
    const same=(a,b)=>a?.length===3&&b?.length===3&&a.every((v,i)=>v===b[i]);
    const prefix=previousPath?.length>1&&same(previousPath.at(-1),path[0])?previousPath.slice(0,-1):[];
    const suffix=nextPath?.length>1&&same(path.at(-1),nextPath[0])?nextPath.slice(1):[];
    const first=prefix.length+1,last=prefix.length+path.length-1;
    if(prefix.length||suffix.length)path=[...prefix,...path,...suffix];
    let best=Infinity,arc=0,total=0,fallback=0,horizontalBest=Infinity;
    for(let i=1;i<(path?.length||0);i++){
      const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      const length=Math.hypot(dx,dy,dz);
      if(length<1e-8)continue;
      const u=Math.max(0,Math.min(1,((position[0]-a[0])*dx+(position[1]-a[1])*dy+(position[2]-a[2])*dz)/(length*length)));
      const d=Math.hypot(position[0]-a[0]-u*dx,position[1]-a[1]-u*dy,position[2]-a[2]-u*dz);
      if(i>=first&&i<=last){
        if(d<best){best=d;arc=total+u*length;}
        if(Math.hypot(dx,dz)>=1e-8&&d<horizontalBest){horizontalBest=d;fallback=Math.atan2(dx,dz);}
      }
      total+=length;
    }
    if(!Number.isFinite(horizontalBest))return 0;
    // Sample the existing 3D polyline; do not round or move the contact.
    const pointAt=distance=>{
      let travelled=0;
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
        const length=Math.hypot(dx,dy,dz);
        if(length<1e-8)continue;
        if(distance<=travelled+length){
          const u=Math.max(0,Math.min(1,(distance-travelled)/length));
          return [a[0]+dx*u,a[2]+dz*u];
        }
        travelled+=length;
      }
      return [path.at(-1)[0],path.at(-1)[2]];
    };
    const radius=.5;
    const before=pointAt(Math.max(0,arc-radius)),after=pointAt(Math.min(total,arc+radius));
    const dx=after[0]-before[0],dz=after[1]-before[1];
    return Math.hypot(dx,dz)>=1e-8?Math.atan2(dx,dz):fallback;
  }
  function ferryPassengerWalkingYaw(p,data) {
    const role=j=>j.candidateIndex===p.candidateIndex;
    const near=data.ferryNearShoreRoutes?.find(role)?.path;
    const board=data.ferryTransferRoutes?.boarding?.find(role)?.path;
    const exit=data.ferryTransferRoutes?.disembarking?.find(role)?.path;
    const far=data.ferryFarEgressTiming?.jobs?.find(role)?.path;
    if(p.phase==='boarding')return ferryPassengerYaw(p.position,board,near);
    if(p.phase==='disembarking')return ferryPassengerYaw(p.position,exit,undefined,far);
    if(p.phase==='approach'||p.phase==='waiting')return ferryPassengerYaw(p.position,near,undefined,board);
    return ferryPassengerYaw(p.position,far,exit);
  }
  function ferryPassengerDeckYaw(p,data,boatYaw,nearYaw) {
    const role=r=>r.candidateIndex===p.candidateIndex;
    const board=data.ferryTransferRoutes?.boarding?.find(role)?.path;
    const exit=data.ferryTransferRoutes?.disembarking?.find(role)?.path;
    if(!board?.length||!exit?.length)return boatYaw;
    // Use the exact walking headings at the two supported berth contacts.
    // The hull makes its eased half-turn at the far quay; turn relative to
    // the deck during that same interval, without advancing a frame clock.
    const u=Math.max(0,Math.min(1,(boatYaw-nearYaw)/Math.PI));
    if(u===0)return boatYaw-nearYaw+ferryPassengerWalkingYaw({...p,phase:'boarding',position:board.at(-1)},data);
    if(u===1)return boatYaw-nearYaw-Math.PI+ferryPassengerWalkingYaw({...p,phase:'disembarking',position:exit[0]},data);
    const from=ferryPassengerWalkingYaw({...p,phase:'boarding',position:board.at(-1)},data)-nearYaw;
    const to=ferryPassengerWalkingYaw({...p,phase:'disembarking',position:exit[0]},data)-nearYaw-Math.PI;
    const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
    // Choose the same side for an exact half-turn despite rounding noise.
    return boatYaw+from+(Math.abs(Math.abs(delta)-Math.PI)<1e-8?-Math.PI:delta)*u;
  }
  function updateFerryPassengers() {
    const samples=boat.userData.ferryPassengerSamples||[];
    const byActor=new Map();
    for(const p of samples) {
      const key=((p.slot%2+2)%2)+':'+p.candidateIndex;
      if(byActor.has(key)){byActor.clear();break;}
      if(ferryPassengerActors.has(key))byActor.set(key,p);
    }
    for(const [key,{actor,parts}] of ferryPassengerActors) {
      const p=byActor.get(key),gain=p?.gain||0;
      // Do not change root.visible: the passage/cutaway controller owns it.
      // Only the mesh visibility and private materials belong to the actor.
      for(const {part,opacity,transparent,depthWrite,castShadow} of parts){
        part.visible=gain>0;
        part.material.opacity=opacity*gain;
        const alpha=transparent||gain<1;
        if(part.material.transparent!==alpha){part.material.transparent=alpha;part.material.needsUpdate=true;}
        part.material.depthWrite=gain===1?depthWrite:false;
        part.castShadow=gain===1&&castShadow;
      }
      actor.userData.ferryTripId=p?.id||null;
      actor.userData.ferryPhase=p?.phase||null;
      // The SVG whole-root test rejects a model if any far-side bounds probe
      // hits a surface. On the stairs and quay that can be the supporting
      // floor itself, hiding the entire otherwise exposed shade. Use the
      // existing per-mesh occlusion path on both shores, including the near
      // road and waiting area. Retain whole-root occlusion on the boat and
      // moving gangways; an idle pool still uses the original default.
      actor.userData.motionRadius=['approach','waiting','egress','arrived'].includes(p?.phase)?0:.75;
      if(!p||gain<=0)continue;
      const point=new THREE.Vector3(...p.position);
      let yaw=0;
      if(p.frame==='boat'){
        boat.localToWorld(point);
        yaw=ferryPassengerDeckYaw(p,boat.userData,boat.rotation.y,crossingYaw);
      }else{
        yaw=ferryPassengerWalkingYaw(p,boat.userData);
      }
      actor.position.set(point.x,point.y-.195*actor.scale.y,point.z);
      actor.rotation.set(0,yaw,0);
    }
  }

  // Read-only on-demand evidence of the actual actor roots and private
  // mesh materials. Keep this off the per-frame UI info path.
  function getFerryPassengerInfo() {
    const samples=boat.userData.ferryPassengerSamples||[];
    const actors=[];
    for(const [key,{actor,parts}] of ferryPassengerActors) {
      const p=samples.find(q=>q.id===actor.userData.ferryTripId);
      const expected=p?new THREE.Vector3(...p.position):null;
      if(expected&&p.frame==='boat')boat.localToWorld(expected);
      actors.push({key,id:actor.userData.ferryTripId,phase:actor.userData.ferryPhase,
        candidateIndex:p?.candidateIndex??null,slot:p?.slot??null,gain:p?.gain??0,
        expectedContact:expected?.toArray()??null,
        contact:[actor.position.x,actor.position.y+.195*actor.scale.y,actor.position.z],
        yaw:actor.rotation.y,rootVisible:actor.visible,
        parts:parts.map(({part,opacity})=>({visible:part.visible,gain:opacity>0?part.material.opacity/opacity:null}))});
    }
    const reserve=shadePose.filter(({index})=>transferPlan.reserve.includes(index)).map(({shade,index})=>({
      index,position:shade.position.toArray(),visible:shade.visible&&shade.children.every(c=>c.visible),
      expected:queueShadePose(index,ambientSeconds(livingStamp))}));
    const timing=boat.userData.ferryTransferTiming;
    return {slot:timing?.slot??null,actors,reserve,gate:boardingGate.rotation.x,
      near:nearGangwayPivot.rotation.x,far:farGangwayPivot.rotation.x,
      disembarking:(timing?.disembarking||[]).map(({candidateIndex,start,end})=>({candidateIndex,start,end})),
      nearApproach:(boat.userData.ferryNearApproachTiming?.jobs||[]).map(({candidateIndex,start,end,length,speed,ramp,path,lengths})=>({candidateIndex,start,end,length,speed,ramp,path:path.map(p=>p.slice()),lengths:lengths.slice()}))};
  }

  addRegion('cerberus-gate', (s, a) => {
    const floor = steps(s, 10.1, 5.3, 3);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (6.2 + i * 1.65);
        column(s, x, -2.1, 0.2, 4.2, 0.31);
      }
      // Butt both continuous bands against the inner face of the end pier.
      // Preserve five evenly spaced columns per side and their headroom.
      const inner = 5.275, outer = 13.4;
      const span = outer - inner, center = side * (inner + outer) / 2;
      box(s, span, 0.36, 2.6, M.stone, center, 4.55, -2.1);
      box(s, span, 0.245, 3.5, M.rock, center, 0.1125, -2.1);
      box(s, 1.8, 6.31, 3.1, M.rock, side * 14.3, 3.145, -2.1);
      box(s, 2.2, 0.3, 3.5, M.bone, side * 14.3, 6.45, -2.1);
    }
    for (const x of [-3.5, 3.5]) for (const z of [-1.5, 1.2]) column(s, x, z, floor, 4.65, 0.48);
    box(s, 8.4, 0.65, 3.8, M.bone, 0, floor + 4.8, -0.15);
    box(s, 8.8, 0.19, 4.1, M.light, 0, floor + 5.22, -0.15);
    // Seat the dentils in the architrave face (z=1.75); use integer indices
    // so floating-point accumulation cannot omit the symmetric final dentil.
    for (let i = 0; i < 10; i++) box(s, 0.15, 0.39, 0.08, M.shade, -3.6 + i * 0.8, floor + 4.83, 1.78);
    for (const side of [-1, 1]) {
      // Ground the flanking pedestals without moving their caps or narrowing the gate.
      box(s, 2.4, 2.61, 1.25, M.dark, side * 5.2, 1.295, -0.7);
      box(s, 2.65, 0.2, 1.5, M.stone, side * 5.2, 2.69, -0.7);
      const doorYaw = side * 0.38, doorX = side * 2.55, doorZ = -1.7;
      box(s, 0.34, 4.0, 2.7, M.wood, doorX, floor + 2.0, doorZ, [0, doorYaw, 0]);
      // Seat the red vertical trim on the inner face of the rotated leaf.
      // A world-axis offset left it detached; use the door's own local frame.
      const trimX = -side * 0.20, trimZ = 1.23;
      const c = Math.cos(doorYaw), sn = Math.sin(doorYaw);
      box(s, 0.08, 3.5, 0.14, M.redDark,
        doorX + c * trimX + sn * trimZ, floor + 2.0,
        doorZ - sn * trimX + c * trimZ, [0, doorYaw, 0]);
      // Keep the full torch foot inside the upper landing's front edge.
      torch(s, a, side * 4.2, floor, 2.1, side * 1.9);
    }
    // Keep all four paws on the upper landing, not beyond its front edge.
    const dog = new THREE.Group(); dog.position.set(0.35, floor, 1.2); a.add(dog); dog.name = 'three-headed-cerberus';
    const torso = stone(dog, 1, M.blackDog, 0, 1.35, -0.4, [1.55, 0.85, 1.05]);
    stone(dog, 0.9, M.dogEdge, 0, 1.24, -1.1, [1.25, 0.83, 1.0]);
    let pawBottom = Infinity, pawIndex = 0;
    for (const x of [-1.0, 1.0]) for (const z of [-1.1, 0.3]) {
      box(dog, 0.39, 1.05, 0.45, M.blackDog, x, 0.67, z, [0.05, 0, x * 0.08]);
      const paw = stone(dog, 0.33, M.dogEdge, x, 0.22, z + 0.22, [0.95, 0.55, 1.5]);
      paw.name = 'cerberus-paw-' + (++pawIndex);
      paw.geometry.computeBoundingBox();
      pawBottom = Math.min(pawBottom, paw.position.y + paw.geometry.boundingBox.min.y * paw.scale.y);
    }
    // Use the actual faceted paw minimum with a tiny contact overlap.
    dog.position.y = floor - pawBottom - 0.005;
    const heads = [];
    for (const side of [-1, 0, 1]) {
      const head = new THREE.Group(); head.name = 'cerberus-head-' + (side + 1); dog.add(head); head.position.set(side * 0.95, 1.95 + (side ? 0 : 0.28), 0.7 - Math.abs(side) * 0.15); head.rotation.y = side * 0.24;
      cylinder(head, 0.39, 0.5, 0.85, M.blackDog, 0, -0.3, -0.15, 6, [0.35, 0, 0]);
      const skull = stone(head, 0.6, M.blackDog, 0, 0.23, 0.11, [0.83, 1.0, 1.12]);
      box(head, 0.57, 0.36, 0.65, M.dogEdge, 0, 0.01, 0.7);
      box(head, 0.44, 0.14, 0.08, M.night, 0, 0.12, 1.04);
      box(head, 0.46, 0.055, 0.47, M.night, 0, -0.14, 0.72);
      for (const x of [-0.34, 0.34]) {
        cylinder(head, 0.015, 0.22, 0.56, M.blackDog, x, 0.85, -0.05, 4, [0.05, 0, -x * 0.5]);
        // Attach the eye to the actual faceted skull, not a fixed Z plane.
        // The slightly wider anchor leaves the full five-sided eye inside
        // one facet; the tiny normal offset avoids coplanar z-fighting.
        head.updateWorldMatrix(true, true);
        const eyeRay = new THREE.Raycaster(
          head.localToWorld(new THREE.Vector3(Math.sign(x) * 0.31, 0.37, 1.5)),
          new THREE.Vector3(0, 0, -1).transformDirection(head.matrixWorld));
        const eyeHit = eyeRay.intersectObject(skull, false)[0];
        const eye = mesh(head, new THREE.CircleGeometry(0.065, 5), M.eyes);
        if (eyeHit?.face) {
          const normal = eyeHit.face.normal.clone()
            .applyMatrix3(new THREE.Matrix3().getNormalMatrix(skull.matrix)).normalize();
          eye.position.copy(head.worldToLocal(eyeHit.point)).addScaledVector(normal, 0.003);
          eye.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        } else {
          // Keep the landmark usable if a future skull model changes shape.
          // The geometry regression requires that this fallback is never used.
          eye.position.set(x * 0.8, 0.37, 0.61);
        }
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
    // Open colonnaded precinct; the central three judges remain readable.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        column(s, side * 8.6, -5.7 + i * 2.2, 0, 4.6, 0.28);
      }
      // Continuous side lintel, butted against the rear beam at z = -6.35.
      box(s, 0.9, 0.4, 10.6, M.bone, side * 8.6, 4.8, -1.05);
      // Partition the old stepped solid into disjoint strips; preserve its
      // outside silhouette and all tread heights without coplanar end faces.
      for (const [inner, outer, height] of [[5.05, 5.75, 0.25], [5.75, 6.45, 0.48], [6.45, 8.75, 0.71]]) {
        box(s, outer - inner, height, 8.4, M.shade, side * (inner + outer) / 2, height / 2, -0.6);
      }
    }
    for (let i = -3; i <= 3; i++) {
      column(s, i * 2.4, -6.8, 0, 4.6, 0.28);
    }
    // Preserve the original outer span, without overlapping coplanar blocks.
    box(s, 16.85, 0.4, 0.9, M.bone, 0, 4.8, -6.8);
    for (const x of [-5.0, -2.5, 2.5, 5.0]) column(s, x, -2.65, floor, 4.05, 0.29);
    box(s, 11.1, 0.4, 0.72, M.bone, 0, floor + 4.16, -2.65);
    box(s, 11.3, 0.14, 0.9, M.light, 0, floor + 4.43, -2.65);
    for (const [index, x] of [-3.6, 0, 3.6].entries()) {
      const rise = index === 1 ? 0.33 : 0;
      box(s, 2.35, 0.32 + rise, 2.7, M.stone, x, floor + (0.32 + rise) / 2, -0.25);
      // Each throne bears on its plinth: inset masonry supports the seat
      // and footrest, and the back and arms extend into the same base.
      // Keep the original walking floor, seat height and judge poses.
      box(s, 1.45, 0.40, 0.90, M.stone, x, floor + 0.51 + rise, -0.65);
      box(s, 0.90, 0.275, 0.50, M.stone, x, floor + 0.4475 + rise, 0.42);
      box(s, 1.7, 0.24, 1.6, M.shade, x, floor + 0.82 + rise, -0.45);
      box(s, 1.7, 2.69, 0.28, M.dark, x, floor + 1.655 + rise, -1.18);
      for (const side of [-1, 1]) { box(s, 0.18, 1.43, 1.55, M.stone, x + side * 0.86, floor + 1.025 + rise, -0.45); box(s, 0.27, 0.16, 1.75, M.bone, x + side * 0.86, floor + 1.75 + rise, -0.45); }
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
    // Ground these inlaid route markers in the mainland; keep their top
    // height and footprint, with a small buried footing below local y = 0.
    for (const x of [-2.3, 0, 2.3]) box(s, 0.55, 0.125, 1.1, M.pale, x, 0.0525, 4.2);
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
  // These authored environments use human/world scale in their own modules.
  for (const id of ['asphodel', 'persephone-garden', 'styx', 'cocytus', 'unburied-shore']) addRegion(id, () => {});
  // The royal precinct is authored at world scale so both thrones remain open.
  addRegion('palace', () => {});
  for(const id of ['tartarus','titan-prison','phlegethon','punishments','sisyphus-slope','tantalus-pool','elysium','isles-blessed']) addRegion(id,()=>{});
  for(const id of Object.keys(PHASE_FOUR_REGIONS))addRegion(id,()=>{});
  for(const id of Object.keys(PHASE_FIVE_REGIONS))addRegion(id,()=>{});

  // Distant ridgelines and deep intervening valleys establish a continuous
  // horizon. Architecture sits inside a country, rather than on a small table.
  const horizon = new THREE.Group(); world.add(horizon);
  // Broken porticoes sit at the distant edges, remaining environmental art.
  for (const [cx, cz, base] of [[-179, -60, 3.4], [91, -157, 3.4]]) {
    // Two surviving lintel runs rest on three columns each. The isolated
    // broken column stays short; the other capitals meet the lintel soffit.
    for (let i = 0; i < 7; i++) {
      column(horizon, cx + i * 3.7, cz, base, i === 0 ? 5.1 : 6.2, 0.5);
    }
    // Merge each coplanar pair without changing its exterior ends or the gap.
    for (const first of [1, 4]) {
      box(horizon, 7.5, 0.5, 1.7, M.shade, cx + first * 3.7 + 3.65, base + 6.4, cz);
    }
  }
  batch(horizon); occluders.push(horizon);

  const architecture = createSovereignArchitecture({ parent: world, webgl });
  occluders.push(...architecture.occluders);
  const shadesLandscape = createShadesLandscape({ parent: world, webgl });
  const shadesWaters = createShadesWaters({ parent: world, webgl });
  const depthsEnvironments = createDepthsEnvironments({parent:world,webgl});
  const blessedEnvironments = createBlessedEnvironments({parent:world,webgl});
  const punishmentLandscapes = createPunishmentLandscapes({parent:world,webgl});
  const memoryEnvironments = createMemoryEnvironments({parent:world,webgl});
  const boundaryEnvironments = createBoundaryEnvironments({parent:world,webgl});
  const royalExpansion = createRoyalExpansionEnvironments({parent:world,webgl});
  const storyExpansion = createStoryExpansionEnvironments({parent:world,webgl});
  const regionalEnvironments = [shadesLandscape, shadesWaters,depthsEnvironments,blessedEnvironments,punishmentLandscapes,memoryEnvironments,boundaryEnvironments,royalExpansion,storyExpansion];
  for (const environment of regionalEnvironments) {
    motionRoots.push(...environment.motionRoots); occluders.push(...environment.occluders);
    animations.push(time => environment.update(time));
  }
  const regionalDetails=createRegionalDetails({parent:world,webgl});
  occluders.push(...regionalDetails.occluders);
  const myths = createMythScenes({ parent: world, webgl });
  motionRoots.push(...myths.motionRoots); occluders.push(...myths.occluders);
  // Authored scenes keep their existing seekable timeline.
  for (const episode of MYTH_EPISODES) {
    const layout = MYTH_LAYOUTS[episode.id];
    const hit = mesh(world,new THREE.CylinderGeometry(5.5,5.5,10,8),mat('#ffffff',{transparent:true,opacity:0,depthWrite:false,colorWrite:false},true),layout.position[0],layout.position[1]+5,layout.position[2]);
    hit.userData.id='myth:'+episode.id;hitTargets.push(hit);
  }

  const population = createUnderworldPopulation({ parent: world, webgl, districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES, total: 4800 });
  motionRoots.push(...population.motionRoots);
  animations.push((time) => population.update(time));
  const livingCreatures=createLivingCreatures({parent:world,region:REGIONS['dream-gates'],webgl});
  motionRoots.push(...livingCreatures.motionRoots);
  livingCreatures.update(livingStamp); updateFerry(livingStamp); updateFerryPassengers();
  function updateAmbientWorld(stamp) {
    const ambient=ambientSeconds(stamp);
    animations.forEach(update=>update(ambient));
    updateFerry(stamp); updateFerryPassengers(); livingCreatures.update(stamp);
  }
  const legacyWorldRoots=scene.children.filter(object=>!object.isLight);
  let legacyVisibility=null;
  // A true cutaway has no retained land sheet or black cave closure crossing
  // its interior. Legacy world and authored route sections are separate roots.
  const passages = createPassageEnvironments({ parent: scene, webgl });
  motionRoots.push(...passages.motionRoots); occluders.push(...passages.occluders);
  // Passage playback remains independent of the world clock.
  // Camera-only redraws and narrative seeks can share a frozen UTC stamp.
  // Apply the full ambient pose once per distinct stamp, including the first
  // frame and backward clock corrections; never skip the narrative updates.
  let lastAmbientFrameStamp = null;
  function updateWorldFrame(stamp, narrativeElapsed) {
    if (stamp !== lastAmbientFrameStamp) {
      updateAmbientWorld(stamp);
      lastAmbientFrameStamp = stamp;
    }
    myths.update(narrativeElapsed); passages.update(narrativeElapsed);
  }

  const selectMaterial = mat(PALETTE.red, { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }, true);
  const hoverMaterial = mat(PALETTE.bone, { transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }, true);
  const selectedRing = mesh(scene, new THREE.RingGeometry(0.993, 1.0, 64), selectMaterial, 0, 0.7, 0, [-Math.PI / 2, 0, 0]);
  const hoverRing = mesh(scene, new THREE.RingGeometry(0.995, 1.0, 56), hoverMaterial, 0, 0.69, 0, [-Math.PI / 2, 0, 0]);
  selectedRing.visible = hoverRing.visible = false; selectedRing.castShadow = hoverRing.castShadow = false;
  if (!webgl) vectorMotion = createVectorMotionLayer({ scene, camera, canvas, roots: motionRoots, occluders });

  function ringAt(ring, id) {
    const entry = REGIONS[id]; ring.visible = Boolean(entry);
    if (!entry) return;
    const y = id === 'acheron' ? waterY + 0.08 : id === 'tartarus' ? 3.55 : entry.y + 0.16;
    ring.renderOrder = id==='titan-prison' ? -8.05 : 0;
    ring.position.set(entry.x, y, entry.z); ring.scale.setScalar(entry.radius);
  }
  function select(id) { selected = REGIONS[id] ? id : null; ringAt(selectedRing, selected); hoverRing.visible = Boolean(REGIONS[hovered]) && hovered !== selected; invalidate(); }
  const projection = new THREE.Vector3();
  function emitLabels() {
    if (!onLabels || destroyed) return;
    camera.updateMatrixWorld();
    const labels = Object.entries(REGIONS).map(([id, region]) => {
      projection.set(region.x, region.height, region.z).project(camera);
      const localVisible = !LOCAL_PLACE_IDS.has(id) || focused === id || (cameraView !== 'overview' && camera.position.distanceTo(controls.target) < 340);
      return { id, x: (projection.x * 0.5 + 0.5) * width, y: (-projection.y * 0.5 + 0.5) * height, visible: regionLandmarkVisible({ id, focused, cameraView, regionViewIndex, localVisible }) && projection.z > -1 && projection.z < 1 && Math.abs(projection.x) < 1.02 && Math.abs(projection.y) < 1.02 };
    });
    if (!focused) {
      const placed = [], offsets = [[0, 0]], compact = compactLabels.matches;
      const gapX = compact ? 46 : 146, gapY = compact ? 46 : 43;
      for (const distance of [24, 46, 68]) for (const [x, y] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) offsets.push([x * distance, y * distance]);
      for (const label of labels) {
        if (!label.visible) continue;
        for (const [dx, dy] of offsets) {
          const x = label.x + dx, y = label.y + dy;
          if (x < 24 || x > width - 24 || y < 24 || y > height - 24 || placed.some((other) => Math.abs(x - other.x) < gapX && Math.abs(y - other.y) < gapY)) continue;
          label.x = x; label.y = y; break;
        }
        placed.push(label);
      }
    }
    const nearMyths = cameraView !== 'passage' && cameraView !== 'myth' && cameraView !== 'overview' && camera.position.distanceTo(controls.target) < 270;
    for (const episode of MYTH_EPISODES) {
      const location=MYTH_LAYOUTS[episode.id].position;
      projection.set(location[0],location[1]+(episode.id==='plouton'?13:9),location[2]).project(camera);
      labels.push({id:'myth:'+episode.id,x:(projection.x*.5+.5)*width,y:(-projection.y*.5+.5)*height,visible:nearMyths&&(!focused||episode.regionId===focused)&&projection.z>-1&&projection.z<1&&Math.abs(projection.x)<.94&&Math.abs(projection.y)<.94});
    }
    onLabels(labels);
  }
  let cameraFlight = null, lastCameraNotice = -Infinity;
  const focusDirection = new THREE.Vector3(0.64, 0.69, 1).normalize();
  function emitCameraState(force = false) {
    if (!onCameraChange || (!force && performance.now() - lastCameraNotice < 85)) return;
    lastCameraNotice = performance.now(); cameraChangePending = false;
    onCameraChange({ focused, view: cameraView, regionViewIndex, mythId:mythView?.id || null, shotIndex:mythView?.shotIndex ?? null, passageId:passageState.getState()?.id||null, mode: navigationMode, distance: Math.round(camera.position.distanceTo(controls.target) * 10) / 10,
      target: { x: controls.target.x, y: controls.target.y, z: controls.target.z },
      heading: controls.getAzimuthalAngle(), elevation: controls.getPolarAngle(), bounds: WORLD_BOUNDS });
  }
  function arrivalPosition() {
    // A low oblique vista looks toward the royal court, with the travelled
    // valley beneath it and rock vaults above. Reset is the separate atlas.
    const offset = arrivalOffset.clone();
    if (mobile.matches) offset.set(108,112,220);
    return arrivalTarget.clone().add(offset);
  }
  function overviewPosition() {
    return fittedOverviewPosition.clone();
  }
  function pose(position, target, smooth = true) {
    canvas.setAttribute('aria-busy', 'true');
    if (smooth && initialized && motionActive() && ready) {
      cameraFlight = { ...createWorldFlight({ fromPosition: camera.position, fromTarget: controls.target, position, target }), elapsed: 0, lastFrame: null };
    } else {
      cameraFlight = null; controls.target.copy(target); camera.position.copy(position);
      controls.update(); camera.updateMatrixWorld(); emitLabels(); emitCameraState(true);
    }
    invalidate();
  }
  function setOverviewPose() { cameraFlight = null; controls.target.copy(overviewTarget); camera.position.copy(overviewPosition()); camera.zoom = 1; }
  function setArrivalPose() { cameraFlight = null; controls.target.copy(arrivalTarget); camera.position.copy(arrivalPosition()); camera.zoom = 1; }
  function focusPose(id) {
    const region = REGIONS[id];
    const target = new THREE.Vector3(region.x, id === 'tartarus' ? -10 : region.y + Math.min(15, region.scale * 2), region.z);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), aspect = Math.max(0.35, width / height);
    // Portrait focus favours a legible central monument over framing every wing.
    const focusSpan = region.span * (aspect < 0.85 ? 0.8 : 1);
    const distance = THREE.MathUtils.clamp(Math.max(focusSpan / (2 * tan * aspect), focusSpan * 0.72 / (2 * tan)) * 1.06, controls.minDistance, controls.maxDistance);
    return { target, position: target.clone().addScaledVector(focusDirection, distance) };
  }
  function focus(id) {
    const region = REGIONS[id]; if (!region) { resetCamera(); return; }
    if (regionExploration(id)) return focusRegionView(id, 0);
    leavePassage();mythView=null; regionViewIndex=null; camera.clearViewOffset(); focused = id; cameraView = 'region'; select(id);
    const next = focusPose(id); pose(next.position, next.target);
    onViewChange?.(id);
  }
  function mythSubjectBounds(id,shotIndex) {
    myths.root.updateWorldMatrix(true,true);
    const authored=mythEpisode(id)?.shots[shotIndex];
    if(authored?.bounds)return new THREE.Box3(new THREE.Vector3(...authored.bounds[0]),new THREE.Vector3(...authored.bounds[1]));
    const names = authored?.subjectNames || (id==='plouton' ? (shotIndex===0?['Hades-Plouton','Persephone-enthroned']:shotIndex===1?['Hades-Plouton']:['Persephone-enthroned'])
      : id==='persephone'?['Persephone-returning'] : id==='orpheus'?['Orpheus','Eurydice']
      : id==='sisyphus'?['Sisyphus','sisyphus-boulder'] : id==='tantalus'?['Tantalus'] : ['myth-ixion-wheel']);
    const bounds=new THREE.Box3();
    for(const name of names) {
      const object=myths.root.getObjectByName(name);
      if(object)bounds.union(new THREE.Box3().setFromObject(object,true));
    }
    if(bounds.isEmpty())return null;
    if(id==='persephone') {
      // Include the queen's entire walk, the seed and the near garden. The
      // original desktop targets intentionally favour different scenery.
      bounds.set(new THREE.Vector3(86.6,3.6,-118.1),new THREE.Vector3(94.2,9.0,-109.1));
    } else if(id==='orpheus') {
      // A fixed medium-wide view retains both figures throughout the walk.
      // Keeping this camera static also preserves the bounded SVG draw cost.
      bounds.set(new THREE.Vector3(-145.1,3.8,-79.0),new THREE.Vector3(-118.8,6.8,-76.7));
    } else if(id==='sisyphus')bounds.set(new THREE.Vector3(91.4,3.8,-55.1),new THREE.Vector3(110.1,14.7,-49.1));
    else if(id==='tantalus') {
      const center=new THREE.Vector3(155,shotIndex===1?5.6:7.0,-52);
      const size=shotIndex===1?new THREE.Vector3(5.5,5,5):new THREE.Vector3(10.5,8.5,7);
      bounds.setFromCenterAndSize(center,size);
    }
    return bounds.expandByScalar(.35);
  }
  function fitPortraitMyth(bounds,offset,region = false,regionalOccluders=[]) {
    const target=bounds.getCenter(new THREE.Vector3()),spherical=new THREE.Spherical().setFromVector3(offset);
    spherical.phi=THREE.MathUtils.clamp(spherical.phi,controls.minPolarAngle,controls.maxPolarAngle);
    const back=new THREE.Vector3().setFromSpherical(spherical).normalize();
    const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
    let safeTop=region?Math.min(190,height*.34):Math.min(140,height*.175),safeBottom=height*(region ? .50 : .48);
    let safeLeft=24,safeRight=width-24;
    const player=document.getElementById('myth-player');
    if(!region&&player&&!player.hidden&&getComputedStyle(player).display!=='none') {
      const rect=canvas.getBoundingClientRect(),blocked=[];
      for(const element of document.querySelectorAll('.hud-header,.camera-tools,#myth-player,.game-dock')) {
        if(element.hidden||getComputedStyle(element).display==='none')continue;
        const r=element.getBoundingClientRect();if(r.width&&r.height)blocked.push({left:r.left-rect.left,right:r.right-rect.left,top:r.top-rect.top,bottom:r.bottom-rect.top});
      }
      const free=largestHudFreeRect({width,height,occluders:blocked});
      if(free){safeTop=free.top;safeBottom=free.bottom;safeLeft=free.left;safeRight=free.right;}
    }
    const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),aspect=width/height;
    const corners=Array.from({length:8},(_,corner)=>new THREE.Vector3(corner&1?bounds.max.x:bounds.min.x,corner&2?bounds.max.y:bounds.min.y,corner&4?bounds.max.z:bounds.min.z).sub(target));
    function distanceFor(frame) {
      const horizontal=Math.max(.25,(frame.right-frame.left)/width),vertical=Math.max(.12,(frame.bottom-frame.top)/height);
      let distance=14;
      for(const point of corners)distance=Math.max(distance,point.dot(back)+Math.abs(point.dot(right))/(tan*aspect*horizontal),point.dot(back)+Math.abs(point.dot(up))/(tan*vertical));
      return distance*1.045;
    }
    let frame={left:safeLeft,right:safeRight,top:safeTop,bottom:safeBottom},distance=distanceFor(frame);
    if(region&&regionalOccluders.length) {
      const centerX=(frame.left+frame.right)/2,centerY=(frame.top+frame.bottom)/2;
      const xs=[],ys=[];
      for(const point of corners) {
        const depth=distance-point.dot(back);
        xs.push(centerX+point.dot(right)*width/(2*tan*aspect*depth));
        ys.push(centerY-point.dot(up)*height/(2*tan*depth));
      }
      const projected={left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
      const free=regionHudFrame({width,height,occluders:regionalOccluders,projected});
      if(free){frame=free;distance=distanceFor(frame);}
    }
    // Shift the projection, not the actors or the viewing angle, into the open
    // area between the header controls and the mobile story card.
    camera.setViewOffset(width,height,width/2-(frame.left+frame.right)/2,height/2-(frame.top+frame.bottom)/2,width,height);
    return {target,position:target.clone().addScaledVector(back,distance)};
  }
  let regionHudKey='';
  const regionHudSelector='.hud-header,.camera-tools,#view-breadcrumb,#world-navigation,#place-explorer,.game-dock';
  function measureRegionHud() {
    const card=document.getElementById('place-explorer');
    if(!card||card.hidden||getComputedStyle(card).display==='none')return null;
    const rect=canvas.getBoundingClientRect(),occluders=[];
    for(const element of document.querySelectorAll(regionHudSelector)) {
      const style=getComputedStyle(element);
      if(element.hidden||style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
      const r=element.getBoundingClientRect();
      if(r.width&&r.height)occluders.push({left:r.left-rect.left,right:r.right-rect.left,top:r.top-rect.top,bottom:r.bottom-rect.top});
    }
    return {occluders,key:JSON.stringify([width,height,occluders])};
  }
  function regionPose(id,index,hud=null) {
    const view=regionView(id,index);if(!view)return null;
    const target=new THREE.Vector3(...view.camera.target),position=new THREE.Vector3(...view.camera.position);
    if(width/height<.85&&view.bounds) {
      const bounds=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
      const offset=position.clone().sub(target);
      // Portrait fitting retreats farther than the authored desktop pose.
      // Look down the ravine from above the intervening grove canopy.
      if(view.portraitOffset)offset.set(...view.portraitOffset);
      else if(id==='cocytus')offset.set(0,1.05,1);
      const measured=hud||measureRegionHud();
      regionHudKey=measured?.key||'';
      return fitPortraitMyth(bounds,offset,true,measured?.occluders||[]);
    }
    if(desktopRegionHudEnabled(id,index,width/height)&&view.bounds) {
      const measured=hud||measureRegionHud();
      regionHudKey=measured?.key||'';
      if(measured){
        const fit=fitDesktopRegionEnvelope({bounds:view.desktopBounds??view.bounds,target:view.camera.target,position:view.camera.position,width,height,fov:camera.fov,
          occluders:measured.occluders,frame:largestHudFreeRect({width,height,occluders:measured.occluders})});
        if(fit){
          camera.setViewOffset(width,height,fit.offsetX,fit.offsetY,width,height);
          return {target,position:new THREE.Vector3(...fit.position)};
        }
      }
    }
    camera.clearViewOffset();return {target,position};
  }
  function focusRegionView(id,index=0) {
    if(!REGIONS[id]||!regionView(id,index))return false;
    leavePassage();
    const view=regionView(id,index);
    if(view?.mythId)myths.seek(view.mythId,view.mythShot||0);
    mythView=null;regionViewIndex=index;focused=id;cameraView='region';select(id);hoverRing.visible=false;
    // The host renders the new regional card before measuring its bounds.
    onViewChange?.(id,index);
    const next=regionPose(id,index);if(!next)return false;
    pose(next.position,next.target);return true;
  }
  function mythPose(id,shotIndex) {
    const shot=mythEpisode(id)?.shots[shotIndex]; if(!shot?.camera)return null;
    if(shot.bounds||['orpheus','sisyphus'].includes(id)||(id==='persephone'&&(shotIndex===1||shotIndex===2))) {
      const player=document.getElementById('myth-player');
      // Initial onFocus precedes the story card's render. The caller's bounded
      // post-render refit reads its final size, including translated captions.
      if(player&&!player.hidden&&getComputedStyle(player).display!=='none') {
        const canvasRect=canvas.getBoundingClientRect(),occluders=[];
        for(const element of document.querySelectorAll('.hud-header,.camera-tools,#world-navigation,#myth-player,.game-dock')) {
          const style=getComputedStyle(element);if(element.hidden||style.display==='none'||style.visibility==='hidden')continue;
          const rect=element.getBoundingClientRect();if(!rect.width||!rect.height)continue;
          occluders.push({left:rect.left-canvasRect.left,right:rect.right-canvasRect.left,top:rect.top-canvasRect.top,bottom:rect.bottom-canvasRect.top});
        }
        const fit=shot.bounds?fitAuthoredMythShot:id==='orpheus'?fitOrpheusShot:id==='sisyphus'?fitSisyphusShot:fitPersephoneShot;
        const fitted=fit({id,shotIndex,width,height,fov:camera.fov,occluders});
        if(fitted){camera.setViewOffset(width,height,fitted.offsetX,fitted.offsetY,width,height);return fitted;}
      }
    }
    const target=new THREE.Vector3(...shot.camera.target),position=new THREE.Vector3(...shot.camera.position);
    const offset=position.clone().sub(target),aspect=width/height;
    if(aspect<.85) {
      const bounds=mythSubjectBounds(id,shotIndex);
      if(shot.portraitOffset)offset.set(...shot.portraitOffset);
      if(id==='persephone')offset.set(shotIndex===1?-.2:shotIndex===2?-.08:.1,.55,1);
      // The new western grove must not sit between the phone camera and
      // Orpheus/Eurydice; approach their shared stage from the open meadow.
      if(id==='orpheus')offset.set(.2,.55,1);
      if(id==='sisyphus')offset.set(shotIndex===1?.3:.18,.37,1);
      if(bounds)return fitPortraitMyth(bounds,offset);
    }
    camera.clearViewOffset();
    if(aspect<1.35)target.y-=offset.length()*.045;
    return {target,position:target.clone().add(offset)};
  }
  function focusMyth(id,shotIndex=0) {
    if(!Number.isInteger(shotIndex)||shotIndex<0||!mythEpisode(id)?.shots[shotIndex])return false;
    leavePassage();
    // Camera composition and the current moment are independent. Entering a
    // different account starts it; changing its shot keeps the shared time.
    if(mythView?.id!==id)myths.replay(id);
    const next=mythPose(id,shotIndex);if(!next)return false;
    mythView={id,shotIndex};regionViewIndex=null;focused=null;cameraView='myth';select(null);hoverRing.visible=false;
    pose(next.position,next.target);onViewChange?.(null);emitMythNarrative(true);return true;
  }
  function getMythNarrativeState() {
    if(!mythView)return null;
    const state=myths.getNarrativeState(mythView.id);
    return state&&{...state,playing:motionActive()&&!paused&&!document.hidden,reducedMotion:reducedMotion.matches};
  }
  function emitMythNarrative(force=false) {
    if(!onMythNarrativeChange)return;
    const state=getMythNarrativeState(),key=state?`${state.id}:${state.beatId}:${state.playing}`:'';
    const now=performance.now();
    if(!force&&key===lastNarrativeKey&&now-lastNarrativeNotice<160)return;
    lastNarrativeKey=key;lastNarrativeNotice=now;onMythNarrativeChange(state);
  }
  function seekMythBeat(id,indexOrId) {
    if(mythView?.id!==id||!myths.seekBeat(id,indexOrId))return false;
    emitMythNarrative(true);invalidate();return true;
  }
  function replayMyth(id=mythView?.id) {
    if(mythView?.id!==id||!myths.replay(id))return false;
    emitMythNarrative(true);invalidate();return true;
  }
  function getPassageState() {
    const state=passageState.getState();if(!state)return null;
    const sample=samplePassage(state.id,state.progress,{reverse:state.reverse});
    const route=getPassage(state.id);
    const endpoints=[route.from,route.to].map(id=>{
      const portal=WORLD_PORTALS.find(portal=>portal.id===id),projected=new THREE.Vector3(...portal.position).add(new THREE.Vector3(0,2,0)).project(camera);
      return {id,levelId:portal.levelId,elevation:portal.position[1],x:(projected.x*.5+.5)*width,y:(-projected.y*.5+.5)*height,visible:projected.z>-1&&projected.z<1&&Math.abs(projected.x)<.92&&Math.abs(projected.y)<.88};
    });
    return {...state,levelId:sample.levelId,elevation:sample.floor[1],endpoints,motion:motionActive()&&!paused&&!document.hidden};
  }
  function emitPassage(force=false) {
    if(!onPassageChange||(!force&&performance.now()-lastPassageNotice<160))return;
    lastPassageNotice=performance.now();onPassageChange(getPassageState());
  }
  function applyPassagePose(refit=false) {
    const state=passageState.getState();if(!state)return;
    const sample=samplePassage(state.id,state.progress,{reverse:state.reverse});
    passages.setProgress(state.id,state.reverse?1-state.progress:state.progress,{visible:state.mode==='section'});
    if(state.mode==='walk') {
      camera.position.set(...sample.position);controls.target.set(...sample.target);
    } else if(refit) {
      const view=state.mode==='surface'?passageSurfaceView(state.id,width/height):passageOverview(state.id,width/height);
      const target=new THREE.Vector3(...view.target),back=new THREE.Vector3(...view.position).sub(target).normalize();
      const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
      const frame=passageFrame(),tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
      let distance=12;
      for(let i=0;i<8;i++) {
        const point=new THREE.Vector3(view.bounds[i&1?1:0][0],view.bounds[i&2?1:0][1],view.bounds[i&4?1:0][2]).sub(target);
        distance=Math.max(distance,point.dot(back)+Math.abs(point.dot(right))/(tan*(width/height)*(frame.right-frame.left)/width),point.dot(back)+Math.abs(point.dot(up))/(tan*(frame.bottom-frame.top)/height));
      }
      controls.target.copy(target);camera.position.copy(target).addScaledVector(back,distance*1.07);
    }
    if(refit) {
      const frame=passageFrame();camera.setViewOffset(width,height,width/2-(frame.left+frame.right)/2,height/2-(frame.top+frame.bottom)/2,width,height);
    }
    camera.lookAt(controls.target);camera.updateMatrixWorld();dirty=true;cameraChangePending=true;
    canvas.dataset.passage=state.id;canvas.dataset.passageMode=state.mode;
    canvas.dataset.passageProgress=state.progress.toFixed(6);canvas.dataset.passageFloor=sample.floor.map(value=>value.toFixed(5)).join(',');
  }
  function passageFrame() {
    const rect=canvas.getBoundingClientRect(),blocked=[];
    for(const element of document.querySelectorAll('.hud-header,#passage-player,.game-dock')) {
      if(element.hidden||getComputedStyle(element).display==='none')continue;
      const r=element.getBoundingClientRect();
      if(r.width&&r.height)blocked.push({left:r.left-rect.left,right:r.right-rect.left,top:r.top-rect.top,bottom:r.bottom-rect.top});
    }
    return largestHudFreeRect({width,height,occluders:blocked,margin:16})||{left:16,right:width-16,top:120,bottom:height*.5};
  }
  function focusPassage(id,options={}) {
    if(!getPassage(id))return false;
    if(!passageState.getState()) {
      passageReturnPose={position:camera.position.clone(),target:controls.target.clone()};
      legacyVisibility=legacyWorldRoots.map(root=>root.visible);
    }
    passageState.enter(id,options);cameraFlight=null;mythView=null;regionViewIndex=null;focused=null;cameraView='passage';
    controls.enabled=false;controls.enableDamping=false;legacyWorldRoots.forEach(root=>{root.visible=false;});selectedRing.visible=false;hoverRing.visible=false;
    const state=passageState.getState();passages.setLayer(state.mode==='walk'?'interior':state.mode,id);
    applyPassagePose(true);onViewChange?.(null);emitPassage(true);emitMythNarrative(true);emitCameraState(true);invalidate();return true;
  }
  function setPassageMode(mode) {
    if(!passageState.setMode(mode))return false;
    const state=passageState.getState();passages.setLayer(mode==='walk'?'interior':mode,state.id);
    applyPassagePose(true);emitPassage(true);invalidate();return true;
  }
  function seekPassage(progress) {
    if(!passageState.seek(progress))return false;
    applyPassagePose();emitPassage(true);invalidate();return true;
  }
  function reversePassage() {
    if(!passageState.reverse())return false;
    applyPassagePose();emitPassage(true);invalidate();return true;
  }
  function playPassage(value=true) {
    if(!passageState.play(value))return false;
    lastTick=null;emitPassage(true);invalidate();return true;
  }
  function refitPassage() {if(cameraView!=='passage')return false;applyPassagePose(true);emitPassage(true);invalidate();return true;}
  function leavePassage() {
    if(!passageState.getState())return;
    passageState.exit();passages.setLayer('underworld');legacyWorldRoots.forEach((root,index)=>{root.visible=legacyVisibility?.[index]??true;});legacyVisibility=null;controls.enabled=true;controls.enableDamping=webgl&&motionActive();
    if(passageReturnPose){camera.position.copy(passageReturnPose.position);controls.target.copy(passageReturnPose.target);passageReturnPose=null;}
    camera.clearViewOffset();delete canvas.dataset.passage;delete canvas.dataset.passageMode;delete canvas.dataset.passageProgress;delete canvas.dataset.passageFloor;emitPassage(true);
  }
  function exitPassage() {
    const state=passageState.getState();if(!state)return false;
    const route=getPassage(state.id),progress=state.reverse?1-state.progress:state.progress;
    const endpoint=WORLD_PORTALS.find(portal=>portal.id===(progress>.5?route.to:route.from));
    leavePassage();focus(endpoint.regionId);return true;
  }
  // Layout changes are bounded by ResizeObserver and a geometry signature;
  // nothing measures regional HUD rectangles on the animation clock.
  function refitRegion() {
    if(destroyed||cameraView!=='region'||!focused||regionViewIndex===null||(width/height>=.85&&!desktopRegionHudEnabled(focused,regionViewIndex,width/height))||!regionView(focused,regionViewIndex)?.bounds)return false;
    const measured=measureRegionHud();
    if(!measured||measured.key===regionHudKey)return false;
    const next=regionPose(focused,regionViewIndex,measured);if(!next)return false;
    pose(next.position,next.target);return true;
  }
  function refitMyth() {
    const player=document.getElementById('myth-player');
    if(destroyed||cameraView!=='myth'||!mythView||!player||player.hidden||getComputedStyle(player).display==='none')return false;
    const needsDesktopFit=Boolean(mythEpisode(mythView.id)?.shots[mythView.shotIndex]?.bounds)||['orpheus','sisyphus'].includes(mythView.id)||(mythView.id==='persephone'&&[1,2].includes(mythView.shotIndex));
    if(width/height>=.85&&!needsDesktopFit)return false;
    const next=mythPose(mythView.id,mythView.shotIndex);if(!next)return false;
    pose(next.position,next.target);return true;
  }
  function resetCamera() {
    leavePassage();mythView=null; regionViewIndex=null; camera.clearViewOffset(); focused = null; cameraView = 'overview'; pose(overviewPosition(), overviewTarget);
    onViewChange?.(null);
  }
  function zoom(delta) {
    if(cameraView==='passage')return;
    if (!Number.isFinite(Number(delta)) || !Number(delta)) return;
    cameraFlight = null;
    const offset = camera.position.clone().sub(controls.target);
    const distance = THREE.MathUtils.clamp(offset.length() * (delta > 0 ? 1 / 1.25 : 1.25), controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).add(offset.setLength(distance));
    controls.update(); emitLabels(); emitCameraState(true); invalidate();
  }
  function clearFocusForPan() {
    if (focused === null && cameraView === 'free') return;
    mythView=null;regionViewIndex=null;camera.clearViewOffset();focused = null; cameraView = 'free';
    onViewChange?.(null); emitLabels(); emitCameraState(true);
  }
  function pan(dx = 0, dz = 0) {
    if(cameraView==='passage')return;
    if (!Number.isFinite(dx) || !Number.isFinite(dz) || (!dx && !dz)) return;
    cameraFlight = null; clearFocusForPan();
    const distance = camera.position.distanceTo(controls.target), step = Math.max(1.25, distance * 0.055);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0); right.y = 0; right.normalize();
    const forward = new THREE.Vector3().crossVectors(right, camera.up).normalize(); forward.y = 0; forward.normalize();
    const offset = right.multiplyScalar(dx * step).addScaledVector(forward, dz * step);
    controls.target.add(offset); camera.position.add(offset); controls.update(); invalidate();
  }
  function setNavigationMode(mode) {
    navigationMode = mode === 'orbit' ? 'orbit' : 'pan';
    if(navigationMode==='pan') {
      // Clear only the pending damping delta before locking. The authored
      // view is retained; gestures cannot leave a residual turn after lock.
      const position=camera.position.clone(),target=controls.target.clone(),damping=controls.enableDamping;
      controls.enableDamping=false;controls.update();
      camera.position.copy(position);controls.target.copy(target);controls.update();
      controls.enableDamping=damping;
    }
    controls.enableRotate=navigationMode==='orbit';
    controls.mouseButtons.LEFT = navigationMode === 'orbit' ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    controls.touches.ONE = navigationMode === 'orbit' ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN;
    canvas.dataset.navigation = navigationMode; emitCameraState(true);
  }
  function startInteraction() { cameraFlight = null; userNavigating = true; interactionTarget.copy(controls.target); }
  function endInteraction() { userNavigating = false; }
  controls.addEventListener('start', startInteraction);
  controls.addEventListener('end', endInteraction);
  function resize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect(); width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    const mode = mobile.matches ? 'mobile' : 'desktop', firstFrame = framingMode === null;
    camera.aspect = width / height;
    const nextFov = worldCameraFov(camera.aspect), lensChanged = nextFov !== camera.fov;
    camera.fov = nextFov;
    const overview = fitWorldOverview({ bounds: WORLD_BOUNDS, target: overviewTarget,
      offset: mobile.matches ? mobileOffset : overviewOffset, aspect: camera.aspect, fov: camera.fov });
    fittedOverviewPosition.copy(overview.position);
    controls.maxDistance = overview.maxDistance; camera.far = overview.far;
    if(cameraView==='passage') {
      applyPassagePose(true);
    } else if (cameraView==='myth'&&mythView) {
      const next=mythPose(mythView.id,mythView.shotIndex);if(next)pose(next.position,next.target,false);
    } else if (focused && regionViewIndex !== null) {
      const next=regionPose(focused,regionViewIndex);if(next)pose(next.position,next.target,false);
    } else if (focused) {
      const next = focusPose(focused); pose(next.position, next.target, false);
    } else if (cameraView==='overview') {
      setOverviewPose();
    } else if (firstFrame || mode !== framingMode || lensChanged) {
      if (cameraView === 'arrival') setArrivalPose();
    }
    framingMode = mode;
    camera.updateProjectionMatrix(); if(cameraView!=='passage')controls.update(); renderer.setSize(width, height, false); vectorMotion?.setSize(width, height);
    if (fallbackElement) { fallbackElement.style.width = width + 'px'; fallbackElement.style.height = height + 'px'; }
    emitLabels(); emitCameraState(true); invalidate();
    if(cameraView==='passage')emitPassage(true);
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas); resize();
  const regionHudObserver=new ResizeObserver(refitRegion);
  document.querySelectorAll(regionHudSelector).forEach(element=>regionHudObserver.observe(element));

  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), pointers = new Set();
  let down = null, dragging = false;
  function pick(event) {
    if(cameraView==='passage')return null;
    const rect = canvas.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return pickWorldTarget(raycaster.intersectObjects(hitTargets, false), focused);
  }
  function hover(id) {
    if (hovered === id) return;
    hovered = id; ringAt(hoverRing, id); hoverRing.visible = Boolean(REGIONS[id]) && id !== selected;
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
    return { renderer: webgl ? 'webgl' : 'svg', webgl, revision: THREE.REVISION, regions: WORLD_PLACES.length, detailedRegions: WORLD_PLACES.filter(place=>place.status==='ready').length, souls: population.getInfo().total + 12, population: population.getInfo(), architecture:architecture.getInfo(),myths:myths.getInfo(),shadesLandscape:shadesLandscape.getInfo(),shadesWaters:shadesWaters.getInfo(),depths:depthsEnvironments.getInfo(),blessed:blessedEnvironments.getInfo(),punishmentLandscapes:punishmentLandscapes.getInfo(),memory:memoryEnvironments.getInfo(),boundaries:boundaryEnvironments.getInfo(), regionalDetails:regionalDetails.getInfo(), royalExpansion:royalExpansion.getInfo(), storyExpansion:storyExpansion.getInfo(),passages:passages.getInfo(), worldWidth: WORLD_METRICS.width, worldDepth: WORLD_METRICS.depth, humanHeight: WORLD_METRICS.ordinarySoulHeight, tartarusDepth: WORLD_METRICS.tartarusDepth, focused, view: cameraView,regionViewIndex,mythId:mythView?.id||null,shotIndex:mythView?.shotIndex??null, navigationMode, cameraDistance: Math.round(camera.position.distanceTo(controls.target)), motion: motionActive(), reducedMotion: reducedMotion.matches, staticPose: !motionActive(), renderMilliseconds: Math.round(renderMilliseconds), triangles: webgl ? renderer.info.render.triangles : renderer.info.render.faces, vectorMotion: vectorMotion?.getInfo(), livingWorld:{utc:new Date(livingStamp).toISOString(),ferry:ferryPose(livingStamp).state,ferryTransform:{position:boat.position.toArray(),rotation:[boat.rotation.x,boat.rotation.y,boat.rotation.z],oar:[oar.rotation.x,oar.rotation.y]},creatures:livingCreatures.getInfo()} };
  }
  function animate(now) {
    frame = 0; if (destroyed || paused || document.hidden) return;
    updatingFrame = true;
    if (cameraFlight) {
      if (cameraFlight.lastFrame !== null) cameraFlight.elapsed += Math.min(150, Math.max(0, now - cameraFlight.lastFrame));
      cameraFlight.lastFrame = now;
      const progress = Math.min(1, cameraFlight.elapsed / cameraFlight.duration);
      sampleWorldFlight(cameraFlight, progress, camera.position, controls.target);
      dirty = true; cameraChangePending = true;
      if (progress === 1) cameraFlight = null;
    }
    // Avoid polar-angle clamps or leftover damping bending an authored flight.
    // A pointer interaction cancels it immediately and restores free controls.
    if (!cameraFlight&&cameraView!=='passage') controls.update();
    const x = THREE.MathUtils.clamp(controls.target.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX), z = THREE.MathUtils.clamp(controls.target.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
    camera.position.x += x - controls.target.x; camera.position.z += z - controls.target.z;
    controls.target.x = x; controls.target.z = z; camera.lookAt(controls.target);
    const moving = motionActive();let staticDue = dirty || !ready;
    if (!webgl && ((staticDue && now - lastStaticFrame < 80) || (!staticDue && moving && now - lastMovingFrame < 1000 / 15))) { updatingFrame = false; frame = requestAnimationFrame(animate); return; }
    if (!staticDue && !moving) { updatingFrame = false; lastTick = null; return; }
    const delta=moving&&lastTick!==null?Math.min(0.15,Math.max(0,(now-lastTick)/1000)):0;
    elapsed+=delta;
    lastTick = moving ? now : null;
    livingStamp=livingClock.read(moving);
    updateWorldFrame(livingStamp, elapsed);
    if(passageState.advance(delta,moving)){applyPassagePose();staticDue=true;emitPassage();}
    emitMythNarrative();
    const started = performance.now();
    try {
      if (webgl) {
        const fog = worldFogRange(camera.position.distanceTo(controls.target), cameraView === 'overview' || cameraView === 'free' ? { bounds: WORLD_BOUNDS, position: camera.position, target: controls.target } : undefined);
        scene.fog.near = fog.near; scene.fog.far = fog.far;
        renderer.render(scene, camera);
      }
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
    // A paused scene may never schedule another frame. Flush the final camera
    // notification before marking the render settled, even inside the throttle.
    if (cameraChangePending) emitCameraState(!moving && !cameraFlight);
    if (!cameraFlight) canvas.setAttribute('aria-busy', 'false');
    if (!ready) { ready = true; onReady?.(getInfo()); }
    updatingFrame = false; if (moving || dirty || cameraFlight) frame = requestAnimationFrame(animate);
  }
  function start() { if (!destroyed && !paused && !document.hidden && !frame) frame = requestAnimationFrame(animate); }
  function setPaused(value) { paused = Boolean(value); lastTick = null; if (cameraFlight) cameraFlight.lastFrame = null; if (paused && frame) { cancelAnimationFrame(frame); frame = 0; } else start(); emitMythNarrative(true); emitPassage(true); }
  function refreshMotion() { const enabled = motionActive(); if (!enabled && cameraFlight) { controls.target.copy(cameraFlight.target); camera.position.copy(cameraFlight.position); cameraFlight = null; } controls.enableDamping = webgl && enabled && cameraView!=='passage'; lastTick = null; canvas.dataset.motion = enabled ? 'playing' : 'paused'; onMotionChange?.(enabled); emitMythNarrative(true);emitPassage(true); invalidate(); }
  function setMotion(value) { motionOverride = typeof value === 'boolean' ? value : null; refreshMotion(); }
  function visibilityChange() { lastTick = null; if (cameraFlight) cameraFlight.lastFrame = null; if (document.hidden) { if (frame) cancelAnimationFrame(frame); frame = 0; } else start(); }
  function contextLost(event) { event.preventDefault(); setPaused(true); onError?.(new Error('The graphics context was interrupted. The codex and destinations remain available.')); }
  reducedMotion.addEventListener('change', refreshMotion); document.addEventListener('visibilitychange', visibilityChange);
  if (webgl) canvas.addEventListener('webglcontextlost', contextLost);
  initialized = true; refreshMotion(); start();

  function destroy() {
    if (destroyed) return;
    destroyed = true; if (frame) cancelAnimationFrame(frame);
    controls.removeEventListener('change', controlsChanged); controls.removeEventListener('start', startInteraction); controls.removeEventListener('end', endInteraction); controls.dispose(); resizeObserver.disconnect(); regionHudObserver.disconnect();
    reducedMotion.removeEventListener('change', refreshMotion); document.removeEventListener('visibilitychange', visibilityChange);
    canvas.removeEventListener('webglcontextlost', contextLost);
    Object.entries(pointerHandlers).forEach(([event, handler]) => canvas.removeEventListener(event, handler)); vectorMotion?.destroy();
    population.dispose();myths.dispose();passages.dispose();livingCreatures.dispose();regionalEnvironments.forEach(environment=>environment.dispose());regionalDetails.dispose();
    const disposedGeometries = new Set(), disposedMaterials = new Set();
    scene.traverse((object) => {
      if (object.geometry && !disposedGeometries.has(object.geometry)) { object.geometry.dispose(); disposedGeometries.add(object.geometry); }
      for (const material of Array.isArray(object.material) ? object.material : object.material ? [object.material] : []) if (!disposedMaterials.has(material)) { material.dispose(); disposedMaterials.add(material); }
    });
    materials.forEach((material) => { if (!disposedMaterials.has(material)) material.dispose(); }); renderer.dispose?.(); fallbackElement?.remove();
    delete canvas.dataset.renderer; delete canvas.dataset.motion; delete canvas.dataset.navigation;delete canvas.dataset.passage;delete canvas.dataset.passageMode;delete canvas.dataset.passageProgress;delete canvas.dataset.passageFloor;
  }
  return { select, focus, focusMyth, refitMyth, getMythNarrativeState, seekMythBeat, replayMyth, focusPassage, getPassageState, setPassageMode, seekPassage, reversePassage, playPassage, refitPassage, exitPassage, focusRegionView, refitRegion, resetCamera, zoom, pan, setNavigationMode, setMotion, setPaused, destroy, getInfo, getFerryPassengerInfo };
}
