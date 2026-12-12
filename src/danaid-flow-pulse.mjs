// Scale cross-sections around their own centers, not the complete stream
// around its lip. The original maximum-width bounds remain conservative.
export function pulseTubePositions(target, rest, centers, verticesPerRing, factor) {
  for (let ring = 0; ring < centers.length / 3; ring++) {
    const c = ring * 3;
    for (let j = 0; j < verticesPerRing; j++) {
      const v = (ring * verticesPerRing + j) * 3;
      for (let axis = 0; axis < 3; axis++) {
        target[v + axis] = centers[c + axis] + (rest[v + axis] - centers[c + axis]) * factor;
      }
    }
  }
}
