// Local coordinates of the recumbent figure. Preserve the authored head
// and torso; the narrower neck bridges their previously disjoint solids.
const vec=(...xyz)=>Object.freeze(xyz);
const segment=(from,to,radius)=>Object.freeze({from,to,radius});
export const TITYOS_BODY_LAYOUT=Object.freeze({
  torso:segment(vec(-8,3.8,-2),vec(5,3.6,-2),2.25),
  head:Object.freeze({center:vec(-12,4.3,-2),scale:vec(2.3,2.15,2)}),
  neck:segment(vec(-10.7,4.2,-2),vec(-7.5,3.8,-2),.95),
});
