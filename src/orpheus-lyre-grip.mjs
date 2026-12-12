// Keep the palm on the lyre's existing soundbox, without stretching the arm.
export function orpheusLyreGripDirection(shoulder) {
  const length=Math.hypot(.07,.49,.08);
  const dx=.44-shoulder[0],dz=.24-shoulder[2];
  const dy=-Math.sqrt(length*length-dx*dx-dz*dz);
  return [dx/length,dy/length,dz/length];
}
