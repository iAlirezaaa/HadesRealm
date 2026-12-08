import { createPopulationPlan } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';
import { auditReflectedMeetings } from './procession-clearance-audit.mjs';

const seeds = process.argv.slice(2).map(Number);
if (seeds.some(seed => !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)) throw new RangeError('Seeds must be unsigned 32-bit integers');
const clearance = .65;
const reports = (seeds.length ? seeds : [3173, 1, 20261208]).map(seed => ({
  seed, clearance,
  routes: auditReflectedMeetings(createPopulationPlan({ routes: PROCESSION_ROUTES, districts: CROWD_DISTRICTS, seed }), clearance),
}));
console.log(JSON.stringify({ scope: 'reflected opposite-phase XZ centre distances; not mesh or inter-route collisions', reports }, null, 2));
