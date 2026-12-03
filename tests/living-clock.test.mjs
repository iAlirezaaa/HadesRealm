import test from 'node:test';
import assert from 'node:assert/strict';
import {createLivingClock,ambientSeconds,ferryPose,dreamPose} from '../src/living-clock.js';
const t=Date.UTC(2026,11,3,0,0,0);
test('wall-clock state is reproducible, freezes while paused, and catches up on resume',()=>{
  let time=t;const a=createLivingClock(()=>time);
  assert.equal(a.read(false),t);
  time+=90000;assert.equal(a.read(false),t);
  assert.equal(a.read(true),time);
  assert.deepEqual(ferryPose(a.read()),ferryPose(createLivingClock(()=>time).read()));
  assert.notEqual(ambientSeconds(time),ambientSeconds(t));
});
test('ferry schedule changes across windows, dwells on both banks, and stays on the authored path',()=>{
  const base=Math.floor(t/180000)*180000;
  const schedule=ferryPose(base);
  assert.notDeepEqual([schedule.depart,schedule.far], [ferryPose(base+180000).depart,ferryPose(base+180000).far]);
  assert.equal(ferryPose(base).travel,0);
  assert.equal(ferryPose(base+(schedule.far+1)*1000).travel,1);
  assert.equal(ferryPose(base+(schedule.home+1)*1000).travel,0);
  for(let s=0;s<180;s+=.25){const p=ferryPose(base+s*1000);assert.ok(p.travel>=0&&p.travel<=1);assert.ok(p.stroke>=0&&p.stroke<=1);}
  const left=ferryPose(base+179999);assert.equal(left.travel,ferryPose(base+180000).travel);
  assert.ok(Math.abs(Math.sin(left.turn)-Math.sin(ferryPose(base+180000).turn))<.001);
});
test('dreams have bounded courses, separate arrival windows, day variation and invisible boundaries',()=>{
  const base=Math.floor(t/240000)*240000;
  let seen=0,rest=0;
  for(let i=0;i<3;i++){
    for(let s=0;s<240;s++){
      const p=dreamPose(base+s*1000,i);
      assert.deepEqual(p,dreamPose(base+s*1000,i));
      assert.ok(Math.abs(p.x)<=10&&p.y>=13&&p.y<19&&p.z>=-31&&p.z<=-22);
      assert.ok(p.gain>=0&&p.gain<=1);
      if(p.visible)seen++;else{rest++;assert.equal(p.gain,0);}
    }
    assert.equal(dreamPose(base,i).visible,false);
    assert.equal(dreamPose(base+239999,i).visible,false);
  }
  assert.ok(seen>0&&rest>0);
  assert.notDeepEqual(dreamPose(base+90000,0),dreamPose(base+86490000,0));
});
