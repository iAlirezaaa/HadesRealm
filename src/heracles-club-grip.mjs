// The left hand reaches the near surface of the existing club. Preserve the
// rigid shoulder-to-palm length; the right arm remains free to aid Theseus.
export function heraclesClubGripDirection(shoulder) {
  const length=Math.hypot(.07,.49,.08);
  const dx=-.46-shoulder[0],dz=-.10-shoulder[2];
  const dy=-Math.sqrt(length*length-dx*dx-dz*dz);
  return [dx/length,dy/length,dz/length];
}
