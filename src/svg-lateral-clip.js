// Conservative homogeneous clip test. A box is outside only when every
// corner is strictly beyond the same lateral plane; no division by w.
// Keep near/far and ambiguous (including eye-plane) cases for the renderer.
function maximum(a, b, c, d, lo, hi) {
  return a * (a >= 0 ? hi.x : lo.x) + b * (b >= 0 ? hi.y : lo.y) +
    c * (c >= 0 ? hi.z : lo.z) + d;
}

export function outsideLateralClip(box, m, padX = 0, padY = 0) {
  const lo = box?.min, hi = box?.max, epsilon = 1e-7;
  if (!lo || !hi || m?.length !== 16 || !Number.isFinite(padX) ||
      !Number.isFinite(padY) || padX < 0 || padY < 0) return false;
  for (const axis of ['x', 'y', 'z']) {
    if (!Number.isFinite(lo[axis]) || !Number.isFinite(hi[axis]) || lo[axis] > hi[axis]) return false;
  }
  for (let i = 0; i < 16; i++) if (!Number.isFinite(m[i])) return false;
  // SVGRenderer can project geometry behind the eye differently from a GPU;
  // do not change occlusion behavior for a box that reaches that plane.
  const maxNegativeW = maximum(-m[3], -m[7], -m[11], -m[15], lo, hi);
  if (!(maxNegativeW < -epsilon) || !Number.isFinite(maxNegativeW)) return false;
  for (let axis = 0; axis < 2; axis++) {
    const w = 1 + (axis === 0 ? padX : padY);
    for (let sign = -1; sign <= 1; sign += 2) {
      const max = maximum(w*m[3] + sign*m[axis], w*m[7] + sign*m[axis+4],
        w*m[11] + sign*m[axis+8], w*m[15] + sign*m[axis+12], lo, hi);
      if (Number.isFinite(max) && max < -epsilon) return true;
    }
  }
  return false;
}
