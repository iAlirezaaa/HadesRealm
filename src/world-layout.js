// Spatial design in world metres: a project interpretation of the researched
// traditions, never a canonical ancient map. Ordinary souls remain 1.7m tall.
export const WORLD_BOUNDS = Object.freeze({ minX: -245, maxX: 245, minZ: -205, maxZ: 158, minY: -70, maxY: 112 });
export const WORLD_METRICS = Object.freeze({ width: 490, depth: 363, ordinarySoulHeight: 1.7, tartarusDepth: 72, mainLandY: 3.4 });
export const RIVER = Object.freeze({ minX: -245, maxX: 245, waterY: -1.2, halfWidth: 15 });
export const riverCenterZ = (x) => 67 + Math.sin(x * 0.018) * 12;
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
  'unburied-shore': { x: -204, z: 113, y: 0.6, height: 10, radius: 26, span: 78, scale: 1 },
});
// These public routes also constrain the crowd simulation to existing ground.
export const PROCESSION_ROUTES = Object.freeze([
  { id: 'entrance-procession', points: [[-164, 0.7, 137], [-145, 0.7, 128], [-130, 0.7, 120]], width: 8, count: 160, speed: 0.7 },
  { id: 'waiting-shore', points: [[-170, 0.7, 99], [-143, 0.7, 90], [-120, 0.7, 79], [-105, 0.7, 76]], width: 8, count: 330, speed: 0.52 },
  { id: 'crossing-to-gate', points: [[-77, 3.5, 34], [-65, 3.5, 30], [-53, 3.5, 28]], width: 7, count: 180, speed: 0.61 },
  { id: 'sacred-way', points: [[-29, 3.5, 16], [-13, 3.5, 9], [2, 3.5, 2], [18, 3.5, 1]], width: 10, count: 330, speed: 0.6 },
  { id: 'asphodel-walk', points: [[1, 3.5, -14], [-25, 3.5, -19], [-51, 3.5, -34], [-72, 3.5, -49]], width: 9, count: 380, speed: 0.38 },
  { id: 'court-procession', points: [[58, 3.5, 29], [51, 3.5, 15], [45, 3.5, 5], [37, 3.5, 1]], width: 9, count: 250, speed: 0.49 },
]);
export const CROWD_DISTRICTS = Object.freeze([
  { id: 'asphodel-shades', x: -106, z: -39, y: 3.55, radiusX: 54, radiusZ: 28, count: 1650 },
  { id: 'asphodel-north', x: -82, z: -84, y: 3.55, radiusX: 33, radiusZ: 17, count: 540 },
  { id: 'court-gathering', x: 43, z: 24, y: 3.55, radiusX: 30, radiusZ: 17, count: 650 },
  { id: 'arrival-shore', x: -175, z: 115, y: 0.75, radiusX: 28, radiusZ: 17, count: 330 },
]);
