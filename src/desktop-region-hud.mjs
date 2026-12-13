// Bounded desktop regional fit. No renderer, DOM reads or frame-clock work.
export function desktopRegionHudEnabled(id,index,aspect) {
  // The tower crown is hidden by the breadcrumb in the authored desktop detail shot.
  return aspect>=.85&&((id==='tityos-rock'&&index===1)||(id==='psyche-descent'&&index===2));
}

export function projectRegionalEnvelope({bounds,target,position,width,height,fov}) {
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>{const l=Math.hypot(...a);return l>0?a.map(v=>v/l):null;};
  const back=unit(sub(position,target));if(!back)return null;
  const right=unit(cross([0,1,0],back));if(!right)return null;
  const up=cross(back,right), scale=height/(2*Math.tan(fov*Math.PI/360));
  const xs=[],ys=[];
  for(let i=0;i<8;i++){
    const p=sub([bounds[i&1?1:0][0],bounds[i&2?1:0][1],bounds[i&4?1:0][2]],position);
    const depth=-dot(p,back);if(!(depth>.2))return null;
    xs.push(width/2+scale*dot(p,right)/depth);ys.push(height/2-scale*dot(p,up)/depth);
  }
  return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
}

export function fitDesktopRegionEnvelope({bounds,target,position,width,height,fov,occluders=[],frame}) {
  if(!(width>0&&height>0&&fov>0&&fov<180)||!frame)return null;
  const projected=projectRegionalEnvelope({bounds,target,position,width,height,fov});
  if(!projected)return null;
  const margin=12;
  const overlap=(a,b)=>a.left<b.right+margin&&a.right>b.left-margin&&a.top<b.bottom+margin&&a.bottom>b.top-margin;
  if(projected.left>=margin&&projected.right<=width-margin&&projected.top>=margin&&projected.bottom<=height-margin&&!occluders.some(o=>overlap(projected,o)))return null;
  const fw=frame.right-frame.left,fh=frame.bottom-frame.top;
  if(fw<width*.25||fh<height*.12)return null;
  const delta=position.map((v,i)=>v-target[i]),distance=Math.hypot(...delta);
  const at=d=>target.map((v,i)=>v+delta[i]*d/distance);
  const measure=d=>projectRegionalEnvelope({bounds,target,position:at(d),width,height,fov});
  const fits=p=>p&&p.right-p.left<=fw*.96&&p.bottom-p.top<=fh*.96;
  let lo=distance,hi=distance,p=projected;
  if(!fits(p)){
    // Retreat only as far as necessary; never change the authored direction.
    while(!fits(p)&&hi<distance*4){hi=Math.min(distance*4,hi*1.25);p=measure(hi);}
    if(!fits(p))return null;
    for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(fits(measure(mid)))hi=mid;else lo=mid;}
    p=measure(hi);
  }
  return {position:at(hi),target:[...target],offsetX:(p.left+p.right-frame.left-frame.right)/2,offsetY:(p.top+p.bottom-frame.top-frame.bottom)/2};
}
