import { PHASE_FIVE_REGIONS } from './phase-five-layout.js';

const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};

// These exact edges also define the terrain aprons and the atlas. Architecture
// and distances are authored geography, rather than an ancient measured map.
export const STORY_EXPANSION_FOOTPRINTS = freeze({
  'orpheus-ascent': { outline:[[-33,27],[-34,-22],[-17,-32],[18,-31],[33,-16],[31,29],[9,34],[-15,34]],top:.05,approach:[0,.15,31],base:.6 },
  'forgetfulness-seats': { outline:[[-26,22],[-27,-14],[-16,-25],[17,-24],[27,-13],[26,22],[0,28]],top:.05,approach:[0,.15,25],base:3.4 },
  'danaid-court': { outline:[[-30,24],[-31,-20],[-18,-30],[19,-29],[31,-16],[29,25],[0,31]],top:.05,approach:[0,.15,28],base:3.4 },
  'tityos-rock': { outline:[[-36,24],[-35,-23],[-14,-36],[20,-32],[36,-15],[35,24],[12,34],[-18,32]],top:.05,approach:[0,.15,30],base:3.4 },
  'tiresias-precinct': { outline:[[-28,21],[-29,-20],[-14,-29],[17,-28],[29,-14],[29,22],[0,29]],top:.05,approach:[0,.15,26],base:3.4 },
  'erinyes-sanctuary': { outline:[[-35,27],[-35,-21],[-19,-34],[20,-33],[35,-18],[34,28],[0,35]],top:.05,approach:[0,.15,32],base:3.4 },
  'warriors-meadow': { outline:[[-40,28],[-39,-26],[-20,-40],[22,-38],[40,-19],[39,29],[13,40],[-20,37]],top:.05,approach:[0,.15,36],base:3.4 },
  'psyche-descent': { outline:[[-33,25],[-34,-21],[-18,-33],[18,-32],[33,-17],[32,26],[0,34]],top:.05,approach:[0,.15,31],base:.6 },
});

const view = (id,target,position,bounds,portraitOffset,desktopBounds=null) => {
  const p=PHASE_FIVE_REGIONS[id],world=([x,y,z])=>[p.x+x,p.y+y,p.z+z];
  return {target:world(target),position:world(position),bounds:bounds.map(world),portraitOffset,...(desktopBounds?{desktopBounds:desktopBounds.map(world)}:{})};
};
export const STORY_EXPANSION_VIEWS=freeze({
  'orpheus-ascent':{
    overview:view('orpheus-ascent',[0,10,-1],[57,56,85],[[-34,0,-32],[33,28,34]],[.35,1.2,1]),
    action:view('orpheus-ascent',[.8,6,3],[2,18,30],[[-2.3,3, -4],[4.2,8.4,10]],[.1,.85,1]),
    detail:view('orpheus-ascent',[0,15,-20],[17,27,15],[[-10,8,-25],[10,26,-15]],[.15,.85,1]),
  },
  'forgetfulness-seats':{
    // The southwest approach clears the retained palace's west pylon.
    // A steeper western portrait bearing also stays above Elysium's edge.
    overview:view('forgetfulness-seats',[0,7,-2],[-58,58,62],[[-27,0,-25],[27,19,28]],[-.6,1.4,.6]),
    action:view('forgetfulness-seats',[7,2.9,-4],[19,12,22],[[3.7,.2,-7],[10.3,5.5,1]],[.16,.8,1]),
    detail:view('forgetfulness-seats',[-8.8,2.2,1],[-23,12,23],[[-14,.1,-7],[-4,4.7,7]],[-.25,.9,1]),
  },
  'danaid-court':{
    overview:view('danaid-court',[0,6,-3],[-51,48,75],[[-31,0,-30],[31,21,31]],[-.35,1.25,1]),
    action:view('danaid-court',[0,2.9,-1],[13,16,23],[[-7,.1,-10],[7,6.6,7]],[.15,1,1]),
    detail:view('danaid-court',[0,1.5,1],[-11,10,20],[[-4,.05,-8],[4,5.6,6]],[-.16,1,1]),
  },
  'tityos-rock':{
    overview:view('tityos-rock',[0,8,-2],[-65,57,83],[[-36,0,-36],[36,20,34]],[-.45,1.2,1]),
    action:view('tityos-rock',[0,4,-2],[-28,27,44],[[-18,1,-11],[20,12,8]],[-.25,1.25,1]),
    detail:view('tityos-rock',[0,1.7,22],[-15,13,42],[[-7,.1,15],[8,4,29]],[-.2,.8,1]),
  },
  'tiresias-precinct':{
    overview:view('tiresias-precinct',[0,5,-1],[52,44,73],[[-29,0,-29],[29,14,29]],[.45,1.2,1]),
    action:view('tiresias-precinct',[-3,2.5,0],[8,12,22],[[-7,.2,-5],[1,6,5]],[.16,.85,1]),
    detail:view('tiresias-precinct',[1,1.6,1],[17,18,27],[[-6,.1,-5],[9,4.5,7]],[.25,1.1,1]),
  },
  'erinyes-sanctuary':{
    overview:view('erinyes-sanctuary',[0,12,-4],[-60,62,91],[[-35,0,-34],[35,31,35]],[-.35,1.25,1]),
    action:view('erinyes-sanctuary',[0,4.6,1],[14,22,33],[[-12,.2,-4],[12,8.5,7]],[.12,1.2,1]),
    detail:view('erinyes-sanctuary',[0,5.5,19],[-18,23,41],[[-13,.1,11],[13,12,29]],[-.15,1.1,1]),
  },
  'warriors-meadow':{
    overview:view('warriors-meadow',[0,7,-1],[65,65,96],[[-40,0,-40],[40,20,40]],[.45,1.3,1]),
    action:view('warriors-meadow',[0,2.1,4],[14,13,31],[[-8,.1,-3],[8,4.6,11]],[.18,.75,1]),
    detail:view('warriors-meadow',[-20,3,-9],[-5,17,17],[[-29,.1,-18],[-11,8,1]],[.3,.85,1]),
  },
  'psyche-descent':{
    overview:view('psyche-descent',[0,9,-2],[59,56,84],[[-34,0,-33],[33,29,34]],[.35,1.2,1]),
    // Read the entrusted box at character scale. Keep the original bearing;
    // portrait fitting now frames the carrier rather than an eight-unit patch of empty floor.
    action:view('psyche-descent',[3,1.45,5],[10,7.82,19.7],[[1.6,.05,3.6],[4.4,2.85,6.4]],[.1,.75,1]),
    // Desktop detail must include the entire descending stair, not just the shaft.
    // Tread 17 reaches x=.11, z=14.785; preserve the existing close portrait bounds.
    detail:view('psyche-descent',[-14,12,-14],[13,30,28],[[-24,.1,-25],[-5,28,-4]],[.25,.95,1],[[-24,.05,-25],[.2,28,15]]),
  },
});
