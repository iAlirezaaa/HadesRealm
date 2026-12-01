const rect=(left,top,right,bottom)=>({left,top,right,bottom});

// Rounded outward from the actual 9f253 Persian 1280×800 / 390×844 captures.
// The compact phone fixture uses the current 44dvh card cap and 97px bottom
// offset; English deliberately exercises a taller card on the opposite side.
// Camera tools follow document direction: right in Persian, left in English.
export function mythHudRects(width,height,language='fa') {
  if(width>900) {
    const playerTop=language==='en'?283:343;
    return [rect(30,22,width-30,88),language==='en'?rect(30,110,294,158):rect(width-294,110,width-30,158),
      language==='en'?rect(width-258,123,width-30,height-117):rect(30,123,258,height-117),
      language==='en'?rect(30,playerTop,411,height-117):rect(width-411,playerTop,width-30,height-117),
      rect(30,height-100,width-30,height-20)];
  }
  const playerBottom=height-97;
  const playerHeight=width===390&&height===844&&language==='fa'?296:Math.min(height*.44,language==='en'?330:310);
  return [rect(14,12,width-14,60),language==='en'?rect(14,80,185,122):rect(width-185,80,width-14,122),
    rect(14,playerBottom-playerHeight,width-14,playerBottom),rect(9,height-86,width-9,height-10)];
}
