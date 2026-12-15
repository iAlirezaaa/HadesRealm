// Wall time is deliberately separate from the seekable story/passages clock.
// UTC epoch time makes the world state reproducible across clients; no timers,
// network, timezone, storage or per-refresh random seed are required.
const SLOT = 180;
// Fade only at supported stationary endpoints, never on a moving gangway.
const FERRY_ENDPOINT_FADE = 2;
const TAU = Math.PI * 2;
const clamp = (x, a=0, b=1) => Math.max(a, Math.min(b, x));
const ease = x => { x=clamp(x); return x*x*(3-2*x); };
const positiveMod = (n,d) => ((n%d)+d)%d;
function unit(slot, salt) {
  let n = (slot ^ Math.imul(salt+1,0x9e3779b1)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return ((n ^ (n >>> 15)) >>> 0)/4294967296;
}
function windowAt(ms, seconds) {
  const t=ms/1000;
  return {slot:Math.floor(t/seconds), local:positiveMod(t,seconds)};
}
export function createLivingClock(now=Date.now) {
  let stamp=now();
  if(!Number.isFinite(stamp)) throw new TypeError('A finite world timestamp is required');
  return {
    read(moving=true) {
      if(moving) { const candidate=now(); if(Number.isFinite(candidate)) stamp=candidate; }
      return stamp;
    },
  };
}
// Monotonic ambient phase with gentle, nonconstant rhythm. Relative authored
// timelines must never consume this value.
export function ambientSeconds(ms) {
  const t=ms/1000;
  return t + 2.8*Math.sin(t/37) + 5.4*Math.sin(t/223);
}
// Same authored crossing endpoints; schedules differ by absolute time slot.
// Each 3-minute cycle begins and ends docked at the near bank, so variation
// in dwell/travel duration cannot teleport the ferry at the slot boundary.
export function ferryPose(ms) {
  const {slot,local:t}=windowAt(ms,SLOT);
  const depart=18+unit(slot,0)*22;
  const out=26+unit(slot,1)*12;
  // Reserve ten full seconds or more for the deployed far gangway.
  // The extra eight seconds come from the unused near-bank end-of-slot rest;
  // keep both travel durations, turn/settle envelopes and the 180s UTC slot.
  const stay=28+unit(slot,2)*12;
  const back=26+unit(slot,3)*12;
  const far=depart+out, leave=far+stay, home=leave+back;
  let travel=0, turn=0, stroke=0, state='near-dock';
  if(t>=depart&&t<far) {
    const u=(t-depart)/out; travel=ease(u); stroke=Math.sin(Math.PI*u); state='outbound';
  } else if(t>=far&&t<leave) {
    travel=1; turn=Math.PI*ease((t-far)/Math.min(12,stay)); state='far-dock';
  } else if(t>=leave&&t<home) {
    const u=(t-leave)/back; travel=1-ease(u); turn=Math.PI; stroke=Math.sin(Math.PI*u); state='returning';
  } else if(t>=home) {
    turn=Math.PI+Math.PI*ease((t-home)/12); state='near-dock';
  }
  // Turning at the quay is not a settled mooring. Preserve every existing
  // route, dwell and turn; settle pitch/roll/heave over two seconds only
  // after the turn. Ramp back in on departure, including across UTC slots.
  // This is a prerequisite for a future gangway, not permission to board.
  let hullMotion=0;
  if(state==='outbound') hullMotion=ease((t-depart)/2);
  else if(state==='returning') hullMotion=ease((t-leave)/2);
  else if(state==='far-dock') hullMotion=1-ease((t-far-12)/2);
  else if(t>=home) hullMotion=1-ease((t-home-12)/2);
  const moored=(state==='near-dock'||state==='far-dock')&&hullMotion===0;
  // The working-side rail is a physical barrier, not boarding permission.
  // Raise only after settling, and close fully before either departure.
  let gateOpen=0;
  if(moored&&state==='far-dock') gateOpen=ease(t-far-14)*ease(leave-t);
  else if(moored&&t<depart) gateOpen=ease(depart-t);
  else if(moored&&t>=home) gateOpen=ease(t-home-14);
  // Lower only after the gate is fully raised; lift before it closes.
  // This short window is not passenger boarding permission.
  const farGangway=moored&&state==='far-dock'?ease(t-far-15)*ease(leave-t-1):0;
  // The near bank stays connected across the UTC slot boundary. Fold
  // before the gate closes; deploy only after the return gate is raised.
  const nearGangway=moored&&state==='near-dock'?(t<depart?ease(depart-t-1):ease(t-home-15)):0;
  return {slot,state,travel,turn,stroke,depart,far,leave,home,hullMotion,moored,gateOpen,farGangway,nearGangway};
}

// Landing-to-berth timing only. This is not a bank-to-bank passenger
// lifecycle or permission to move an actor. Reserve a margin at both ends
// of the fully deployed window and between the single-file transfers.
// Bind each transfer job to its exact authored coordinates, not merely its
// length: translating or reflecting a path can preserve its length while
// moving its contact point off the deck, gangway or shore.
function transferPathKey(path) {
  if(!Array.isArray(path)||path.length<2)return null;
  for(const p of path){
    if(!Array.isArray(p)||p.length!==3)return null;
    for(const coordinate of p)if(!Number.isFinite(coordinate))return null;
  }
  return JSON.stringify(path);
}
export function ferryTransferTimeline(ms, routes) {
  const pose=ferryPose(ms);
  const speed=1.6, gap=.25, margin=.25;
  if(!Array.isArray(routes?.boarding)||!Array.isArray(routes?.disembarking)||
     !Array.isArray(routes?.reserve)||routes.boarding.length!==2||routes.disembarking.length!==2)
    return null;
  const ids=routes.boarding.map(r=>r?.candidateIndex);
  if(ids.some(id=>!Number.isInteger(id)||id<0)||new Set(ids).size!==ids.length||
     routes.disembarking.some((r,i)=>r?.candidateIndex!==ids[ids.length-1-i])||
     routes.reserve.some(id=>ids.includes(id)))return null;
  const windows={boarding:[0,pose.depart-2],disembarking:[pose.far+16,pose.leave-2]};
  function pack(list,[open,close]) {
    let start=open+margin;
    const jobs=[];
    for(const route of list) {
      const pathKey=transferPathKey(route?.path);
      if(pathKey===null)return null;
      let length=0;
      for(let i=1;i<route.path.length;i++){
        const a=route.path[i-1],b=route.path[i];
        const segment=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        if(!(segment>0))return null;
        length+=segment;
      }
      if(!Number.isFinite(length))return null;
      // Linear acceleration/deceleration, constant cruise between ramps.
      const ramp=Math.min(.25,length/speed);
      const end=start+length/speed+ramp;
      if(end>close-margin)return null;
      jobs.push({candidateIndex:route.candidateIndex,start,end,length,ramp,speed,pathKey});
      start=end+gap;
    }
    return jobs;
  }
  const boarding=pack(routes.boarding,windows.boarding);
  const disembarking=pack(routes.disembarking,windows.disembarking);
  // No partial trip: if either bank cannot fit both people, plan no transfer.
  return boarding&&disembarking?{slot:pose.slot,windows,boarding,disembarking,reserve:routes.reserve.slice()}:null;
}

// Arc-length progress for the active transfer. No state is advanced on
// replay or pause. Refuse a stale schedule or a partially open gangway.
export function ferryTransferProgress(ms,timeline) {
  if(!timeline)return null;
  const pose=ferryPose(ms),{local:t}=windowAt(ms,SLOT);
  if(timeline.slot!==pose.slot||!pose.moored||pose.gateOpen!==1)return null;
  const phase=pose.nearGangway===1?'boarding':pose.farGangway===1?'disembarking':null;
  if(!phase)return null;
  const jobs=timeline[phase];
  if(!Array.isArray(jobs))return null;
  const job=jobs.find(j=>j&&t>=j.start&&t<=j.end);
  if(!job||!Number.isFinite(job.length)||job.length<=0||
     !Number.isFinite(job.speed)||job.speed<=0||
     !Number.isFinite(job.ramp)||job.ramp<=0)return null;
  const u=clamp(t-job.start,0,job.end-job.start),left=job.end-job.start-u;
  const distance=u<job.ramp?job.speed*u*u/(2*job.ramp):
    left<job.ramp?job.length-job.speed*left*left/(2*job.ramp):
    job.speed*(u-job.ramp/2);
  return {phase,candidateIndex:job.candidateIndex,progress:clamp(distance/job.length)};
}

// Sample the active landing-to-berth centreline by true 3D arc length.
// This is a contact-point diagnostic, not an actor transform: a separate
// bank approach, occupied-berth state and body-clearance gate are required.
export function ferryTransferSample(ms,timeline,routes) {
  const active=ferryTransferProgress(ms,timeline);
  if(!active)return null;
  const list=routes?.[active.phase];
  if(!Array.isArray(list))return null;
  const matches=list.filter(r=>r?.candidateIndex===active.candidateIndex);
  if(matches.length!==1)return null;
  const path=matches[0].path;
  const job=timeline[active.phase].find(j=>j?.candidateIndex===active.candidateIndex);
  const pathKey=transferPathKey(path);
  if(pathKey===null||pathKey!==job?.pathKey)return null;
  const lengths=[];
  let total=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    if(!(length>0)||!Number.isFinite(length))return null;
    lengths.push(length); total+=length;
  }
  if(!Number.isFinite(total)||Math.abs(total-job.length)>1e-8)return null;
  const distance=total*active.progress;
  let remaining=distance;
  for(let i=0;i<lengths.length;i++){
    if(remaining<=lengths[i]||i===lengths.length-1){
      const a=path[i],b=path[i+1],u=clamp(remaining/lengths[i]);
      const position=a.map((v,j)=>v+(b[j]-v)*u);
      // World coordinates; consumers must apply their own root/hem offset.
      return {...active,position,distance,segment:i};
    }
    remaining-=lengths[i];
  }
  return null;
}

