// Keep the blade and guard proportions; place the sword within reach of
// the existing rigid right arm, with the palm above the crossguard.
export const ODYSSEUS_SWORD = Object.freeze({x:.5, z:.45, bottom:.1, top:1.05, guardY:.94});

export function odysseusSwordHandDirection(shoulder) {
  const target = [ODYSSEUS_SWORD.x, 1, ODYSSEUS_SWORD.z];
  const delta = target.map((v, i) => v - shoulder[i]);
  const length = Math.hypot(...delta);
  return delta.map(v => v / length);
}
