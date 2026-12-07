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
