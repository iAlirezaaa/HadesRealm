// The compact panel scrolls the caption; wider panels scroll its paragraph.
// Reading is independent of the narrative clock and camera shortcuts.
export function resetMythCaption(element) {
  const caption = element.querySelector('.myth-beat-copy');
  if (caption) caption.scrollTop = 0;
  const text = element.querySelector('#myth-beat-text');
  if (text) text.scrollTop = 0;
}

export function handleMythCaptionKey(event) {
  const caption = event.target.closest('.myth-beat-copy');
  if (!caption || event.altKey || event.ctrlKey || event.metaKey) return false;
  const keys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'];
  if (!keys.includes(event.key)) return false;
  event.preventDefault();
  event.stopPropagation();
  // Choose the actual scroll container at the current responsive breakpoint.
  const paragraph = caption.querySelector('#myth-beat-text');
  const target = [caption, paragraph].find(node => node && node.scrollHeight > node.clientHeight + 1);
  if (!target) return true;
  const page = Math.max(1,target.clientHeight - 16);
  const delta = { ArrowUp:-24, ArrowDown:24, PageUp:-page, PageDown:page }[event.key];
  if (event.key === 'Home') target.scrollTop = 0;
  else if (event.key === 'End') target.scrollTop = target.scrollHeight - target.clientHeight;
  else if (delta !== undefined) target.scrollTop = Math.max(0,Math.min(target.scrollHeight-target.clientHeight,target.scrollTop+delta));
  return true;
}

// A camera or language refresh rebuilds the panel, not the narrative moment.
// Preserve reading progress across responsive scroll-container changes.
function captionScroller(caption) {
  return [caption, caption?.querySelector('#myth-beat-text')].find(node => node && node.scrollHeight > node.clientHeight + 1);
}

export function captureMythCaption(element) {
  const caption = element.querySelector('.myth-beat-copy');
  const { mythId, beatId } = element.dataset;
  if (!caption || !mythId || !beatId) return null;
  const target = captionScroller(caption);
  return { mythId, beatId, progress: target ? Math.max(0,Math.min(1,target.scrollTop/(target.scrollHeight-target.clientHeight))) : 0,
    focused: caption.ownerDocument.activeElement === caption };
}

export function restoreMythCaption(element, saved) {
  if (!saved || saved.mythId !== element.dataset.mythId || saved.beatId !== element.dataset.beatId) return false;
  const caption = element.querySelector('.myth-beat-copy');
  if (!caption) return false;
  if (saved.focused) caption.focus({preventScroll:true});
  const target = captionScroller(caption);
  if (target) target.scrollTop = saved.progress*(target.scrollHeight-target.clientHeight);
  return true;
}
