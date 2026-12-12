// Each open tube begins inside the faceted head, rather than above its hair.
// Keep the two outer control points and the existing tube tessellation.
export const ERINYES_SERPENT_RADIUS = .038;
export function erinyesSerpentPoints(index) {
  if (!Number.isInteger(index) || index < 0 || index >= 5) throw new RangeError('Expected serpent index 0–4');
  const a = index / 5 * Math.PI * 2;
  return [
    [Math.cos(a)*.05,.055,Math.sin(a)*.05],
    [Math.cos(a)*.35,.28,Math.sin(a)*.32],
    [Math.cos(a+.4)*.37,.15,Math.sin(a+.4)*.36],
  ];
}
