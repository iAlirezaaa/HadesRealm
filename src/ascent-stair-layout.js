// Keep each visible front edge and tread height. Trim the buried rear of
// every lower tread so neighbouring side faces no longer overlap.
export function ascentStairLayout(floorY) {
  const count = 28, pitch = 1.35, originalDepth = 1.42;
  return Array.from({length:count}, (_,i) => {
    const originalZ = 20-i*pitch;
    const height = .20+i*.32;
    const depth = i===count-1 ? originalDepth : pitch;
    const z = originalZ+(originalDepth-depth)/2;
    return {height, depth, z, top:floorY+height, trimZ:originalZ+.61};
  });
}
