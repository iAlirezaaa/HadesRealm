import { WORLD_PASSAGES, WORLD_PORTALS, SURFACE_PRECINCTS, getPassagePath } from './world-passages.js';

// Layer filtering changes chart context, never the canonical 42 place IDs.
export function atlasPlacesForLevel(places,level='all') {
  if(level==='surface')return places.flatMap(place=>{
    const portal=WORLD_PORTALS.find(portal=>portal.regionId===place.id&&portal.levelId==='surface');
    return portal?[{...place,title:portal.title,x:portal.position[0],y:portal.position[1],z:portal.position[2],portalId:portal.id}]:[];
  });
  if(level==='tartarus')return places.filter(place=>['tartarus','titan-prison'].includes(place.id));
  if(level==='underworld')return places.filter(place=>!['tartarus','titan-prison'].includes(place.id));
  return places;
}
export const atlasPassagesForLevel=level=>WORLD_PASSAGES.filter(route=>level==='all'||route.levels.includes(level));
const path=points=>points.map(([x,z],i)=>`${i?'L':'M'}${x.toFixed(3)},${z.toFixed(3)}`).join(' ')+'Z';
export function atlasPassageGeometry() {
  return `<g id="atlas-surface-terrain">${SURFACE_PRECINCTS.map(precinct=>{
    const translate=points=>points.map(([x,z])=>[x+precinct.origin[0],z+precinct.origin[2]]);
    return `<path class="atlas-upper-land" d="${path(translate(precinct.outline))}"/><path class="atlas-upper-water" d="${path(translate(precinct.water))}"/>`;
  }).join('')}</g><g data-explorer-map-layer="passages" id="atlas-passage-lines">${WORLD_PASSAGES.map(route=>`<path data-atlas-route-line="${route.id}" d="${getPassagePath(route.id).points.map(([x,,z],i)=>`${i?'L':'M'}${x.toFixed(3)},${z.toFixed(3)}`).join(' ')}"/>`).join('')}${WORLD_PORTALS.map(portal=>`<circle data-atlas-portal-level="${portal.levelId}" cx="${portal.position[0]}" cy="${portal.position[2]}" r="4"/>`).join('')}</g>`;
}
export function passageProfile(id) {
  const route=getPassagePath(id);if(!route)return null;
  const minY=Math.min(...route.points.map(p=>p[1])),maxY=Math.max(...route.points.map(p=>p[1]));
  const points=route.points.map((point,index)=>[20+route.distances[index]/route.length*240,20+(maxY-point[1])/Math.max(1,maxY-minY)*88]);
  return {points,minY,maxY,length:route.length,path:points.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')};
}
