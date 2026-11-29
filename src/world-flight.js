import * as THREE from 'three';
import { REGIONS, WORLD_METRICS, WORLD_BOUNDS } from './world-layout.js';

const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const inDepths = target => target.y < -5 &&
  Math.hypot((target.x - REGIONS.tartarus.x) / 52, (target.z - REGIONS.tartarus.z) / 45) < 1;

// Authored travel, not a terrain collision simulation. Long journeys rise at
// their source, cross above the inhabited landscape, then approach the subject.
// A below-ground camera leaves through its own opening before moving sideways.
// Nearby compositions retain a simple, shorter move.
export function createWorldFlight({ fromPosition, fromTarget, position, target }) {
  const first = { position: fromPosition.clone(), target: fromTarget.clone() };
  const last = { position: position.clone(), target: target.clone() };
  const horizontal = Math.hypot(target.x - fromTarget.x, target.z - fromTarget.z);
  const changingDepths = inDepths(fromTarget) !== inDepths(target);
  const crossing = horizontal > 76 || changingDepths;
  const points = [first];

  if (crossing) {
    const clearance = WORLD_BOUNDS.maxY + 28;
    for (const end of [first, last]) {
      const above = {
        position: end.position.clone(),
        target: end.target.clone(),
      };
      above.position.y = Math.max(above.position.y, clearance);
      above.target.y = Math.max(above.target.y, WORLD_METRICS.mainLandY + 8);
      const previous = points.at(-1);
      if (above.position.distanceTo(previous.position) > .01 || above.target.distanceTo(previous.target) > .01) points.push(above);
    }
  }
  const previous = points.at(-1);
  if (last.position.distanceTo(previous.position) > .01 || last.target.distanceTo(previous.target) > .01) points.push(last);
  // A repeated selection can legitimately have no distance to travel.
  if (points.length === 1) points.push(last);

  const lengths = points.slice(1).map((point, i) => Math.max(1,
    point.position.distanceTo(points[i].position), point.target.distanceTo(points[i].target)));
  const sum = lengths.reduce((total, value) => total + value, 0);
  let cursor = 0;
  const segments = lengths.map((length, i) => {
    const start = cursor;
    cursor += length / sum;
    return { from: points[i], to: points[i + 1], start, end: cursor };
  });
  segments.at(-1).end = 1;
  return {
    position: last.position, target: last.target, segments,
    kind: crossing ? 'crossing' : 'local',
    duration: crossing ? Math.min(2100, 1400 + horizontal * 1.3) : 850,
  };
}

// Outputs are caller-owned so animation does not allocate vectors each frame.
export function sampleWorldFlight(flight, progress, outPosition, outTarget) {
  const t = THREE.MathUtils.clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
  const segment = flight.segments.find(part => t <= part.end) || flight.segments.at(-1);
  const local = smooth(THREE.MathUtils.clamp((t - segment.start) / (segment.end - segment.start), 0, 1));
  outPosition.lerpVectors(segment.from.position, segment.to.position, local);
  outTarget.lerpVectors(segment.from.target, segment.to.target, local);
  return t === 1;
}
