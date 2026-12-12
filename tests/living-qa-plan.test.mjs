import test from 'node:test';
import assert from 'node:assert/strict';
import { repeatedFerrySamples, ferryPan, FERRY_GRIP_EVIDENCE, FERRY_PASSENGER_EVIDENCE, farPassengerMidpoints, farShoreEvidenceTargets, nearRoadEvidence, alternateShoreDrag } from '../scripts/living-qa-plan.mjs';
import { ferryPose, ferryNearApproachSample } from '../src/living-clock.js';

test('sample plan crosses two UTC day boundaries then replays original timestamps',()=>{
  const base=Date.UTC(2026,11,3), plan=repeatedFerrySamples(base);
  assert.equal(plan.length,15);
  assert.equal(new Set(plan.map(p=>p.stamp)).size,15);
  assert.equal(plan[0].stamp,Date.UTC(2026,11,4,0,0,20));
  assert.equal(plan[5].stamp,Date.UTC(2026,11,5,0,0,20));
  assert.equal(plan[10].stamp,base+20000);
  assert.equal(plan.at(-1).stamp,base+145000);
  assert.throws(()=>repeatedFerrySamples(NaN));
});
test('close framing pans to the boat using the current heading and zoom scale',()=>{
  for(const heading of [0,.57,Math.PI/2,-2.4])for(const distance of [12,25,80]){
    const target={x:-88,y:.8,z:55},position=[-101,-1.3,63];
    const [right,forward]=ferryPan({heading,distance,target},position);
    const step=Math.max(1.25,distance*.055);
    assert.ok(Math.abs(target.x+step*(right*Math.cos(heading)+forward*Math.sin(heading))-position[0])<1e-9);
    assert.ok(Math.abs(target.z+step*(-right*Math.sin(heading)+forward*Math.cos(heading))-position[2])<1e-9);
  }
  assert.throws(()=>ferryPan({heading:0,distance:0,target:{x:0,z:0}},[0,0,0]));
});

test('grip evidence preserves exact milliseconds and distinguishes travel from dock release',()=>{
  assert.deepEqual(FERRY_GRIP_EVIDENCE.map(p=>[p.id,new Date(p.stamp).toISOString(),p.state]),[
    ['grip-outbound','2026-12-03T00:06:51.200Z','outbound'],
    ['grip-returning','2026-12-03T00:01:52.000Z','returning'],
    ['grip-docked','2026-12-03T00:00:20.000Z','near-dock'],
  ]);
  assert.equal(new Set(FERRY_GRIP_EVIDENCE.map(p=>p.stamp)).size,3);
  for(const sample of FERRY_GRIP_EVIDENCE){
    const pose=ferryPose(sample.stamp);
    assert.equal(pose.state,sample.state);
    if(sample.state==='near-dock')assert.equal(pose.stroke,0);
    else assert.ok(pose.stroke>0,'travel pose must be rowing');
  }
});

test('passenger handoff keeps all seven exact UTC times and gangway phases',()=>{
  assert.deepEqual(FERRY_PASSENGER_EVIDENCE.map(p=>new Date(p.stamp).toISOString()),[
    '2026-12-08T20:16:19.225Z','2026-12-08T20:16:29.027Z','2026-12-08T20:16:29.527Z',
    '2026-12-03T00:00:38.184Z','2026-12-03T00:01:24.743Z','2026-12-03T00:01:42.937Z','2026-12-03T00:02:29.972Z',
  ]);
  assert.equal(new Set(FERRY_PASSENGER_EVIDENCE.map(p=>p.id)).size,7);
  for(const sample of FERRY_PASSENGER_EVIDENCE){
    const pose=ferryPose(sample.stamp);
    assert.equal(pose.state,sample.state);
    assert.ok(Math.abs(pose[sample.bank+'Gangway']-sample.fraction)<.002);
    assert.equal(pose.gateOpen,1);
  }
});
test('far transfer midpoint capture uses the real job order, not a generic offset',()=>{
  const slot=Date.UTC(2026,11,8,20,15)/180000;
  const jobs=[{candidateIndex:4,start:79.275,end:83.5},{candidateIndex:0,start:83.75,end:88.5}];
  const mid=farPassengerMidpoints({slot,disembarking:jobs});
  assert.deepEqual(mid.map(p=>p.activeCandidate),[4,0]);
  assert.ok(mid.every((p,i)=>p.stamp>slot*180000+jobs[i].start*1000&&p.stamp<slot*180000+jobs[i].end*1000));
  assert.throws(()=>farPassengerMidpoints({slot,disembarking:[jobs[0],{...jobs[1],start:80}]}));
  assert.throws(()=>farPassengerMidpoints({slot,disembarking:[jobs[0],{...jobs[1],candidateIndex:4}]}));
});

