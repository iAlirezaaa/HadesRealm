// Keep both recumbent hands in their authored positions. Extend only the
// forearm ends into the faceted hands so the wrists are physically joined.
export function tityosWristLayout(side){
  if(side!==-1&&side!==1)throw new RangeError('Tityos wrist side must be -1 or 1');
  return {
    forearm:{from:[0,2.9,-2+side*6],to:[6.35,2.8,-2+side*6.2],radius:.62},
    hand:{center:[7,2.8,-2+side*6.2],scale:[1.1,.55,.7]},
  };
}
