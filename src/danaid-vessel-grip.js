// The vessel stays in its authored pouring pose. Aim the existing rigid
// supporting arm at a point just beneath its lower octagonal base.
export const DANAID_VESSEL_POSE = Object.freeze({
  position: Object.freeze([.32, 1.7, .28]), scale: .72,
  rotationX: -.8, rotationZ: -.46,
});

export function danaidSupportingHandDirection(shoulder) {
  const {position, scale, rotationX, rotationZ} = DANAID_VESSEL_POSE;
  // Three.js default Euler order XYZ: apply Z, then X (Y is zero).
  const y = -.06 * scale, z = -.18 * scale;
  const xz = -y * Math.sin(rotationZ), yz = y * Math.cos(rotationZ);
  const aim = [xz, yz * Math.cos(rotationX) - z * Math.sin(rotationX),
    yz * Math.sin(rotationX) + z * Math.cos(rotationX)];
  const delta = aim.map((v, i) => v + position[i] - shoulder[i]);
  const length = Math.hypot(...delta);
  return delta.map(v => v / length);
}
