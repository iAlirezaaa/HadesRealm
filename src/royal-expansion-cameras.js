import { PHASE_FIVE_REGIONS } from './phase-five-layout.js';

const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const footprint = (outline, approach, base = 3.4) => ({ outline, top: .05, approach, base });
// Shared with the country slopes and road ends. The harbour stops on the dry
// southern bank; only its open timber jetties extend above Acheron.
export const ROYAL_EXPANSION_FOOTPRINTS = freeze({
  'hades-treasury': footprint([[-38,21],[-36,-23],[-22,-32],[19,-32],[37,-20],[38,20],[21,30],[-19,30]], [0,.16,28]),
  'palace-halls': footprint([[-32,25],[-32,-27],[32,-27],[32,25],[20,29],[-20,29]], [0,.16,27]),
  'charon-dock': footprint([[-28,-12],[27,-12],[29,17],[20,25],[-23,25],[-29,13]], [0,.16,23], .6),
  'ascalaphus-orchard': footprint([[-25,15],[-24,-18],[-10,-24],[17,-22],[25,-9],[23,18],[8,24],[-17,23]], [0,.16,22]),
  'menoetes-pasture': footprint([[-42,24],[-40,-25],[-20,-34],[22,-33],[41,-20],[42,22],[21,33],[-18,34]], [0,.16,31]),
  'horn-ivory-gates': footprint([[-33,23],[-32,-23],[-16,-30],[20,-29],[33,-20],[32,23],[15,30],[-17,29]], [0,.16,28]),
  waystation: footprint([[-34,20],[-31,-23],[-14,-28],[20,-26],[34,-13],[33,23],[15,29],[-18,28]], [0,.16,26], .6),
});
const view = (id, target, position, bounds, portraitOffset = [.18,1.05,1]) => {
  const p = PHASE_FIVE_REGIONS[id], world = ([x,y,z]) => [p.x+x,p.y+y,p.z+z];
  return {target:world(target),position:world(position),bounds:bounds.map(world),portraitOffset};
};
export const ROYAL_EXPANSION_VIEWS = freeze({
  'hades-treasury': {
    overview:view('hades-treasury',[0,9,-2],[65,65,91],[[-38,.05,-32],[38,30,30]]),
    action:view('hades-treasury',[4,2.2,7],[15,11,30],[[0,.05,3],[8,4.6,11]],[.18,.68,1]),
    detail:view('hades-treasury',[0,8,-17],[0,23,32],[[-12,.05,-23],[12,20,-10]],[0,.8,1]),
  },
  'palace-halls': {
    overview:view('palace-halls',[0,10,-2],[61,68,92],[[-32,.05,-27],[32,27,29]],[.22,1.35,1]),
    action:view('palace-halls',[0,4.7,-13],[0,19,35],[[-14,.05,-18],[14,9,-7]],[0,1.05,1]),
    detail:view('palace-halls',[-19,7,2],[-4,22,33],[[-26,.05,-7],[-12,19,11]],[.24,1,1]),
  },
  'charon-dock': {
    overview:view('charon-dock',[0,3,-2],[62,59,83],[[-29,-1.8,-34],[29,15,25]],[.28,1.2,1]),
    action:view('charon-dock',[8,1.2,-6],[17,10,16],[[5,.05,-9],[11,3,-3]],[.18,.8,1]),
    detail:view('charon-dock',[-10,-1.4,-26],[7,17,-5],[[-14,-2.1,-33],[-6,.9,-19]],[.3,1.2,1]),
  },
  'ascalaphus-orchard': {
    overview:view('ascalaphus-orchard',[0,5,0],[49,47,67],[[-25,.05,-24],[25,15,24]],[.22,1.15,1]),
    action:view('ascalaphus-orchard',[8,4.8,3],[15,10,20],[[6,3.5,1],[10,6.4,5]],[.12,.65,1]),
    detail:view('ascalaphus-orchard',[-10,2,-2],[-1,15,23],[[-18,.05,-9],[-3,8,5]],[.15,1,1]),
  },
  'menoetes-pasture': {
    overview:view('menoetes-pasture',[0,4,0],[72,68,102],[[-42,.05,-34],[42,15,34]],[.25,1.25,1]),
    action:view('menoetes-pasture',[3,1.3,13],[14,10,31],[[-2,.05,8],[8,3.7,18]],[.18,.8,1]),
    detail:view('menoetes-pasture',[-16,1.2,-3],[-5,15,23],[[-25,.05,-12],[-8,4.5,6]],[.15,1.05,1]),
  },
  'horn-ivory-gates': {
    overview:view('horn-ivory-gates',[0,11,-1],[61,67,92],[[-33,.05,-30],[33,29,30]],[.1,1.2,1]),
    action:view('horn-ivory-gates',[-16,12,-8],[-9,24,41],[[-25,.05,-13],[-7,29,-3]],[.12,.65,1]),
    detail:view('horn-ivory-gates',[16,12,-8],[23,24,41],[[7,.05,-13],[25,29,-3]],[.12,.65,1]),
  },
  waystation: {
    overview:view('waystation',[0,7,0],[61,59,83],[[-34,.05,-28],[34,27,29]],[.25,1.2,1]),
    action:view('waystation',[9,1.6,10],[21,11,32],[[5,.05,6],[13,3.6,14]],[.18,.8,1]),
    detail:view('waystation',[-17,11,-10],[8,29,31],[[-24,.05,-17],[-10,27,-3]],[.2,1,1]),
  },
});
