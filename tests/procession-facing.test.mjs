import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePopulationRoute, sampleProcession } from '../src/population-plan.js';
import { PROCESSION_ROUTES } from '../src/world-layout.js';

const angularGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

test('Procession facing is continuous across every authored joint and reflection in both directions', () => {
  let checks = 0;
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition), period = route.length * 2;
    const boundaries = [0, route.length, period, ...route.cumulative.slice(1, -1).flatMap(d => [d, period - d])];
    for (const d of boundaries) {
      const a = sampleProcession(route, d - 1e-7), b = sampleProcession(route, d + 1e-7);
      assert.ok(angularGap(a.heading, b.heading) < 1e-5, definition.id + ' facing discontinuity at ' + d);
      checks++;
    }
  }
  // Sacred Way now has one additional authored joint, crossed in both directions.
  assert.equal(checks, 40);
});

test('Turning remains local and bounded on authored routes, with straight and reverse facing retained', () => {
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition), period = 2 * route.length;
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i], d = (route.cumulative[i] + route.cumulative[i - 1]) / 2;
      const expected = Math.atan2(b[0] - a[0], b[2] - a[2]);
      assert.ok(angularGap(sampleProcession(route, d).heading, expected) < 1e-9);
      assert.ok(angularGap(sampleProcession(route, period - d).heading, expected + Math.PI) < 1e-9);
    }
    const steps = Math.ceil(period / .05);
    let last = sampleProcession(route, 0);
    for (let i = 1; i <= steps; i++) {
      const p = sampleProcession(route, period * i / steps);
      assert.ok(angularGap(last.heading, p.heading) < .15, definition.id + ' abrupt turn');
      last = p;
    }
  }
});

test('A bearing crossing ±π takes the short arc and repeats deterministically across signed periods', () => {
  const route = preparePopulationRoute({ id: 'angle-seam', points: [[0,0,0],[.1,0,-10],[-.1,0,-20]], width: 2 });
  const joint = route.cumulative[1], period = 2 * route.length;
  assert.ok(angularGap(sampleProcession(route, joint).heading, Math.PI) < .02);
  for (const d of [-1, 0, joint, route.length, period - .4]) {
    const a = sampleProcession(route,d), b = sampleProcession(route,d+period);
    assert.ok(angularGap(a.heading,b.heading) < 1e-9);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z) < 1e-9);
  }
  assert.ok(angularGap(sampleProcession(route,joint-1e-7).heading,sampleProcession(route,joint+1e-7).heading) < 1e-5);
});
