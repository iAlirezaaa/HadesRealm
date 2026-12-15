// Keep the authored octagonal profile of the handheld pouring vessel.
// Only the pouring variants have a hollow neck; static urns keep their lids.
const N=8,inner=.13;
const point=(r,y,i)=>[r*Math.sin(i*2*Math.PI/N),y,r*Math.cos(i*2*Math.PI/N)];
export function pouringMouthGeometry(){
  function ring(outer,low,high,bottom,top){
    const v=[];
    const tri=(a,b,c)=>v.push(...a,...b,...c);
    for(let i=0;i<N;i++){
      const a=point(outer,low,i),b=point(outer,low,i+1),c=point(outer,high,i),d=point(outer,high,i+1);
      const e=point(inner,low,i),f=point(inner,low,i+1),g=point(inner,high,i),h=point(inner,high,i+1);
      tri(a,b,c);tri(b,d,c);tri(e,g,f);tri(f,g,h);
      if(bottom){tri(a,e,b);tri(b,e,f);}
      if(top){tri(c,d,g);tri(d,h,g);}
    }
    return v;
  }
  // The rim overlaps the former upper .01 of the neck. Trim that hidden
  // interval and join the inner faces without a coplanar double surface.
  // The underside shoulder of the wider rim is retained only outside .19.
  const neck=ring(.19,.715,.955,true,false),rim=ring(.27,.955,1.045,false,true);
  for(let i=0;i<N;i++){
    const a=point(.27,.955,i),b=point(.27,.955,i+1),c=point(.19,.955,i),d=point(.19,.955,i+1);
    rim.push(...a,...c,...b,...b,...c,...d);
  }
  return {neck,rim};
}
// The tilted jar's lowest octagonal lip is at +X/-Z. Leave it outward,
// skirt the wall/handle, then descend toward the existing cistern target.
export const POUR_LIP=Object.freeze([.27*Math.SQRT1_2,1.045,-.27*Math.SQRT1_2]);
export const POUR_CLEARANCE=Object.freeze([Object.freeze([.45,1.02,-.25]),Object.freeze([.65,.62,.10])]);
export const POUR_MID_Y=3.05;
