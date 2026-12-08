// Offline P0 diagnostic: exact opposite-phase meetings on reflected processions.
// Distances are horizontal centre-to-centre proxies, not mesh intersection tests.
import { soulPoseAt, circulationPeriod } from '../src/population-plan.js';

const mod = (x, n) => ((x % n) + n) % n;

export function auditReflectedMeetings(plan, clearance = .65) {
  if (!Number.isFinite(clearance) || clearance <= 0) throw new RangeError('Positive clearance required');
  return plan.routes.filter(route => !route.circulation).map(route => {
    const members = plan.records.filter(p => p.route === route);
    if (members.some(p => p.speed !== route.speed)) throw new Error('Audit requires synchronized route speed: ' + route.id);
    if (!(route.length > 0) || !Number.isFinite(route.length) || !Number.isFinite(route.speed) || route.speed < 0) throw new Error('Invalid route: ' + route.id);
    const period = 2 * route.length;
    let testedPairs = 0, closePairs = 0, coincidentPhasePairs = 0, minimum = null;
    // A stationary procession has no reflected meetings. Do not divide by zero.
    if (route.speed > 0) for (let i = 0; i < members.length; i++) {
      const a = members[i];
      for (let j = i + 1; j < members.length; j++) {
        const b = members[j];
        const phaseGap = mod(a.distance - b.distance, period);
        if (Math.min(phaseGap, period - phaseGap) < 1e-8) {
          coincidentPhasePairs++;
          continue;
        }
        // Equal reflected distance means (a.phase + b.phase) = 0 mod 2L.
        // Check both alternating meeting positions during one full phase cycle:
        // the lane normals can shrink differently at the two positions.
        const first = mod(-a.distance - b.distance, period) / (2 * route.speed);
        let witness = null;
        for (const seconds of [first, first + route.length / route.speed]) {
          const p = soulPoseAt(a, seconds), q = soulPoseAt(b, seconds);
          const distance = Math.hypot(p.x - q.x, p.z - q.z);
          if (!Number.isFinite(distance)) throw new Error('Nonfinite pose: ' + a.id + ' / ' + b.id);
          if (!witness || distance < witness.distance) witness = { a: a.id, b: b.id, seconds, distance };
        }
        testedPairs++;
        if (witness.distance < clearance) closePairs++;
        if (!minimum || witness.distance < minimum.distance) minimum = witness;
      }
    }
    return { routeId: route.id, members: members.length, testedPairs, closePairs, coincidentPhasePairs, minimum };
  });
}

// Sample actual runtime poses of circulating cohorts separately; the reflected
// phase equation is not valid for these records. This is a sampled XZ proxy,
// not a continuous collision proof or an SVG baked-cohort clearance test.
export function auditCirculation(plan, clearance = .65, step = .1) {
  if (!Number.isFinite(clearance) || clearance <= 0 || !Number.isFinite(step) || step <= 0)
    throw new RangeError('Positive clearance and sampling step required');
  return plan.routes.filter(route => route.circulation).map(route => {
    const members = plan.records.filter(p => p.route === route);
    if (members.some(p => p.speed !== route.speed)) throw new Error('Audit requires synchronized route speed: ' + route.id);
    const period = circulationPeriod(route), frames = route.speed > 0 ? Math.ceil(period / step) : 1;
    const close = new Set();
    let minimum = null, minSquared = Infinity;
    for (let frame = 0; frame < frames; frame++) {
      const seconds = route.speed > 0 ? frame * period / frames / route.speed : 0;
      const positions = members.map(p => soulPoseAt(p, seconds));
      for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) {
        const a = positions[i], b = positions[j];
        const squared = (a.x-b.x)**2 + (a.z-b.z)**2;
        if (!Number.isFinite(squared)) throw new Error('Nonfinite circulation pose');
        if (squared < clearance**2) close.add(i * members.length + j);
        if (squared < minSquared) {
          minSquared = squared;
          minimum = { a: members[i].id, b: members[j].id, seconds, distance: Math.sqrt(squared) };
        }
      }
    }
    return {routeId: route.id, members: members.length, sampledFrames: frames,
      testedPairs: members.length * (members.length - 1) / 2, closePairs: close.size, minimum};
  });
}
