import { WORLD_PLACES } from './world-plan.js';

const parents = new Map(WORLD_PLACES.map(place => [place.id, place.parent]));

// Region cylinders are generous navigation targets, not opaque geometry. When
// a ray reaches the focused child, its enclosing navigation targets must not
// steal the click. Retain distance ordering for stories and unrelated places;
// without a hit on that child, keep normal picking (including the overview).
export function pickWorldTarget(intersections, focusedRegionId = null) {
  const ignored = new Set();
  if (focusedRegionId && intersections.some(hit => hit.object?.userData?.id === focusedRegionId)) {
    let parent = parents.get(focusedRegionId);
    while (parent && !ignored.has(parent)) {
      ignored.add(parent);
      parent = parents.get(parent);
    }
  }

  let nearest = null;
  for (const hit of intersections) {
    const id = hit.object?.userData?.id;
    if (!id || ignored.has(id)) continue;
    if (!nearest || hit.distance < nearest.distance) nearest = hit;
  }
  return nearest?.object.userData.id || null;
}
