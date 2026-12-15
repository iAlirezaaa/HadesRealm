// An invisible root suppresses its entire SVG clone hierarchy. Refresh all
// descendants on the first visible frame; never reuse stale transforms.
export function syncMotionRecord(record, ancestorsVisible, syncPair) {
  if (!ancestorsVisible(record.source)) {
    record.pairs[0].sourceVisible = false;
    record.clone.visible = false;
    return false;
  }
  for (const pair of record.pairs) syncPair(pair);
  return true;
}

// Visibility is propagated in preorder even for hidden descendants, since
// occlusion probes also read sourceVisible. Hidden clones cannot contribute
// to projection; defer their expensive transform and property copies until
// they become visible again. Always refresh the complete visible pair.
export function syncMotionPair(pair, ancestorsVisible) {
  const { source, clone, parentPair } = pair;
  pair.sourceVisible = source.visible && (parentPair ? parentPair.sourceVisible : ancestorsVisible(source.parent));
  clone.visible = pair.sourceVisible;
  if (!pair.sourceVisible) return false;
  clone.position.copy(source.position);
  clone.quaternion.copy(source.quaternion);
  clone.scale.copy(source.scale);
  clone.matrix.copy(parentPair ? source.matrix : source.matrixWorld);
  clone.matrixWorld.copy(source.matrixWorld);
  clone.renderOrder = source.renderOrder;
  clone.frustumCulled = source.frustumCulled;
  if (source.geometry) clone.geometry = source.geometry;
  if (source.material) clone.material = source.material;
  return true;
}
