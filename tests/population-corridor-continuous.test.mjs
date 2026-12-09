import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { architectureFootprints, surveyPopulation } from '../scripts/population-architecture-audit.mjs';
import { preparePopulationRoute, createPopulationPlan } from '../src/population-plan.js';
import { PROCESSION_ROUTES, REGIONS, CROWD_DISTRICTS } from '../src/world-layout.js';

// Every interpolated lateral position is a convex combination of the four
// section corners (bilinear interpolation). This encloses the full lane,
// including endpoint arcs and turns, without assuming a temporal sample rate.
// A square expansion of each masonry AABB conservatively encloses the
// circular root footprint. No claim about exact robe/mesh collisions.
function corridorOverlaps(route, boxes, radius = .4) {
  const hits = [];
  const lateral = route.width * .44;
  const bob = route.bobAmplitude ?? .025;
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i];
    const corners = [i - 1, i].flatMap(j => [-lateral, lateral].map(l => [
      route.points[j][0] + route.laneNormals[j][0] * l,
      route.points[j][2] + route.laneNormals[j][1] * l,
    ]));
    const axes = [[1, 0], [0, 1]];
    // All pair normals include the convex hull's edge normals even for a
    // degenerate or concave authored strip. Extra axes cannot invalidate
    // separation: the projections always contain all four corners.
    for (let j = 0; j < corners.length; j++) for (let k = j + 1; k < corners.length; k++) {
      const dx = corners[k][0] - corners[j][0], dz = corners[k][1] - corners[j][1];
      const length = Math.hypot(dx, dz);
      if (length > 1e-10) axes.push([-dz / length, dx / length]);
    }
    const low = Math.min(a[1], b[1]) - bob;
    // Population record height is 1.5 + random() * .33.
    const high = Math.max(a[1], b[1]) + bob + 1.83;
    for (const box of boxes) {
      if (low >= box.top || high <= box.bottom) continue;
      const separated = axes.some(([x, z]) => {
        const p = corners.map(c => c[0] * x + c[1] * z);
        const center = box.x * x + box.z * z;
        const extent = Math.abs(x) * (box.w / 2 + radius) + Math.abs(z) * (box.d / 2 + radius);
        // Demand positive clearance, allowing no false pass at contact.
        return Math.min(...p) > center + extent + 1e-9 ||
          Math.max(...p) < center - extent - 1e-9;
      });
      if (!separated) hits.push({ segment: i - 1, region: box.region, kind: box.kind });
    }
  }
  return hits;
}

test('Continuous corridor screen catches a thin obstacle between sample positions and ignores vertically separated masonry', () => {
  const route = preparePopulationRoute({ id: 'fixture', points: [[0, 3.5, 0], [10, 3.5, 0]], width: 2 });
  const box = { x: 5.013, z: 0, w: .002, d: .002, bottom: 3.6, top: 4, region: 'fixture', kind: 'wall' };
  assert.equal(corridorOverlaps(route, [box]).length, 1);
  assert.deepEqual(corridorOverlaps(route, [{ ...box, z: 3 }, { ...box, top: 3.4 }, { ...box, bottom: 6, top: 7 }]), []);
});

test('Entire Sacred Way lane envelope clears surveyed gate, court and portico masonry continuously', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  const boxes = architectureFootprints(source);
  assert.equal(boxes.length, 52);
  const definition = PROCESSION_ROUTES.find(r => r.id === 'sacred-way');
  const route = preparePopulationRoute(definition);
  assert.equal(route.count, 330);
  assert.ok((route.circulation.pairs - 1) * route.circulation.pitch / 2 + route.circulation.radius <= route.width * .44);
  assert.ok(route.circulation.svgStaticRows.every(l => Math.abs(l) <= route.width * .44));
  const legacy = preparePopulationRoute({ ...definition, points: [[-29,3.5,16],[-13,3.5,11],[2,3.5,5.7],[18,3.5,1]] });
  const oldHits = corridorOverlaps(legacy, boxes);
  assert.ok(oldHits.some(h => h.region === 'cerberus-gate'));
  assert.ok(oldHits.some(h => h.region === 'judgement'));
  assert.deepEqual(corridorOverlaps(route, boxes), []);
});

