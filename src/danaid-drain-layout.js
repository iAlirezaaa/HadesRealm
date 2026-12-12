// Six outlets pass between the six load-bearing feet and five bearer plinths.
// The water disk
// is an eight-sided cylinder, not a circle; land on its actual exposed top.
export function danaidDrainLayout() {
  return Array.from({ length: 6 }, (_, i) => {
    // The east/west bearer plinths cover the original radial endpoints.
    const angle = ((i + .5) * 60 + (i === 1 ? 10 : i === 4 ? -10 : 0)) * Math.PI / 180;
    const halfFace = Math.PI / 8;
    const faceOffset = ((angle % (2 * halfFace)) + 2 * halfFace) % (2 * halfFace) - halfFace;
    const waterEdge = 4.6 * Math.cos(halfFace) / Math.cos(faceOffset);
    // The shifted axes no longer coincide with wall face normals.
    const wallEdge = 4.24 / Math.max(...Array.from({length:12}, (_,j) => Math.cos(angle-j*Math.PI/6)));
    const endRadius = (wallEdge + waterEdge) / 2;
    const point = (radius, y) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
    return { from: point(3.6, .52), to: point(endRadius, .36) };
  });
}
