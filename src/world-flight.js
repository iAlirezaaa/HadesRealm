import * as THREE from 'three';
import { REGIONS, WORLD_METRICS, WORLD_BOUNDS } from './world-layout.js';
import { WORLD_LANDFORMS, PIT_OUTLINE } from './world-geography.js';

const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const inDepths = target => target.y < -5 &&
  Math.hypot((target.x - REGIONS.tartarus.x) / 52, (target.z - REGIONS.tartarus.z) / 45) < 1;
const pitLand = WORLD_LANDFORMS.find(land => land.holes.includes(PIT_OUTLINE));
const inside = (x, z, outline) => {
  let result = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i], b = outline[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
  }
  return result;
};

// Both subjects may be in Tartarus while the overview camera is outside its
// opening. Check the actual top and tapered wall before accepting a local
// straight move. The .99 wall-foot scale matches underworld-scene's land().
function crossesPitRim(from, to) {
  if (Math.min(from.y, to.y) >= pitLand.top) return false;
  const direction = to.clone().sub(from), length = direction.length();
  if (length < .001) return false;
  const topAt = (pitLand.top - from.y) / direction.y;
  if (topAt > 0 && topAt < 1) {
    const x = from.x + direction.x * topAt, z = from.z + direction.z * topAt;
    if (inside(x, z, pitLand.outline) && !inside(x, z, PIT_OUTLINE)) return true;
  }
  const ray = new THREE.Ray(from, direction.normalize()), hit = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  const crosses = (p, q, r) => ray.intersectTriangle(p, q, r, false, hit) &&
    from.distanceTo(hit) > .001 && from.distanceTo(hit) < length - .001;
  for (let i = 0; i < PIT_OUTLINE.length; i++) {
    const [x, z] = PIT_OUTLINE[i], [nx, nz] = PIT_OUTLINE[(i + 1) % PIT_OUTLINE.length];
    a.set(x, pitLand.top, z); b.set(nx, pitLand.top, nz);
    c.set(x * .99, pitLand.holeBottom, z * .99); d.set(nx * .99, pitLand.holeBottom, nz * .99);
    if (crosses(a, c, b) || crosses(b, c, d)) return true;
  }
  return false;
}

// Authored travel, not a terrain collision simulation. Long journeys rise at
// their source, cross above the inhabited landscape, then approach the subject.
// A below-ground camera leaves through its own opening before moving sideways.
// Nearby compositions retain a simple, shorter move unless their camera path
// cuts the solid rim. This does not turn map travel into passage traversal.
export function createWorldFlight({ fromPosition, fromTarget, position, target }) {
  const first = { position: fromPosition.clone(), target: fromTarget.clone() };
  const last = { position: position.clone(), target: target.clone() };
  const horizontal = Math.hypot(target.x - fromTarget.x, target.z - fromTarget.z);
  const changingDepths = inDepths(fromTarget) !== inDepths(target);
  const crossing = horizontal > 76 || changingDepths ||
    (inDepths(fromTarget) && crossesPitRim(fromPosition, position));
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
