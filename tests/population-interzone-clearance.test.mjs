import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls } from '../src/population-plan.js';
import { CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';

const MIN_GAP = .65;
const seeds = [3173, 1, 42, 112, 20261208, 4294967295];
const input = { districts: CROWD_DISTRICTS, routes: PROCESSION_ROUTES };
const point = ([x, , z]) => ({x,z});
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
function pointSegment(p,a,b) {
  const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;
  const t=den?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/den)):0;
  return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
}
const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
function segmentGap(a,b,c,d) {
  if (orient(a,b,c)*orient(a,b,d)<0 && orient(c,d,a)*orient(c,d,b)<0) return 0;
  return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
const segments = route => route.points.slice(1).map((b,i)=>[point(route.points[i]),point(b)]);
// All three native racetracks and SVG stationary rows fit the declared
// half-width capsule: averaged normals have length <= 1, and turns do not
// extend past the centreline ends. Use the FULL width, not sampled phases.
const bound = r => r.width/2;
function requireGap(gap, label) {
  assert.ok(gap>=MIN_GAP, `${label}: conservative XZ gap ${gap} < ${MIN_GAP}`);
}
test('Independent procession corridors remain separated for every phase (WebGL and SVG)',()=>{
  assert.equal(segmentGap({x:0,z:0},{x:2,z:2},{x:0,z:2},{x:2,z:0}),0);
  assert.equal(segmentGap({x:0,z:0},{x:2,z:0},{x:1,z:0},{x:3,z:0}),0);
  const {routes}=createPopulationPlan(input);
  assert.equal(routes.length,6);
  for(const [i,r] of routes.entries()) {
    assert.ok(r.circulation && r.circulation.svgDedicatedTrack);
    const {pairs,pitch,radius,svgStaticRows=[]}=r.circulation;
    assert.ok((pairs-1)*pitch/2+radius<=bound(r));
    assert.ok(svgStaticRows.every(row=>Math.abs(row)<=bound(r)));
    for(const s of routes.slice(i+1)) {
      let gap=Infinity;
      for(const [a,b] of segments(r)) for(const [c,d] of segments(s))
        gap=Math.min(gap,segmentGap(a,b,c,d)-bound(r)-bound(s));
      requireGap(gap,`${r.id} / ${s.id}`);
    }
  }
});
test('All stationary districts clear all independent procession corridors and each other',()=>{
  for(const seed of seeds) {
    const plan=createPopulationPlan({...input,seed});
    const fixed=plan.records.filter(r=>!r.route);
    assert.equal(plan.total,4800);
    assert.equal(fixed.length,3170);
    const vector=createVectorPopulationPlan(plan);
    assert.equal(selectMovingSouls(vector).length,48);
    assert.deepEqual(vector.records.filter(r=>!r.route),fixed);
    for(const r of plan.routes) {
      const edges=segments(r);
      for(const p of fixed) {
        const gap=Math.min(...edges.map(([a,b])=>pointSegment(p,a,b)))-bound(r);
        requireGap(gap,`seed ${seed}: ${p.id} / ${r.id}`);
      }
    }
    for(let i=0;i<fixed.length;i++) for(let j=0;j<i;j++) {
      const a=fixed[i],b=fixed[j];
      if(a.zoneId===b.zoneId) continue;
      requireGap(distance(a,b),`seed ${seed}: ${a.id} / ${b.id}`);
    }
  }
});
