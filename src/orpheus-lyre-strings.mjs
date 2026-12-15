// The faceted soundbox narrows toward its top. Seat the two outer strings
// below that sloping face; preserve the five already seated strings.
export function ascentLyreStrings(){
  return Array.from({length:7},(_,i)=>{
    const x=-.22+i*.073;
    return {from:[x,i===0||i===6?.06:.12,.02],to:[x,.68,.02],radius:.007};
  });
}
