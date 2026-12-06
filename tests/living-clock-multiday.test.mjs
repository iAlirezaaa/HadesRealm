import test from 'node:test';
import assert from 'node:assert/strict';
import {createLivingClock,ambientSeconds,ferryPose,dreamPose} from '../src/living-clock.js';
const day=86400000, base=Date.UTC(2026,11,3), days=[base-day,base,base+day];
const close=(a,b,tolerance,label)=>assert.ok(Math.abs(a-b)<=tolerance,label+': '+a+' vs '+b);

test('published QA timestamps traverse all five ferry stages in UTC',()=>{
  const samples=[20,45,90,115,145];
  assert.deepEqual(samples.map(s=>ferryPose(base+s*1000).state),['near-dock','outbound','far-dock','returning','near-dock']);
  assert.equal(ferryPose(base+20000).travel,0);
  assert.equal(ferryPose(base+90000).travel,1);
  assert.equal(ferryPose(base+145000).travel,0);
});

test('all 1440 ferry windows across three UTC days have continuous dock transitions and rest',()=>{
  for(const date of days)for(let slot=0;slot<480;slot++){
    const start=date+slot*180000,p=ferryPose(start);
    assert.ok(p.depart>=18&&p.far-p.depart>=26&&p.leave-p.far>=20&&p.home-p.leave>=26);
    assert.ok(p.home+12<180,'turn must finish before next departure window');
    const states=[0,(p.depart+p.far)/2,(p.far+p.leave)/2,(p.leave+p.home)/2,(p.home+180)/2];
    assert.deepEqual(states.map(s=>ferryPose(start+s*1000).state),['near-dock','outbound','far-dock','returning','near-dock']);
    for(const s of [p.depart,p.far,p.leave,p.home,p.home+12,180]){
      const a=ferryPose(start+s*1000-1),b=ferryPose(start+s*1000+1);
      close(a.travel,b.travel,.001,'position continuity');
      close(a.stroke,b.stroke,.001,'oar continuity');
      close(Math.sin(a.turn),Math.sin(b.turn),.001,'heading continuity (sin)');
      close(Math.cos(a.turn),Math.cos(b.turn),.001,'heading continuity (cos)');
    }
  }
});

test('1080 dream windows have bounded motion, invisible boundaries and real rest',()=>{
  for(const date of days)for(let slot=0;slot<360;slot++)for(let i=0;i<3;i++){
    const start=date+slot*240000;let visible=0,hidden=0;
    for(let s=0;s<240;s+=3){
      const p=dreamPose(start+s*1000,i);
      assert.ok(Math.abs(p.x)<=10&&p.y>=13&&p.y<19&&p.z>=-31&&p.z<=-22);
      assert.ok(p.gain>=0&&p.gain<=1);
      if(p.visible)visible++;else{hidden++;assert.equal(p.gain,0);}
    }
    assert.ok(visible>=30&&hidden>=30,'each apparition must have activity and rest');
    assert.equal(dreamPose(start,i).visible,false);
    assert.equal(dreamPose(start+239999,i).visible,false);
  }
});

test('pause and resume recover absolute UTC across midnight without replaying an old slot',()=>{
  let now=base-1000;const clock=createLivingClock(()=>now);
  const before=clock.read(false),pose=ferryPose(before);
  now=base+day+45000;
  assert.equal(clock.read(false),before);
  assert.deepEqual(ferryPose(clock.read(false)),pose);
  const resumed=clock.read(true);
  assert.equal(resumed,now);
  assert.deepEqual(ferryPose(resumed),ferryPose(createLivingClock(()=>now).read()));
  assert.notEqual(ferryPose(resumed).slot,pose.slot);
  assert.ok(ambientSeconds(resumed)>ambientSeconds(before));
});

test('every UTC ferry cycle has a settled mooring after its turn without a motion jump',()=>{
  for(const date of days)for(let slot=0;slot<480;slot++){
    const start=date+slot*180000,p=ferryPose(start);
    assert.ok(p.leave-p.far-14>=6,'at least six seconds of settled far-bank dwell');
    for(const sec of [0,p.depart/2,p.far+15,p.leave-.01,p.home+15,179.99]){
      const q=ferryPose(start+sec*1000);
      assert.ok(q.moored&&q.hullMotion===0&&q.stroke===0,'settled dock');
    }
    for(const sec of [p.far+6,p.home+6]){
      const q=ferryPose(start+sec*1000);
      assert.ok(!q.moored&&q.hullMotion===1,'turning is not moored');
    }
    for(const sec of [p.depart,p.depart+2,p.far,p.far+12,p.far+14,p.leave,p.leave+2,p.home,p.home+12,p.home+14,180]){
      const a=ferryPose(start+sec*1000-1),b=ferryPose(start+sec*1000+1);
      assert.ok(Math.abs(a.hullMotion-b.hullMotion)<.002,'continuous hull motion envelope');
    }
  }
});