// The far landing is a transit point, not a berth. Schedule shore travel
// immediately after each gangway crossing, independently of the ferry.
// Contact diagnostic only; the actor lifecycle is not yet connected.
export function ferryFarEgressTimeline(ms,transfer,routes,shore,road) {
  const pose=ferryPose(ms);
  if(transfer?.slot!==pose.slot||!Array.isArray(transfer.disembarking)||
    transfer.disembarking.length!==2||![routes?.disembarking,shore,road].every(a=>Array.isArray(a)&&a.length===2))return null;
  const jobs=[];
  const same=(a,b)=>a.every((v,i)=>v===b[i]);
  for(const j of transfer.disembarking){
    const pick=list=>list.filter(r=>r?.candidateIndex===j?.candidateIndex);
    const [a,b,c]=[routes.disembarking,shore,road].map(pick);
    if(!j||[a,b,c].some(list=>list.length!==1))return null;
    const [crossing,bank,onward]=[a[0].path,b[0].path,c[0].path];
    const keys=[crossing,bank,onward].map(transferPathKey);
    if(keys.some(k=>k===null)||keys[0]!==j.pathKey||
      !same(crossing.at(-1),bank[0])||!same(bank.at(-1),onward[0]))return null;
    const path=bank.concat(onward.slice(1)).map(p=>Object.freeze(p.slice()));
    const lengths=path.slice(1).map((p,i)=>Math.hypot(...p.map((v,k)=>v-path[i][k])));
    if(lengths.some(n=>!Number.isFinite(n)||n<=0))return null;
    const length=lengths.reduce((sum,n)=>sum+n,0),speed=j.speed,ramp=Math.min(.25,length/speed);
    const start=j.end,end=start+length/speed+ramp;
    if(!Number.isFinite(start)||!Number.isFinite(end)||speed!==1.6||start<pose.far+16||
      start>pose.leave-2||end+FERRY_ENDPOINT_FADE>SLOT)return null;
    jobs.push(Object.freeze({candidateIndex:j.candidateIndex,start,end,length,speed,ramp,path:Object.freeze(path),lengths:Object.freeze(lengths)}));
  }
  if(jobs[0].candidateIndex===jobs[1].candidateIndex||jobs[0].start>=jobs[1].start)return null;
  return Object.freeze({slot:pose.slot,jobs:Object.freeze(jobs)});
}
export function ferryFarEgressSample(ms,plan) {
  const {slot,local:t}=windowAt(ms,SLOT);
  if(plan?.slot!==slot||!Array.isArray(plan.jobs))return [];
  return plan.jobs.filter(j=>t>=j.start).map(j=>{
    if(t>=j.end)return {candidateIndex:j.candidateIndex,position:j.path.at(-1).slice(),distance:j.length,arrived:true,gain:1-ease((t-j.end)/FERRY_ENDPOINT_FADE)};
    const u=clamp(t-j.start,0,j.end-j.start),left=j.end-j.start-u;
    const distance=clamp(u<j.ramp?j.speed*u*u/(2*j.ramp):
      left<j.ramp?j.length-j.speed*left*left/(2*j.ramp):
      j.speed*(u-j.ramp/2),0,j.length);
    let remaining=distance;
    for(let i=0;i<j.lengths.length;i++){
      if(remaining<=j.lengths[i]||i===j.lengths.length-1){
        const p=j.path[i],q=j.path[i+1],f=clamp(remaining/j.lengths[i]);
        return {candidateIndex:j.candidateIndex,position:p.map((v,k)=>v+(q[k]-v)*f),distance,arrived:false,gain:1};
      }
      remaining-=j.lengths[i];
    }
  });
}

