import { createPopulationPlan } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';
import { auditReflectedMeetings, auditCirculation, auditSvgFrozenMeetings } from './procession-clearance-audit.mjs';

const seeds = process.argv.slice(2).map(Number);
if (seeds.some(seed => !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)) throw new RangeError('Seeds must be unsigned 32-bit integers');
const clearance = .65;
const reports = (seeds.length ? seeds : [3173, 1, 20261208]).map(seed => {
  const plan = createPopulationPlan({ routes: PROCESSION_ROUTES, districts: CROWD_DISTRICTS, seed });
  return { seed, clearance, routes: auditReflectedMeetings(plan, clearance), circulation: auditCirculation(plan, clearance), svgFrozen: auditSvgFrozenMeetings(plan, clearance) };
});
console.log(JSON.stringify({ scope: 'reflected opposite-phase and sampled circulation XZ distances, plus SVG moving/frozen phase-alignment witnesses; not continuous minima, mesh or inter-route collisions', reports }, null, 2));
