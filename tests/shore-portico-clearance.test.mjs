import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS, PROCESSION_ROUTES, CROWD_DISTRICTS, riverCenterZ } from '../src/world-layout.js';
import { preparePopulationRoute, sampleProcession, createPopulationPlan, soulPoseAt } from '../src/population-plan.js';

const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
const region = REGIONS.acheron;
function porticoFootprints() {
  const start = source.indexOf('    // A long Greek portico');
  const end = source.indexOf('\n  });', start);
  assert.ok(start >= 0 && end > start);
  const columns = [], boxes = [];
  new Function('s', 'column', 'box', 'M', source.slice(start, end))(
    {},
    (_, x, z, base, height, radius) => columns.push({
      x: region.x + x * region.scale, z: region.z + z * region.scale, radius: radius * region.scale
    }),
    (_, w, h, d, material, x, y, z) => {
      if (y - h / 2 < 3) boxes.push({
        x: region.x + x * region.scale, z: region.z + z * region.scale, w: w * region.scale, d: d * region.scale
      });
    }, { bone: 1, shade: 2, rock: 3 }
  );
  assert.equal(columns.length, 9);
  assert.equal(boxes.length, 1);
  return { columns, boxes };
}
function clearance(point, {columns, boxes}) {
  return Math.min(
    ...columns.map(c => Math.hypot(point.x-c.x, point.z-c.z)-c.radius-.4),
    ...boxes.map(b => Math.hypot(Math.max(0,Math.abs(point.x-b.x)-b.w/2),
      Math.max(0,Math.abs(point.z-b.z)-b.d/2))-.4)
  );
}
const definition = PROCESSION_ROUTES.find(r => r.id === 'waiting-shore');
test('Waiting-shore procession envelope clears the portico and stays on the southern bank', () => {
  const route = preparePopulationRoute(definition), footprints = porticoFootprints();
  const lanes = Math.floor(route.width / 1.15), limit = (.5-.5/lanes)*route.width*.88+.11;
  let min = Infinity, bank = Infinity;
  for (let i=0;i<=2000;i++) for (let j=0;j<=20;j++) {
    const point = sampleProcession(route,route.length*i/2000,-limit+2*limit*j/20);
    min = Math.min(min,clearance(point,footprints));
    // Southern land shoreline at these X coordinates is river half-width 15.3 + .5.
    bank = Math.min(bank,point.z-riverCenterZ(point.x)-15.8-.4);
  }
  assert.ok(min > 2, 'portico clearance '+min);
  assert.ok(bank > 8, 'south bank clearance '+bank);
  assert.equal(route.width,8);
  assert.deepEqual(route.points.slice(0,2),[[-170,.7,99],[-143,.7,88.5]]);
});
test('330 waiting-shore walkers keep their counts and clear the portico across seeds and times', () => {
  const footprints = porticoFootprints();
  for (const seed of [3173,1,42,20261204,4294967295]) {
    const plan = createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS,seed});
    const crowd = plan.records.filter(r => r.zoneId === definition.id);
    assert.equal(plan.total,4800);
    assert.equal(crowd.length,330);
    assert.equal(definition.speed,.52);
    let min = Infinity;
    for (const rec of crowd) for (const t of [0,20,45,90,115,145,86400,1796342400,1796428800]) {
      min = Math.min(min,clearance(soulPoseAt(rec,t),footprints));
    }
    assert.ok(min > 2,'walker clearance '+min+' seed '+seed);
  }
});