// Stage from the two supported near-bank holding points before boarding.
// The first boarding window opens at the UTC slot boundary; the approach
// must therefore begin in the preceding slot. Candidate indices here are
// berth roles, not persistent actor IDs (the preceding trip can still exit).
export function ferryNearApproachTimeline(ms,transfer,routes,shore) {
  const pose=ferryPose(ms);
  if(transfer?.slot!==pose.slot||!Array.isArray(transfer.boarding)||
    transfer.boarding.length!==2||![routes?.boarding,shore].every(a=>Array.isArray(a)&&a.length===2))return null;
  const jobs=[];
  for(const j of transfer.boarding){
    if(!j||!Number.isInteger(j.candidateIndex)||j.speed!==1.6||
      !Number.isFinite(j.start)||j.start<0||j.start>=pose.depart-2)return null;
    const pick=list=>list.filter(r=>r?.candidateIndex===j.candidateIndex);
    const [cross,bank]=[routes.boarding,shore].map(pick);
    if(cross.length!==1||bank.length!==1)return null;
    const crossing=cross[0].path,approach=bank[0].path;
    const key=transferPathKey(crossing);
    if(key===null||key!==j.pathKey||transferPathKey(approach)===null||
      !approach.at(-1).every((v,i)=>v===crossing[0][i]))return null;
    const path=approach.map(p=>Object.freeze(p.slice()));
    const lengths=path.slice(1).map((p,i)=>Math.hypot(...p.map((v,k)=>v-path[i][k])));
    if(lengths.some(n=>!Number.isFinite(n)||n<=0))return null;
    const length=lengths.reduce((sum,n)=>sum+n,0),speed=j.speed,ramp=Math.min(.25,length/speed);
    const end=j.start,start=end-length/speed-ramp;
    if(!Number.isFinite(start)||start-FERRY_ENDPOINT_FADE<=-SLOT)return null;
    jobs.push(Object.freeze({candidateIndex:j.candidateIndex,start,end,length,speed,ramp,path:Object.freeze(path),lengths:Object.freeze(lengths)}));
  }
  if(jobs[0].candidateIndex===jobs[1].candidateIndex||jobs[0].end>=jobs[1].end)return null;
  return Object.freeze({slot:pose.slot,jobs:Object.freeze(jobs)});
}
export function ferryNearApproachSample(ms,plan) {
  const {slot,local}=windowAt(ms,SLOT);
  if(!Array.isArray(plan?.jobs)||(slot!==plan.slot&&slot!==plan.slot-1))return [];
  const t=(slot-plan.slot)*SLOT+local;
  if(t<Math.min(...plan.jobs.map(j=>j.start-FERRY_ENDPOINT_FADE)))return [];
  return plan.jobs.filter(j=>t<=j.end).map(j=>{
    if(t<=j.start)return {slot:plan.slot,candidateIndex:j.candidateIndex,position:j.path[0].slice(),distance:0,waiting:true,gain:ease((t-j.start+FERRY_ENDPOINT_FADE)/FERRY_ENDPOINT_FADE)};
    if(t>=j.end)return {slot:plan.slot,candidateIndex:j.candidateIndex,position:j.path.at(-1).slice(),distance:j.length,waiting:false,gain:1};
    const u=t-j.start,left=j.end-t;
    const distance=clamp(u<j.ramp?j.speed*u*u/(2*j.ramp):
      left<j.ramp?j.length-j.speed*left*left/(2*j.ramp):
      j.speed*(u-j.ramp/2),0,j.length);
    let remaining=distance;
    for(let i=0;i<j.lengths.length;i++){
      if(remaining<=j.lengths[i]||i===j.lengths.length-1){
        const p=j.path[i],q=j.path[i+1],f=clamp(remaining/j.lengths[i]);
        return {slot:plan.slot,candidateIndex:j.candidateIndex,position:p.map((v,k)=>v+(q[k]-v)*f),distance,waiting:false,gain:1};
      }
      remaining-=j.lengths[i];
    }
  });
}

