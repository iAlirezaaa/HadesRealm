// Occlusion is a boolean query, not a request for the nearest intersection.
// Keep Raycaster's own layer filtering and per-object raycast semantics.
export function anyOccluderHit(raycaster, candidates, scratch, metrics) {
  scratch.length = 0;
  for (const object of candidates) {
    metrics.candidateRaycasts++;
    raycaster.intersectObject(object, false, scratch);
    if (scratch.length) {
      scratch.length = 0;
      return true;
    }
  }
  return false;
}
