import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePopulationRoute, createPopulationPlan, createVectorPopulationPlan, soulPoseAt, selectMovingSouls, circulationPeriod, sampleCirculation, VECTOR_MOVING_SOULS } from '../src/population-plan.js';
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
    const vectorPlan=createVectorPopulationPlan(plan);
    const rows=auditSvgFrozenMeetings(plan);
    assert.equal(plan.total,4800);
    assert.equal(rows.length,plan.routes.length);
    assert.equal(rows.reduce((n,r)=>n+r.moving,0),selected.size);
    for(const row of rows) {
      const members=vectorPlan.records.filter(p=>p.route?.id===row.routeId);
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


test('SVG entrance pilot keeps every identity and separates moving and baked tracks', () => {
  for (const seed of [3173,1,20261208]) {
    const plan=createPopulationPlan({routes:PROCESSION_ROUTES,districts:CROWD_DISTRICTS,seed});
    const before=JSON.stringify(plan);
    const vector=createVectorPopulationPlan(plan);
    assert.equal(JSON.stringify(plan),before);
    assert.equal(vector.total,4800);
    assert.deepEqual(vector.records.map(p=>p.id),plan.records.map(p=>p.id));
    const ids=new Set(selectMovingSouls(vector).map(p=>p.id));
    assert.deepEqual([...ids],selectMovingSouls(plan).map(p=>p.id));
    assert.equal(ids.size,48);
    const route=vector.routes.find(r=>r.id==='entrance-procession');
    const members=vector.records.filter(p=>p.route===route);
    const moving=members.filter(p=>ids.has(p.id)), fixed=members.filter(p=>!ids.has(p.id));
    assert.equal(moving.length,5); assert.equal(fixed.length,155);
    assert.ok(moving.every(p=>p.lateral===0));
    assert.ok(fixed.every(p=>Math.abs(p.lateral)===route.circulation.pitch));
    const frozen=fixed.map(p=>soulPoseAt(p,0));
    for(let i=0;i<vector.records.length;i++) {
      const a=vector.records[i],b=plan.records[i];
      if(!a.route?.circulation?.svgDedicatedTrack) assert.equal(a,b);
      else for(const key of ['id','zoneId','height','width','phase','tone','silhouette','kind','speed','route']) assert.equal(a[key],b[key]);
    }
    for(let i=0;i<frozen.length;i++) for(let j=i+1;j<frozen.length;j++) assert.ok(gap(frozen[i],frozen[j])>=.65);
    const other=vector.records.filter(p=>p.route!==route && !ids.has(p.id));
    for(const p of frozen) for(const q of other) assert.ok(gap(p,q)>=.65);
    const period=circulationPeriod(route);
    for(let k=0;k<=1000;k++) {
      const time=k*period/1000/route.speed, positions=moving.map(p=>soulPoseAt(p,time));
      for(let i=0;i<positions.length;i++) {
        for(let j=i+1;j<positions.length;j++) assert.ok(gap(positions[i],positions[j])>=.65);
        for(const q of frozen) assert.ok(gap(positions[i],q)>=.65);
      }
    }
    const row=auditSvgFrozenMeetings(plan).find(r=>r.routeId===route.id);
    assert.equal(row.testedPairs,775); assert.equal(row.closePairs,0);
    assert.deepEqual(vector,createVectorPopulationPlan(plan));
    assert.equal(createVectorPopulationPlan(plan,0),plan);
    assert.equal(createVectorPopulationPlan(plan,10000),plan);
  }
});