test('All six procession lane envelopes clear the surveyed masonry, including SVG static rows', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  const boxes = architectureFootprints(source);
  assert.equal(boxes.length, 52);
  assert.equal(PROCESSION_ROUTES.length, 6);
  let segments = 0;
  let population = 0;
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    const c = route.circulation;
    assert.ok(c, route.id);
    assert.ok((c.pairs - 1) * c.pitch / 2 + c.radius <= route.width * .44, route.id);
    assert.ok((c.svgStaticRows ?? []).every(l => Math.abs(l) <= route.width * .44), route.id);
    assert.deepEqual(corridorOverlaps(route, boxes), [], route.id);
    segments += route.points.length - 1;
    population += route.count;
  }
  assert.equal(segments, 17);
  assert.equal(population, 1630);
});

test('Every authored procession segment detects a thin obstacle at either lateral edge, not just the centerline', () => {
  let probes = 0;
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i];
      const n0 = route.laneNormals[i - 1], n1 = route.laneNormals[i];
      for (const sign of [-1, 1]) {
        const lateral = sign * route.width * .44;
        const box = {
          x: (a[0] + b[0] + (n0[0] + n1[0]) * lateral) / 2,
          z: (a[2] + b[2] + (n0[1] + n1[1]) * lateral) / 2,
          w: .002, d: .002, bottom: (a[1] + b[1]) / 2 + .1,
          top: (a[1] + b[1]) / 2 + .2, region: route.id, kind: 'fixture'
        };
        assert.ok(corridorOverlaps(route, [box]).some(h => h.segment === i - 1), route.id + ':' + i + ':' + sign);
        assert.deepEqual(corridorOverlaps(route, [{ ...box, bottom: 100, top: 101 }]), [], route.id);
        probes++;
      }
    }
  }
  assert.equal(probes, 34);
});

 
// Survey the threshold's fixed masonry, torch hardware and tree trunks
// directly from the authored constructors. Decorative stone/foliage and
// animated flames need separate mesh-level review; do not count them here.
test('Threshold masonry and fixed hardware clear all procession envelopes and sampled populations', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  const start = source.indexOf('  function torch(statics');
  const end = source.indexOf('  // Shore details', start);
  assert.ok(start >= 0 && end > start);
  const g = REGIONS.threshold, boxes = [], statics = {}, moving = {};
  const add = (w,h,d,x,y,z,kind) => boxes.push({
    region: 'threshold', kind, w: w*g.scale, d: d*g.scale,
    x: g.x+x*g.scale, z: g.z+z*g.scale,
    bottom: g.y+(y-h/2)*g.scale, top: g.y+(y+h/2)*g.scale,
  });
  new Function('addRegion','stone','box','cylinder','animations','M',source.slice(start,end))(
    (id,build) => { assert.equal(id,'threshold'); build(statics,moving); },
    () => {},
    (parent,w,h,d,m,x,y,z) => { assert.equal(parent,statics); add(w,h,d,x,y,z,'masonry'); },
    (parent,rt,rb,h,m,x,y,z) => {
      if (parent === statics) { const d=2*Math.max(rt,rb); add(d,h,d,x,y,z,'fixed-cylinder'); }
      else assert.equal(parent,moving);
    }, [], {},
  );
  assert.equal(boxes.length,14);
  assert.equal(boxes.filter(b=>b.kind==='masonry').length,8);
  assert.ok(boxes.every(b=>[b.x,b.z,b.w,b.d,b.bottom,b.top].every(Number.isFinite)
    && b.w>0 && b.d>0 && b.top>b.bottom));
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    assert.deepEqual(corridorOverlaps(route,boxes),[],route.id);
  }
  for (const seed of [3173,1,42,112,20261208]) {
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    const {report,examples}=surveyPopulation(plan,boxes);
    assert.deepEqual(examples,{});
    for (const [kind,row] of Object.entries(report)) {
      assert.ok(row.checks>0,kind);
      assert.equal(row.hits,0,seed+' '+kind);
    }
  }
});
