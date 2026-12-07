import { PHASE_FOUR_REGIONS } from './phase-four-layout.js';

// Compositions for the five distinct memory/night settings. Positions are
// authored atlas geography; they do not claim one ancient map or chronology.
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const view = (id, target, position, bounds, portraitOffset) => {
  const place = PHASE_FOUR_REGIONS[id];
  const world = ([x, y, z]) => [place.x + x, place.y + y, place.z + z];
  return { target: world(target), position: world(position), bounds: bounds.map(world), portraitOffset };
};

export const MEMORY_VIEWS = freeze({
  'night-house': {
    overview: view('night-house', [0, 23, -5], [70, 73, 114], [[-40, 0, -35], [40, 58, 31]], [.45, 1.15, 1]),
    action: view('night-house', [0, 4.7, 3], [17, 14, 32], [[-5, .1, -1], [5, 9.3, 7]], [.12, .62, 1]),
    detail: view('night-house', [1, 3, 11], [1, 34, 30], [[-9.5, .1, 8], [10, 5.5, 13.5]], [.04, 1.6, 1]),
  },
  'dream-gates': {
    overview: view('dream-gates', [-3, 13, -5], [61, 67, 91], [[-36, 0, -38], [35, 34, 29]], [.4, 1.05, 1]),
    action: view('dream-gates', [0, 2.2, 8], [13, 12, 31], [[-6, .1, 3], [6, 5.5, 14]], [.18, .6, 1]),
    detail: view('dream-gates', [0, 16, -8], [0, 25, 53], [[-16, .1, -14], [16, 35, -3]], [0, .72, 1]),
  },
  lethe: {
    overview: view('lethe', [0, 3, 0], [62, 57, 78], [[-39, -.3, -32], [39, 11, 32]], [.4, 1.15, 1]),
    action: view('lethe', [1, 2.2, 15], [15, 12, 36], [[-7, .1, 9], [9, 5, 21]], [.3, .62, 1]),
    detail: view('lethe', [-14, .6, 8], [-3, 16, 33], [[-25, -.2, 2], [-4, 4, 15]], [.3, .9, 1]),
  },
  mnemosyne: {
    overview: view('mnemosyne', [0, 8, -2], [50, 53, 78], [[-29, 0, -29], [29, 24, 28]], [.4, 1.05, 1]),
    action: view('mnemosyne', [0, 2.5, 3], [13, 13, 31], [[-8, .1, -2], [8, 5.6, 9]], [.22, .65, 1]),
    detail: view('mnemosyne', [1, 1.7, 13], [8, 9, 28], [[-1, .1, 10], [3, 3.5, 16]], [.2, .8, 1]),
  },
  acherousia: {
    overview: view('acherousia', [0, 2, 0], [69, 69, 95], [[-48, -.3, -37], [48, 9, 37]], [.4, 1.15, 1]),
    action: view('acherousia', [34, 2, 4], [57, 14, 28], [[29, .1, -3], [40, 5, 12]], [.7, .65, 1]),
    detail: view('acherousia', [-9, 1.3, 0], [23, 28, 45], [[-25, -.3, -16], [15, 7, 14]], [.3, 1, 1]),
  },
});
