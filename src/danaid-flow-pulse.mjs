// Scale cross-sections around their own centers, not the complete stream
// around its lip. The original maximum-width bounds remain conservative.
export function pulseTubePositions(target, rest, centers, verticesPerRing, factor) {
  // Hoist the center reads and vertex stride out of the inner loop. Keep the
  // same arithmetic order so the Float32 positions are bit-identical.
  const stride = verticesPerRing * 3;
  for (let c = 0, start = 0; c < centers.length; c += 3, start += stride) {
    const x = centers[c], y = centers[c + 1], z = centers[c + 2];
    const end = start + stride;
    for (let v = start; v < end; v += 3) {
      target[v] = x + (rest[v] - x) * factor;
      target[v + 1] = y + (rest[v + 1] - y) * factor;
      target[v + 2] = z + (rest[v + 2] - z) * factor;
    }
  }
}
