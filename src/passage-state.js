import { getPassage } from './world-passages.js';

// The scene supplies elapsed time. There is no independent playback timer and
// no visit/bookmark side effect: a section is a reading of a route, not a stop.
export function createPassageState() {
  let state = null;
  const snapshot = () => state && { ...state };
  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
  return {
    enter(id, { mode = 'section', reverse = false, progress = 0 } = {}) {
      if (!getPassage(id)) return false;
      state = { id, mode: ['surface', 'section', 'walk'].includes(mode) ? mode : 'section', reverse: Boolean(reverse), progress: clamp(progress), playing: false };
      return true;
    },
    setMode(mode) {
      if (!state || !['surface', 'section', 'walk'].includes(mode)) return false;
      state.mode = mode; state.playing = false; return true;
    },
    seek(value) { if (!state) return false; state.progress = clamp(value); state.playing = false; return true; },
    reverse() { if (!state) return false; state.reverse = !state.reverse; state.progress = 1 - state.progress; state.playing = false; return true; },
    play(value = true) {
      if (!state || state.mode === 'surface') return false;
      if (value && state.progress === 1) state.progress = 0;
      state.playing = Boolean(value); return true;
    },
    advance(seconds, motion = true) {
      if (!state?.playing || !motion || !Number.isFinite(seconds) || seconds <= 0) return false;
      state.progress = Math.min(1, state.progress + seconds / getPassage(state.id).duration);
      if (state.progress === 1) state.playing = false;
      return true;
    },
    getState: snapshot,
    exit() { state = null; },
  };
}
