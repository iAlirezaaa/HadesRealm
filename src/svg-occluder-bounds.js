// Conservative screen-space broad phase for the SVG motion layer's ray tests.
// A perspective box crossing the eye plane cannot be bounded by dividing all
// eight corners by w: its projected edges can extend beyond every corner.
// Keep such a box as a candidate; the actual mesh raycast decides occlusion.
export function projectOccluderBounds(box, e, out = {}) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let front = 0, behind = 0;
  const unbounded = () => Object.assign(out, { minX: -Infinity, minY: -Infinity, maxX: Infinity, maxY: Infinity });
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? box.max.x : box.min.x;
    const y = i & 2 ? box.max.y : box.min.y;
    const z = i & 4 ? box.max.z : box.min.z;
    const w = e[3]*x + e[7]*y + e[11]*z + e[15];
    if (!Number.isFinite(w)) return unbounded();
    if (w <= 0) { behind++; continue; }
    front++;
    const px = (e[0]*x + e[4]*y + e[8]*z + e[12])/w;
    const py = (e[1]*x + e[5]*y + e[9]*z + e[13])/w;
    if (!Number.isFinite(px) || !Number.isFinite(py)) return unbounded();
    minX = Math.min(minX, px); maxX = Math.max(maxX, px);
    minY = Math.min(minY, py); maxY = Math.max(maxY, py);
  }
  if (front && behind) return unbounded();
  // With every corner behind the eye there is no forward ray intersection.
  // The unchanged empty interval excludes these objects from the broad phase.
  return Object.assign(out, { minX, minY, maxX, maxY });
}
