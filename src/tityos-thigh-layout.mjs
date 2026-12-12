// Preserve the knee, radius and axis; close the narrow inner hip seam.
export function tityosThighLayout(side) {
  if(side!==-1&&side!==1)throw new RangeError('Tityos thigh side must be -1 or 1');
  const hip=[5,3.2,-2+side*1.2],to=[12,2.9,-2+side*2.4];
  const axis=to.map((v,i)=>v-hip[i]),length=Math.hypot(...axis);
  // Extend the existing cylinder backward along its axis, into the torso.
  return {from:hip.map((v,i)=>v-.30*axis[i]/length),to,radius:1.05};
}
