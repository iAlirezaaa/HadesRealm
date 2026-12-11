// Preserve the front edge and height of every tread. Trim only the buried
// rear of the lower four boxes; the final tread still meets the upper terrace.
export function erinyesStairLayout(floorY) {
  const count=5, pitch=1.55, originalDepth=1.6;
  return Array.from({length:count}, (_,i)=>{
    const originalZ=14-i*pitch, height=.31+i*.30;
    const depth=i===count-1?originalDepth:pitch;
    return {height, depth, z:originalZ+(originalDepth-depth)/2, top:floorY+height};
  });
}
