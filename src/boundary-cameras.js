import { PHASE_FOUR_REGIONS } from './phase-four-layout.js';

// Authored compositions for four distinct literary/regional traditions.
// Keeping this data free of Three.js lets the guide load before the renderer.
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
};
const view = (id, target, position, bounds, portraitOffset) => {
  const region = PHASE_FOUR_REGIONS[id], origin = [region.x, region.y, region.z];
  const world = point => point.map((n, i) => n + origin[i]);
  return { target: world(target), position: world(position), bounds: bounds.map(world), portraitOffset };
};
export const BOUNDARY_VIEWS = freeze({
  taenarum: {
    overview: view('taenarum', [-1, 9, -1], [55, 53, 82], [[-36,-2,-31],[34,26,47]], [.2,1.2,1]),
    // Keep the neighbouring labour tableau below this regional close-up while
    // retaining the cave threshold and respecting the host's minimum distance.
    action: view('taenarum', [-5, 2.0, 4], [-6, 7.5, 16], [[-8,0,1],[-2,4,7]], [.4,.55,1]),
    detail: view('taenarum', [17, 3.6, 1], [34, 13, 23], [[10,0,-6],[25,9,9]], [.45,.8,1]),
  },
  oceanus: {
    overview: view('oceanus', [-5, 2, -6], [110, 99, 142], [[-79,-2,-72],[61,15,69]], [.45,1.2,1]),
    action: view('oceanus', [43, 5.7, 6], [57, 13, 25], [[38,4,1],[48,9,11]], [.4,.6,1]),
    detail: view('oceanus', [-22, 2, -7], [18, 32, 49], [[-62,-1,-40],[21,12,29]], [.35,1.0,1]),
  },
  avernus: {
    overview: view('avernus', [0, 8, -2], [52, 64, 76], [[-37,-8,-36],[37,31,37]], [-.05,1.35,1]),
    action: view('avernus', [11.5, 5, -15], [28, 15, 13], [[8,2.4,-18.3],[16.6,6.5,-12.3]], [.12,.5,1]),
    detail: view('avernus', [-2, 7, -24], [12, 20, 0], [[-13,.5,-33],[10,23,-16]], [.1,1.2,1]),
  },
  'mourning-fields': {
    overview: view('mourning-fields', [0, 7, -2], [62, 61, 85], [[-46,-3,-43],[46,25,39]], [.3,1.2,1]),
    action: view('mourning-fields', [0, 2, 1], [19, 15, 44], [[-11,0,-7],[11,4.5,11]], [.2,.7,1]),
    detail: view('mourning-fields', [-26, 4, -17], [-36, 17, 12], [[-39,0,-30],[-14,16,-5]], [-.1,1.05,1]),
  },
});