test('shore evidence independently centres current visible egress actors, never hidden or next-trip actors',()=>{
  const actor=(candidateIndex,contact,extra={})=>({candidateIndex,contact,slot:10,gain:1,rootVisible:true,phase:'egress',...extra});
  const a=actor(4,[-78.9,2.79,50.32]), b=actor(0,[-80.12,.63,50.4]);
  const snapshot={slot:10,actors:[a,b,actor(0,[0,0,0],{slot:11}),actor(4,[0,0,0],{gain:0}),actor(8,[0,0,0],{phase:'waiting'})]};
  const targets=farShoreEvidenceTargets(snapshot);
  assert.deepEqual(targets,[{candidateIndex:0,position:b.contact},{candidateIndex:4,position:a.contact}]);
  targets[0].position[0]=0;
  assert.equal(b.contact[0],-80.12);
  assert.deepEqual(farShoreEvidenceTargets({slot:10,actors:[actor(0,[0,0,0],{phase:'aboard'})]}),[]);
  assert.throws(()=>farShoreEvidenceTargets({slot:10,actors:[a,a]}));
  assert.throws(()=>farShoreEvidenceTargets({slot:10,actors:[actor(0,[NaN,0,0])]}));
  assert.throws(()=>farShoreEvidenceTargets({slot:10,actors:[actor(0,[0,0,0],{rootVisible:false})]}));
});


test('near road evidence samples actual timed road and sill interiors before the target UTC slot',()=>{
  const slot=Date.UTC(2026,11,8,20,15)/180000;
  const jobs=[0,4].map((candidateIndex,i)=>{
    const path=[[i*.64-4,1.97,27.2],[i*.64-1,1.97,26],[i*.64,1.97,24.2],[i*.64,1.97,20.4],[i*.64,1.97,19.63],[i*.64,2.145,19.55],[i*.64,2.145,18.3],[i*.64,2,8],[i*.64,.07,3.22]];
    const lengths=path.slice(1).map((p,k)=>Math.hypot(...p.map((v,j)=>v-path[k][j])));
    const length=lengths.reduce((a,b)=>a+b,0),speed=1.6,ramp=.25,end=i*3;
    return {candidateIndex,path,lengths,length,speed,ramp,end,start:end-length/speed-ramp};
  });
  const plan={slot,jobs}, frames=nearRoadEvidence({slot,nearApproach:jobs});
  assert.equal(frames.length,6);
  assert.equal(new Set(frames.map(f=>f.id)).size,6);
  assert.ok(frames.some(f=>f.id==='near-queue-road-0')&&frames.some(f=>f.id==='near-queue-road-4'));
  assert.ok(frames.every(f=>f.stamp<slot*180000),'both fixtures cross road and sill before slot');
  for(const f of frames){
    const sample=ferryNearApproachSample(f.stamp,plan).find(p=>p.candidateIndex===f.candidateIndex);
    assert.ok(sample&&!sample.waiting&&sample.gain===1,'moving sample');
    assert.equal(sample.slot,slot);
    assert.ok(Math.hypot(...sample.position.map((v,i)=>v-f.position[i]))<.002,'interior match');
  }
  assert.throws(()=>nearRoadEvidence({slot,nearApproach:[jobs[0],jobs[0]]}));
  assert.throws(()=>nearRoadEvidence({slot,nearApproach:[{...jobs[0],lengths:[1,2,3,4]},jobs[1]]}));
});

test('alternate evidence retains primary samples and selects exactly the three blocked or comparison views',()=>{
  const ids=['near-road-0','near-road-4','near-sill-0','near-sill-4','gangway-far-half-closing-shore-4','gangway-far-half-closing-shore-0'];
  for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
    const selected=ids.filter(id=>alternateShoreDrag(id,viewport));
    assert.deepEqual(selected,['near-sill-0','near-sill-4','gangway-far-half-closing-shore-4']);
    for(const id of selected){
      const {x,y,endX}=alternateShoreDrag(id,viewport);
      assert.ok(x>0&&endX<viewport.width&&y>0&&y<viewport.height);
      // OrbitControls uses viewport height and the actual scene rotateSpeed .42.
      const predicted=2*Math.PI*.42*(endX-x)/viewport.height;
      assert.ok(predicted>.3&&predicted<1.1);
    }
  }
  assert.throws(()=>alternateShoreDrag('near-sill-4',{width:0,height:844}));
});
