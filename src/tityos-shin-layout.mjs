// Keep the ankle and axis fixed; extend the shin into the thigh at the knee.
export function tityosShinLayout(side) {
  if(side!==-1&&side!==1)throw new RangeError('Tityos shin side must be -1 or 1');
  const knee=[12,2.9,-2+side*2.4],to=[18,2.4,-2+side*2.8];
  const axis=to.map((v,i)=>v-knee[i]),length=Math.hypot(...axis);
  return {from:knee.map((v,i)=>v-.15*axis[i]/length),to,radius:.74};
}
