// Wall time is deliberately separate from the seekable story/passages clock.
// UTC epoch time makes the world state reproducible across clients; no timers,
// network, timezone, storage or per-refresh random seed are required.
const SLOT = 180;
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
