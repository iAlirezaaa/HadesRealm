import { WORLD_PLACES } from './world-plan.js';
import { regionView } from './region-explorations.js';
import { getPassage } from './world-passages.js';

const places = new Set(WORLD_PLACES.map(place => place.id));

// UI becomes usable before the lazy Three.js module finishes loading. Keep
// only the latest explicit camera intent; connecting the renderer must not
// replay abandoned stops or restore a bookmark without a user request.
export function createSceneNavigation() {
  let scene = null, pending = null, disposed = false;
  function apply(intent) {
    if (intent.kind === 'overview') scene.resetCamera();
    else if(intent.kind==='passage')scene.focusPassage(intent.id,intent.options);
    else if (intent.index === null || scene.focusRegionView(intent.id, intent.index) !== true) scene.focus(intent.id);
  }
  function request(intent) {
    if (disposed) return false;
    if (scene) apply(intent); else pending = intent;
    return true;
  }
  return {
    passage(id,options={}) {
      if(!getPassage(id))return false;
      return request({kind:'passage',id,options:{mode:['surface','section','walk'].includes(options.mode)?options.mode:'section'}});
    },
    travel(id, index) {
      if (!places.has(id)) return false;
      return request({ kind: 'place', id, index: Number.isInteger(index) && regionView(id, index) ? index : null });
    },
    overview: () => request({ kind: 'overview' }),
    connect(value) {
      if (disposed) return false;
      scene = value;
      const intent = pending; pending = null;
      if (intent) apply(intent);
      return Boolean(intent);
    },
    getPending: () => pending && { ...pending },
    cancel() { pending = null; },
    dispose() { disposed = true; pending = null; scene = null; },
  };
}
