// Deterministic diagnostic plan; independent of rendering and narrative time.
export const FERRY_SAMPLE_SECONDS = Object.freeze([20,45,90,115,145]);

export function repeatedFerrySamples(base) {
  if (!Number.isFinite(base)) throw new TypeError('finite UTC epoch required');
  // Return to the original day last, so a fixed camera can compare retained
  // heap/DOM and the exact same authored poses after intervening days.
  return [1,2,0].flatMap(day => FERRY_SAMPLE_SECONDS.map(sec => ({
    day, sec, stamp: base + day * 86400000 + sec * 1000
  })));
}

// Convert a desired world X/Z target to the public camera pan controls.
// The scene uses a horizontal right vector and cross(right, up) forward.
export function ferryPan(camera, position) {
  const {heading,distance,target} = camera;
  const dx=position[0]-target.x, dz=position[2]-target.z;
  const step=Math.max(1.25,distance*.055);
  if (![heading,distance,dx,dz,step].every(Number.isFinite) || distance<=0)
    throw new TypeError('valid camera pose required');
  return [(dx*Math.cos(heading)-dz*Math.sin(heading))/step,
    (dx*Math.sin(heading)+dz*Math.cos(heading))/step];
}

// Fixed evidence targets from the hand/oar gap investigation, not generic
// phase representatives. Include a separate neutral dock pose as a control.
export const FERRY_GRIP_EVIDENCE = Object.freeze([
  Object.freeze({id:'grip-outbound', stamp:Date.UTC(2026,11,3,0,6,51,200), state:'outbound'}),
  Object.freeze({id:'grip-returning', stamp:Date.UTC(2026,11,3,0,1,52,0), state:'returning'}),
  Object.freeze({id:'grip-docked', stamp:Date.UTC(2026,11,3,0,0,20,0), state:'near-dock'}),
]);
