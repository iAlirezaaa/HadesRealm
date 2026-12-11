// Six outlets lie halfway between the six load-bearing feet. The water disk
// is an eight-sided cylinder, not a circle; land on its actual exposed top.
export function danaidDrainLayout() {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (i + .5) * Math.PI / 3;
    const halfFace = Math.PI / 8;
    const faceOffset = ((angle % (2 * halfFace)) + 2 * halfFace) % (2 * halfFace) - halfFace;
    const waterEdge = 4.6 * Math.cos(halfFace) / Math.cos(faceOffset);
    // These directions are face normals of the twelve-sided wall (4.24).
    const endRadius = (4.24 + waterEdge) / 2;
    const point = (radius, y) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
    return { from: point(3.6, .52), to: point(endRadius, .36) };
  });
}
