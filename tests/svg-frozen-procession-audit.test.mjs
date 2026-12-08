import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePopulationRoute, createPopulationPlan, soulPoseAt, selectMovingSouls, circulationPeriod, sampleCirculation, VECTOR_MOVING_SOULS } from '../src/population-plan.js';
import { PROCESSION_ROUTES, CROWD_DISTRICTS } from '../src/world-layout.js';
import { auditSvgFrozenMeetings, auditCirculation } from '../scripts/procession-clearance-audit.mjs';

const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
test('A safe fully moving racetrack can intersect the actual SVG frozen cohort', () => {
  const route = preparePopulationRoute({id:'test',points:[[0,0,0],[10,0,0]],width:4,speed:1,circulation:{pairs:1,radius:.6,pitch:1.2}});
  const records = [0,circulationPeriod(route)/2].map((distance,i)=>({id:String(i),route,distance,lateral:0,speed:1,phase:0}));
  const plan = {routes:[route],records};
  assert.equal(auditCirculation(plan)[0].closePairs,0);
  const row = auditSvgFrozenMeetings(plan,.65,1)[0];
  assert.equal(row.moving,1);
  assert.equal(row.frozen,1);
  assert.equal(row.testedPairs,1);
  assert.equal(row.closePairs,1);
  assert.equal(row.minimum.movingId,'1');
  assert.equal(row.minimum.frozenId,'0');
  assert.ok(row.minimum.distance < 1e-9);
  assert.ok(gap(soulPoseAt(records[1],row.minimum.seconds),soulPoseAt(records[0],0)) < 1e-9);
  assert.equal(auditSvgFrozenMeetings(plan,.65,2)[0].testedPairs,0);
  assert.equal(auditSvgFrozenMeetings(plan,.65,0)[0].testedPairs,0);
  assert.throws(()=>auditSvgFrozenMeetings(plan,0,1),/clearance/);
});

test('Reflected phase witnesses and stationary records are distinguished', () => {
  const route = preparePopulationRoute({id:'test',points:[[0,0,0],[10,0,0]],width:4,speed:1});
  const records=[2,6].map((distance,i)=>({id:String(i),route,distance,lateral:i,speed:1,phase:0}));
  const plan={routes:[route],records};
  assert.equal(auditSvgFrozenMeetings(plan,.65,1)[0].closePairs,0);
  records[1].lateral=0;
  assert.equal(auditSvgFrozenMeetings(plan,.65,1)[0].closePairs,1);
  route.speed=0; records.forEach(p=>p.speed=0);
  assert.equal(auditSvgFrozenMeetings(plan,.65,1)[0].closePairs,0);
  assert.equal(auditSvgFrozenMeetings(plan,.65,1)[0].minimum.seconds,0);
  records[1].speed=2;
  assert.throws(()=>auditSvgFrozenMeetings(plan,.65,1),/unsynchronized/);
});

test('Production SVG audit uses the renderer selection, preserves all records and replays witnesses', () => {
  for (const seed of [3173,1,20261208]) {
    const plan=createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS,seed});
    const selected=new Set(selectMovingSouls(plan,VECTOR_MOVING_SOULS).map(p=>p.id));
    const rows=auditSvgFrozenMeetings(plan);
    assert.equal(plan.total,4800);
    assert.equal(rows.length,plan.routes.length);
    assert.equal(rows.reduce((n,r)=>n+r.moving,0),selected.size);
    for(const row of rows) {
      const members=plan.records.filter(p=>p.route?.id===row.routeId);
      assert.equal(row.moving+row.frozen,members.length);
      assert.equal(row.testedPairs,row.moving*row.frozen);
      assert.ok(row.closePairs<=row.testedPairs);
      if(!row.testedPairs) { assert.equal(row.minimum,null); continue; }
      const w=row.minimum;
      assert.ok(selected.has(w.movingId) && !selected.has(w.frozenId));
      const a=members.find(p=>p.id===w.movingId), b=members.find(p=>p.id===w.frozenId);
      assert.ok(Math.abs(gap(soulPoseAt(a,w.seconds),soulPoseAt(b,0))-w.distance)<1e-9);
    }
    assert.deepEqual(rows,auditSvgFrozenMeetings(plan));
  }
});

test('Circulation tangent preserves caller-owned pose, position and heading at seams and bends', () => {
  const plan=createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS});
  for (const route of plan.routes.filter(r=>r.circulation)) {
    const period=circulationPeriod(route);
    for(const center of [-2.4,0,2.4]) for(let i=-1;i<=1001;i++) {
      const d=i*period/1000;
      const pose={sentinel:42};
      assert.equal(sampleCirculation(route,d,center,pose),pose);
      assert.equal(pose.sentinel,42);
      const a=sampleCirculation(route,d-.08,center),b=sampleCirculation(route,d+.08,center);
      assert.equal(pose.heading,Math.atan2(b.x-a.x,b.z-a.z));
      assert.ok(Object.values(pose).every(Number.isFinite));
    }
  }
});
