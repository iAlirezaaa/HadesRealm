import { HERO_MYTH_EPISODES } from './hero-myth-episodes.js';
import { COSMIC_MYTH_EPISODES } from './cosmic-myth-episodes.js';

// Match each native scene's cycle and readable held poses. These are authored
// performance seconds, not chronology from an ancient source. Camera changes
// never seek these moments; the shared player chooses a moment explicitly.
const timing = {
  'odysseus-nekyia': { boundaries: [0, 7, 18, 28], cues: [2, 11, 21] },
  'hermes-procession': { boundaries: [0, 5, 18, 26], cues: [2, 11, 19] },
  'heracles-cerberus': { boundaries: [0, 7, 18, 28], cues: [2, 8.5, 24] },
  'chair-forgetfulness': { boundaries: [0, 7, 14, 28], cues: [2, 10.5, 20] },
  'alcestis-return': { boundaries: [0, 8, 22, 32], cues: [3, 12, 24] },
  'psyche-descent': { boundaries: [0, 8, 19, 34], cues: [3, 15, 26] },
  'titan-war': { boundaries: [0, 10, 19, 34], cues: [3, 15, 25] },
  'plato-judgment': { boundaries: [0, 7, 15, 28], cues: [3, 10, 18] },
};

export const EXPANDED_MYTH_NARRATIVES = Object.fromEntries(
  [...HERO_MYTH_EPISODES, ...COSMIC_MYTH_EPISODES].map(episode => {
    const { boundaries, cues } = timing[episode.id];
    const beats = episode.shots.map((shot, index) => ({
      id: shot.id, index, start: boundaries[index], end: boundaries[index + 1],
      duration: boundaries[index + 1] - boundaries[index], seekTime: cues[index],
      title: shot.title, text: shot.text,
    }));
    return [episode.id, { id: episode.id, duration: boundaries.at(-1), beats, shotCues: cues }];
  }),
);
