import { PHASE_FOUR_REGIONS } from './phase-four-layout.js';
import { PHASE_FIVE_BOUNDS, PHASE_FIVE_REGIONS } from './phase-five-layout.js';
// Authored design units, never a canonical ancient map or historical distance.
// Ordinary souls retain their 1.7-unit human scale as the country expands.
export const WORLD_BOUNDS = PHASE_FIVE_BOUNDS;
export const WORLD_METRICS = Object.freeze({ width: WORLD_BOUNDS.maxX-WORLD_BOUNDS.minX, depth: WORLD_BOUNDS.maxZ-WORLD_BOUNDS.minZ, ordinarySoulHeight: 1.7, tartarusDepth: 72, mainLandY: 3.4 });
export const RIVER = Object.freeze({ minX: -245, maxX: 245, waterY: -1.2, halfWidth: 15 });
export const riverCenterZ = (x) => 67 + Math.sin(x * 0.018) * 12;
// The atlas and the native landforms share these exact shorelines. The three
// islands and their positions are authored geography, not an ancient-map claim.
export const ISLAND_LANDFORMS = Object.freeze([
  { id: 'central-hero-island', x: -279, z: -147, radiusX: 25, radiusZ: 24, top: 9.2 },
  { id: 'western-harvest-island', x: -310, z: -186, radiusX: 17, radiusZ: 17, top: 6.1 },
  { id: 'northern-blessed-island', x: -256, z: -195, radiusX: 15, radiusZ: 17, top: 11.4 },
].map(island => Object.freeze({
  ...island,
  outline: Object.freeze(Array.from({ length: 16 }, (_, i) => {
    const angle = i * Math.PI / 8, radius = 1 + .075 * Math.sin(i * 2.9);
    return Object.freeze([island.x + Math.cos(angle) * island.radiusX * radius,
      island.z + Math.sin(angle) * island.radiusZ * radius]);
  })),
})));
export const REGIONS = Object.freeze({
  threshold: { x: -130, z: 105, y: 0.6, height: 28, radius: 21, span: 68, scale: 3.5 },
  acheron: { x: -88, z: riverCenterZ(-88), y: -1.2, height: 6, radius: 23, span: 68, scale: 1 },
  'cerberus-gate': { x: -38, z: 28, y: 3.4, height: 25, radius: 32, span: 112, scale: 3.2 },
  judgement: { x: 24, z: -14, y: 3.4, height: 23, radius: 26, span: 86, scale: 3.5 },
  asphodel: { x: -92, z: -48, y: 3.4, height: 10, radius: 52, span: 150, scale: 6.5 },
  palace: { x: 20, z: -125, y: 25, height: 76, radius: 42, span: 152, scale: 6.4 },
  tartarus: { x: 139, z: 5, y: -30, height: 16, radius: 43, span: 140, scale: 1 },
  elysium: { x: -155, z: -128, y: 16, height: 34, radius: 42, span: 136, scale: 5.4 },
  'night-house': { x: 156, z: -115, y: 18, height: 67, radius: 42, span: 144, scale: 6.0 },
  'persephone-garden': { x: -199, z: -10, y: 3.4, height: 33, radius: 32, span: 90, scale: 1 },
  styx: { x: 103, z: -178, y: 3.4, height: 48, radius: 27, span: 100, scale: 1 },
  cocytus: { x: -214, z: -66, y: 3.4, height: 18, radius: 24, span: 75, scale: 1 },
  'titan-prison': { x: 139, z: -7, y: -62, height: -18, radius: 31, span: 90, scale: 1 },
  phlegethon: { x: 211, z: 13, y: 3.4, height: 23, radius: 25, span: 80, scale: 1 },
  punishments: { x: 140, z: -46, y: 3.4, height: 18, radius: 54, span: 150, scale: 1 },
  'sisyphus-slope': { x: 101, z: -53, y: 3.4, height: 14, radius: 16, span: 54, scale: 1 },
  'tantalus-pool': { x: 155, z: -52, y: 3.4, height: 12, radius: 15, span: 50, scale: 1 },
  'isles-blessed': { x: -281, z: -153, y: 8, height: 30, radius: 55, span: 160, scale: 1 },
  'unburied-shore': { x: -204, z: 113, y: 0.6, height: 10, radius: 26, span: 78, scale: 1 },
  ...PHASE_FOUR_REGIONS,
  ...PHASE_FIVE_REGIONS,
});
// These public routes also constrain the crowd simulation to existing ground.
export const PROCESSION_ROUTES = Object.freeze([
  // The shared road deck rises above the southern reference plane. Keep
  // the root above its actual surface even at the low point of the gait.
  { id: 'entrance-procession', points: [[-164, 0.725, 137], [-145, 0.725, 128], [-130, 0.725, 120]], width: 8, count: 160, speed: 0.7, bobAmplitude: .015, circulation: { pairs: 3, radius: .6, pitch: 2.4, svgDedicatedTrack: true } },
  // Clear both the Acheron portico and the low flank of the threshold boulder.
  // Move only the middle waypoint toward the river; retain the dry-bank margin.
  { id: 'waiting-shore', points: [[-170, 0.7, 99], [-143, 0.7, 88.5], [-120, 0.7, 86], [-105, 0.7, 85]], width: 8, count: 330, speed: 0.52, terminalClearance: 5, circulation: { pairs: 3, radius: .6, pitch: 2.4, svgDedicatedTrack: true } },
  // Keep the procession on the approach, clear of the raised gate stairs and side plinth.
  { id: 'crossing-to-gate', points: [[-77, 3.5, 34], [-65, 3.5, 32], [-56, 3.5, 32]], width: 7, count: 180, speed: 0.61, circulation: { pairs: 3, radius: .65, pitch: 2.4, svgDedicatedTrack: true, svgStaticRows: [-3,-2.2,-1.4,1.4,2.2,3] } },
  // Route the 330 walkers around the northern side of the avenue: the old
  // termini entered the gate and court stairs. Keep the architecture intact.
  { id: 'sacred-way', points: [[-56, 3.5, 5], [-46, 3.5, -5], [-32, 3.5, -8.5], [-20, 3.5, -6], [-10, 3.5, -3]], width: 10, count: 330, speed: 0.6, circulation: { pairs: 3, radius: .6, pitch: 2.4, svgDedicatedTrack: true, svgStaticRows: [-4,-2.9,-1.8,1.8,2.9,4] } },
  // Start west of the court's outer plinths rather than inside the masonry.
  { id: 'asphodel-walk', points: [[-11, 3.5, -14], [-25, 3.5, -19], [-51, 3.5, -34], [-72, 3.5, -49]], width: 9, count: 380, speed: 0.38, circulation: { pairs: 3, radius: .6, pitch: 2.4, svgDedicatedTrack: true } },
  // Turn before the raised court stairs and side plinths.
  { id: 'court-procession', points: [[58, 3.5, 29], [51, 3.5, 15], [45, 3.5, 8], [41, 3.5, 5]], width: 9, count: 250, speed: 0.49, circulation: { pairs: 3, radius: .65, pitch: 2.4, svgDedicatedTrack: true, svgStaticRows: [-3.1,-2.3,-1.5,1.5,2.3,3.1] } },
]);
export const CROWD_DISTRICTS = Object.freeze([
  // Reserve the authored Hermes guide (including his gesturing arm) and six
  // nearby shades in shades-landscape.js; these are stationary scene actors.
  { id: 'asphodel-shades', x: -106, z: -39, y: 3.55, radiusX: 54, radiusZ: 28, count: 1650, staticClearance: .75, staticClearanceDirections: 64, excludeRoutes: ['asphodel-walk'], routeClearance: .7, exclusions: [
    { x: -77, z: -48, radius: 2.2 },
    ...[[-80,-44],[-83,-42],[-85,-46],[-71,-53],[-69,-56],[-89,-51]].map(([x,z]) => ({ x, z, radius: 1.05 })),
  ] },
  // Keep the northern shades east of the authored Orpheus court footprint.
  // Exclude the surveyed Elysian apron fringe: the reference floor is flat,
  // but the actual relief triangles rise into the robe in this corner.
  { id: 'asphodel-north', x: -82, z: -84, y: 3.55, radiusX: 30, radiusZ: 17, count: 540, staticClearance: .75,
    exclusions: [{ x: -114, z: -91, radius: 7.5 }] },
  { id: 'court-gathering', x: 43, z: 24, y: 3.55, radiusX: 30, radiusZ: 17, count: 650, staticClearance: .75, excludeRoutes: ['court-procession'], routeClearance: .7 },
  // Leave the walking approach free of stationary bodies, not just its dock end.
  { id: 'arrival-shore', x: -175, z: 115, y: 0.75, radiusX: 28, radiusZ: 17, count: 330, staticClearance: .75,
    excludeRoutes: ['waiting-shore'], routeClearance: .7 },
]);