// Compose one contact record per travelling role across the existing route
// samples. The role index is reused, the trip identity is not. Boat-local
// berths must follow the hull transform; all other positions are world space.
// This diagnostic deliberately does not spawn/despawn or move scene actors.
export function ferryPassengerSamples(ms,transfer,passengerPlan,approaches,crossing,egress) {
  if(!Number.isFinite(ms))return [];
  const {slot,local:t}=windowAt(ms,SLOT);
  if(transfer?.slot!==slot||!Array.isArray(transfer.boarding)||
    !Array.isArray(transfer.disembarking)||!Array.isArray(transfer.reserve)||
    !Array.isArray(passengerPlan?.berths)||!Array.isArray(approaches)||!Array.isArray(egress))return [];
  const roles=transfer.boarding.map(j=>j?.candidateIndex);
  if(roles.length!==2||new Set(roles).size!==2||roles.some(id=>!Number.isInteger(id)||transfer.reserve.includes(id)))return [];
  const validPoint=p=>Array.isArray(p)&&p.length===3&&[0,1,2].every(i=>Number.isFinite(p[i]));
  const results=[];
  function record(trip,id,phase,frame,position,gain) {
    if(!validPoint(position)||!Number.isFinite(gain)||gain<0||gain>1)return false;
    results.push({id:`${trip}:${id}`,slot:trip,candidateIndex:id,phase,frame,position:position.slice(),gain});
    return true;
  }
  function unique(list,predicate) {
    const matches=list.filter(predicate);
    return matches.length===1?matches[0]:null;
  }
  for(const id of roles){
    const b=unique(transfer.boarding,j=>j?.candidateIndex===id);
    const d=unique(transfer.disembarking,j=>j?.candidateIndex===id);
    const berth=unique(passengerPlan.berths,j=>j?.candidateIndex===id);
    if(!b||!d||!berth||![b.start,b.end,d.start,d.end].every(Number.isFinite)||
      !(b.start<b.end&&b.end<d.start&&d.start<d.end))return [];
    let phase,frame='world',position,gain=1;
    if(t<b.start){
      const a=unique(approaches,p=>p?.slot===slot&&p.candidateIndex===id);
      phase=a?.waiting?'waiting':'approach';position=a?.position;gain=a?.gain;
    }else if(t<b.end){
      if(crossing?.phase!=='boarding'||crossing.candidateIndex!==id)return [];
      phase='boarding';position=crossing.position;
    }else if(t<d.start){
      phase='aboard';frame='boat';position=berth.path?.at(-1);
    }else if(t<d.end){
      if(crossing?.phase!=='disembarking'||crossing.candidateIndex!==id)return [];
      phase='disembarking';position=crossing.position;
    }else{
      const e=unique(egress,p=>p?.candidateIndex===id);
      phase=e?.arrived?'arrived':'egress';position=e?.position;gain=e?.gain;
    }
    if(!record(slot,id,phase,frame,position,gain))return [];
  }
  // The following trip can already be approaching while this one exits.
  // Never alias the following pair with the two actors from this trip.
  const upcoming=approaches.filter(p=>p?.slot===slot+1);
  if(upcoming.length){
    if(upcoming.length!==roles.length)return [];
    for(const id of roles){
      const a=unique(upcoming,p=>p.candidateIndex===id);
      if(!a||!record(slot+1,id,a.waiting?'waiting':'approach','world',a.position,a.gain))return [];
    }
  }
  return results;
}

// Dream spirits cross a bounded aerial corridor behind the Sun Gates. Each
// apparition has its own schedule and course; fade by scale at both ends
// rather than jumping between unrelated routes while visible.
export function dreamPose(ms,index) {
  const {slot,local:t}=windowAt(ms,240);
  const salt=10+index*9;
  const start=12+index*18+unit(slot,salt)*30;
  const duration=94+unit(slot,salt+1)*45;
  const u=clamp((t-start)/duration);
  const visible=t>start&&t<start+duration;
  const gain=visible?ease(u/.12)*ease((1-u)/.12):0;
  const direction=unit(slot,salt+2)>.5?1:-1;
  const bend=unit(slot,salt+3)*2-1;
  const lane=unit(slot,salt+4)*3;
  const wave=ms/1000*(.75+unit(slot,salt+5)*.45)+index*1.9;
  return {
    visible, gain, x:direction*(u*20-10),
    y:13+index*.95+Math.sin(Math.PI*u)*(2.2+lane*.45),
    z:-24-index*2.5+bend*2*Math.sin(Math.PI*u),
    yaw:direction*Math.PI/2, wing:.26+.25*Math.sin(wave),
    bank:direction*.12*Math.sin(Math.PI*2*u), slot,
  };
}
