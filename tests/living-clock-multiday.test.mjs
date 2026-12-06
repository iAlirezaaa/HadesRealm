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
