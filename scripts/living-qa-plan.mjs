// Deterministic diagnostic plan; independent of rendering and narrative time.
export const FERRY_SAMPLE_SECONDS = Object.freeze([20,45,90,115,145]);

export function repeatedFerrySamples(base) {
  if (!Number.isFinite(base)) throw new TypeError('finite UTC epoch required');
  // Return to the original day last, so a fixed camera can compare retained
  // heap/DOM and the exact same authored poses after intervening days.
  return [1,2,0].flatMap(day => FERRY_SAMPLE_SECONDS.map(sec => ({
    day, sec, stamp: base + day * 86400000 + sec * 1000
  })));
}

// Convert a desired world X/Z target to the public camera pan controls.
// The scene uses a horizontal right vector and cross(right, up) forward.
export function ferryPan(camera, position) {
  const {heading,distance,target} = camera;
  const dx=position[0]-target.x, dz=position[2]-target.z;
  const step=Math.max(1.25,distance*.055);
  if (![heading,distance,dx,dz,step].every(Number.isFinite) || distance<=0)
    throw new TypeError('valid camera pose required');
  return [(dx*Math.cos(heading)-dz*Math.sin(heading))/step,
    (dx*Math.sin(heading)+dz*Math.cos(heading))/step];
}

// Fixed evidence targets from the hand/oar gap investigation, not generic
// phase representatives. Include a separate neutral dock pose as a control.
export const FERRY_GRIP_EVIDENCE = Object.freeze([
  Object.freeze({id:'grip-outbound', stamp:Date.UTC(2026,11,3,0,6,51,200), state:'outbound'}),
  Object.freeze({id:'grip-returning', stamp:Date.UTC(2026,11,3,0,1,52,0), state:'returning'}),
  Object.freeze({id:'grip-docked', stamp:Date.UTC(2026,11,3,0,0,20,0), state:'near-dock'}),
]);

 // Exact transfer handoff frames. Half-open gangways must never host a
 // crossing actor; the narrow far-bank window also has two dynamic midpoints.
export const FERRY_PASSENGER_EVIDENCE = Object.freeze([
  {id:'passengers-far-open',stamp:Date.UTC(2026,11,8,20,16,19,225),state:'far-dock',bank:'far',fraction:1},
  {id:'passengers-far-closing-start',stamp:Date.UTC(2026,11,8,20,16,29,27),state:'far-dock',bank:'far',fraction:1,shore:true},
  {id:'passengers-far-half-closed',stamp:Date.UTC(2026,11,8,20,16,29,527),state:'far-dock',bank:'far',fraction:.5,shore:true},
  {id:'gangway-near-half-closing',stamp:Date.UTC(2026,11,3,0,0,38,184),state:'near-dock',bank:'near',fraction:.5},
  {id:'gangway-far-half-opening',stamp:Date.UTC(2026,11,3,0,1,24,743),state:'far-dock',bank:'far',fraction:.5},
  {id:'gangway-far-half-closing',stamp:Date.UTC(2026,11,3,0,1,42,937),state:'far-dock',bank:'far',fraction:.5,shore:true},
  {id:'gangway-near-half-return',stamp:Date.UTC(2026,11,3,0,2,29,972),state:'near-dock',bank:'near',fraction:.5},
].map(Object.freeze));

export function farPassengerMidpoints(snapshot) {
  const {slot,disembarking:jobs}=snapshot;
  if(!Number.isInteger(slot)||!Array.isArray(jobs)||jobs.length!==2||
    jobs.some(j=>!Number.isInteger(j.candidateIndex)||!Number.isFinite(j.start)||!Number.isFinite(j.end)||j.start>=j.end)||
    jobs[0].candidateIndex===jobs[1].candidateIndex||jobs[0].end>=jobs[1].start)
    throw new TypeError('two sequential far-bank jobs required');
  return jobs.map(j=>({id:'passengers-far-cross-'+j.candidateIndex,
    stamp:Math.round(slot*180000+(j.start+j.end)*500),state:'far-dock',bank:'far',fraction:1,activeCandidate:j.candidateIndex}));
}

// A boat-centred portrait clips the far-bank stairs. Capture each visible
// egress actor independently without replacing the original boat evidence.
export function farShoreEvidenceTargets(snapshot) {
  if(!Number.isInteger(snapshot?.slot)||!Array.isArray(snapshot.actors))
    throw new TypeError('valid passenger snapshot required');
  const targets=snapshot.actors.filter(a=>a.slot===snapshot.slot&&a.gain>0&&
    (a.phase==='egress'||a.phase==='arrived'));
  if(targets.some(a=>!Number.isInteger(a.candidateIndex)||!a.rootVisible||
    !Array.isArray(a.contact)||a.contact.length!==3||!a.contact.every(Number.isFinite))||
    new Set(targets.map(a=>a.candidateIndex)).size!==targets.length)
    throw new TypeError('distinct visible shore contacts required');
  return targets.sort((a,b)=>a.candidateIndex-b.candidateIndex).map(a=>({
    candidateIndex:a.candidateIndex,position:a.contact.slice()
  }));
}