test('Working-side gate is closed before departure and opens only while settled across UTC days',()=>{
  for(const date of days)for(let slot=0;slot<480;slot++){
    const start=date+slot*180000,p=ferryPose(start);
    const at=s=>ferryPose(start+s*1000);
    for(const s of [0,1,p.depart-2,p.far+16,p.leave-2,p.home+16,179.99])assert.equal(at(s).gateOpen,1,'fully raised at rest');
    for(const s of [p.depart+.001,p.depart+1,p.far+.001,p.far+6,p.far+13,p.leave+.001,p.leave+1,p.home+.001,p.home+6,p.home+13]){
      const q=at(s);assert.equal(q.gateOpen,0,'closed while travelling or turning');
    }
    // Nominal boundaries can round to the adjacent microsecond when
    // adding fractional seconds to a large UTC epoch. Check both sides.
    for(const s of [p.depart,p.leave])assert.ok(at(s).gateOpen<1e-10,'closed at nominal departure');
    for(const s of [p.depart-.5,p.far+14.5,p.leave-.5,p.home+14.5]){
      const q=at(s);assert.ok(q.moored&&q.gateOpen>.49&&q.gateOpen<.51,'smooth one-second hinge travel only at mooring');
    }
    for(const s of [p.depart-1,p.depart,p.far+14,p.far+15,p.leave-1,p.leave,p.home+14,p.home+15,180]){
      assert.ok(Math.abs(at(s-.001).gateOpen-at(s+.001).gateOpen)<.0001,'continuous gate at phase boundary');
    }
    assert.ok(p.leave-p.far-16>=4,'minimum four seconds fully raised at the far bank');
  }
});

test('Far gangway is interlocked with the fully raised gate and preserves a stowed travel state',()=>{
  for(const date of days)for(let slot=0;slot<480;slot++){
    const start=date+slot*180000,p=ferryPose(start),at=s=>ferryPose(start+s*1000);
    assert.ok(p.leave-p.far-18>=2,'minimum full deployment window, not passenger authorization');
    for(const s of [0,p.depart,p.far,p.far+14.5,p.leave-.5,p.leave,p.home,179.99])
      assert.equal(at(s).farGangway,0,'stowed before gate opens and before gate closes');
    for(const s of [p.far+15.5,p.far+16.1,p.leave-2.1,p.leave-1.5]){
      const q=at(s);assert.ok(q.moored&&q.state==='far-dock'&&q.gateOpen===1&&q.farGangway>0);
    }
    for(const s of [p.far+16.1,p.leave-2.1])assert.equal(at(s).farGangway,1);
    for(const s of [p.far+15,p.far+16,p.leave-2,p.leave-1])
      assert.ok(Math.abs(at(s-.001).farGangway-at(s+.001).farGangway)<.002,'continuous hinge');
  }
});


test('Far gangway has at least ten seconds fully deployed without exhausting near-bank rest',()=>{
  for(const date of days)for(let slot=0;slot<480;slot++){
    const start=date+slot*180000,p=ferryPose(start),at=s=>ferryPose(start+s*1000);
    assert.ok(p.leave-p.far-18>=10,'full far gangway window >= 10 s');
    assert.ok(180-p.home-14>=10,'near-bank settled rest before slot boundary >= 10 s');
    assert.ok(p.depart>=18&&p.depart<=40&&p.far-p.depart>=26&&p.far-p.depart<=38);
    assert.ok(p.home-p.leave>=26&&p.home-p.leave<=38);
    for(const sec of [p.far+16.01,p.far+21,p.leave-2.01]){
      const q=at(sec);
      assert.ok(q.moored&&q.gateOpen===1&&q.farGangway===1&&q.stroke===0,'stable transfer envelope, not authorization');
    }
    assert.ok(at(p.leave-.01).farGangway===0&&at(p.home+14.01).moored);
    assert.ok(at(179.99).moored&&at(180).moored);
  }
});

test('Near gangway interlocks with the gate and remains deployed across UTC slot boundaries',()=>{
  for(const date of days)for(let slot=0;slot<480;slot++){
    const start=date+slot*180000,p=ferryPose(start),at=s=>ferryPose(start+s*1000);
    assert.ok(p.depart-2>=16&&180-p.home-16>=8,'usable near-bank connection before and after crossing');
    for(const s of [0,1,p.depart-2.01,p.home+16.01,179.99,180]){
      const q=at(s);assert.ok(q.moored&&q.gateOpen===1&&q.nearGangway===1&&q.farGangway===0);
    }
    for(const s of [p.depart-.5,p.depart+1,p.far+16.1,p.leave+1,p.home+6,p.home+14.5]){
      assert.equal(at(s).nearGangway,0);
    }
    for(const s of [p.depart-1.5,p.home+15.5]){
      const q=at(s);assert.ok(q.moored&&q.gateOpen===1&&q.nearGangway>.49&&q.nearGangway<.51);
    }
    for(const s of [p.depart-2,p.depart-1,p.home+15,p.home+16,180]){
      assert.ok(Math.abs(at(s-.001).nearGangway-at(s+.001).nearGangway)<.002);
    }
  }
});
