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
