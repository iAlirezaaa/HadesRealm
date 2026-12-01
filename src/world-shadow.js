// PCF in Three r187 combines five Vogel samples with hardware bilinear
// comparisons. Its farthest tap is sqrt(.9) radii plus one texel from the
// receiver. Match the filter's world-space radius at both supported map sizes.
// Current 510-unit span / 849-unit depth: 2048 -> radius .5, bias -.0002;
// 1024 -> radius .25, bias -.00045. Both retain normalBias .12 and all casters.
// This bounds acne on horizontal ground; steep faces and contact softness
// still require actual GPU image review after changing the lighting setup.
export function worldShadowSettings({mapSize,cameraSpan,depthRange,lightDirection}) {
  const normalBias=.12,texel=cameraSpan/mapSize,radius=mapSize/4096;
  const [x,y,z]=lightDirection,length=Math.hypot(x,y,z),up=Math.abs(y)/length;
  const slope=Math.hypot(x,z)/Math.abs(y);
  // A normal offset clears a horizontal caster by normalBias/up along the
  // light ray. Cover the remaining PCF depth slope, with a small depth margin.
  // Quantize conservatively instead of increasing the shadow-map allocation.
  const footprint=texel*(1+Math.sqrt(.9)*radius)*slope;
  const needed=Math.max(0,(footprint-normalBias/up)/depthRange)+.00001;
  const bias=-Math.max(.0002,Math.ceil(needed/.00005)*.00005);
  return {normalBias,radius,bias};
}
