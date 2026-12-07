// The renderer suggests anchor positions. This final pass uses measured DOM
// rectangles, so long Persian/English names and compact icons obey the same
// collision rule. Hidden labels keep their independent atlas destinations.
const validRect = rect => rect && [rect.left, rect.right, rect.top, rect.bottom].every(Number.isFinite) &&
  rect.right > rect.left && rect.bottom > rect.top;
const overlaps = (a, b, gap) => a.left < b.right + gap && a.right > b.left - gap &&
  a.top < b.bottom + gap && a.bottom > b.top - gap;

export function visibleLandmarkLabels(candidates, { width, height, occluders = [], priorityIds = [], margin = 12, gap = 6 } = {}) {
  const visible = new Set(), occupied = [];
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return visible;
  const priority = new Map();
  for (const id of priorityIds) if (id && !priority.has(id)) priority.set(id, priority.size);
  const ranked = candidates.map((candidate, index) => ({ ...candidate, index }))
    .sort((a, b) => (priority.get(a.id) ?? Infinity) - (priority.get(b.id) ?? Infinity) || a.index - b.index);
  const blockers = occluders.filter(validRect);
  for (const { id, rect } of ranked) {
    if (!validRect(rect) || visible.has(id)) continue;
    if (rect.left < margin || rect.right > width - margin || rect.top < margin || rect.bottom > height - margin) continue;
    if (blockers.some(other => overlaps(rect, other, gap)) || occupied.some(other => overlaps(rect, other, gap))) continue;
    visible.add(id);
    occupied.push(rect);
  }
  return visible;
}

// A rejected projection has no rectangle to measure. Keep its last CSS
// position until the next visible projection, then update before revealing it.
// This avoids dirtying hidden labels during every camera update.
export function applyProjectedLandmark(element, { x, y, visible }, canvasRect) {
  if (!visible) {
    if (!element.hidden) element.hidden = true;
    return false;
  }
  const left = `${canvasRect.left + x}px`, top = `${canvasRect.top + y}px`;
  if (element.style.left !== left) element.style.left = left;
  if (element.style.top !== top) element.style.top = top;
  if (element.hidden) element.hidden = false;
  return true;
}
