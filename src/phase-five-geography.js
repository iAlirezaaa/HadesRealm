import { PHASE_FIVE_REGIONS } from './phase-five-layout.js';
import { ROYAL_EXPANSION_FOOTPRINTS } from './royal-expansion-cameras.js';
import { STORY_EXPANSION_FOOTPRINTS } from './story-expansion-cameras.js';

// Local floors, country slopes and the atlas use the same surveyed contours.
// Neither these roads nor the juxtaposition of traditions claims ancient adjacency.
export const EXPANSION_FOOTPRINTS = Object.freeze({...ROYAL_EXPANSION_FOOTPRINTS,...STORY_EXPANSION_FOOTPRINTS});
export const expansionEntry = id => {
  const p=PHASE_FIVE_REGIONS[id], f=EXPANSION_FOOTPRINTS[id];
  return [p.x+f.approach[0],p.y+f.approach[1],p.z+f.approach[2]];
};
export const EXPANSION_APRONS = Object.freeze(Object.entries(EXPANSION_FOOTPRINTS)
  .filter(([id,f])=>PHASE_FIVE_REGIONS[id].y+f.top>f.base+.1)
  .map(([id,f])=>{
    const p=PHASE_FIVE_REGIONS[id];
    return {id:id+'-foothills',outline:f.outline.map(([x,z])=>[p.x+x,p.z+z]),
      top:p.y+f.top,base:f.base,reach:Math.min(15,Math.max(6,(p.y-f.base)*.75))};
  }));

const road=(id,points,{base=3.4,width=4.5,bridge=false,regionId=null}={})=>({id,points,base,width,bridge,regionId});
const entryRoad=(id,points,options={})=>road(id+'-approach',[...points,expansionEntry(id)],{...options,regionId:id});
const entryHeight=id=>expansionEntry(id)[1];
// Finish the climb before the full-width deck reaches the raised stage lip.
// The surveyed X/Z paths and stage entrances stay fixed.
export const EXPANSION_CONNECTIONS = Object.freeze([
  entryRoad('palace-halls',[[20,25.12,-163],[8,25.12,-179]],{bridge:true,width:7}),
  entryRoad('forgetfulness-seats',[[-105,3.47,-191],[-88,entryHeight('forgetfulness-seats'),-182]]),
  entryRoad('charon-dock',[[32,.75,118],[65,.73,111],[96,.73,126]],{base:.6,width:6}),
  entryRoad('waystation',[expansionEntry('charon-dock'),[169,.73,123],[204,.73,171],[210,entryHeight('waystation'),222],[218,entryHeight('waystation'),285]],{base:.6,width:5}),
  entryRoad('orpheus-ascent',[[-145,.7,128],[-188,.73,172],[-193,.73,225],[-185,.73,278],[-151,entryHeight('orpheus-ascent'),283]],{base:.6,width:5}),
  entryRoad('psyche-descent',[[-265,.7,141],[-244,.73,141],[-233,.73,153],[-231,.73,178],[-244,.73,222],[-264,.73,288],[-290,1.3,312],[-322,entryHeight('psyche-descent'),312]],{base:.6,width:5}),
  entryRoad('ascalaphus-orchard',[[-181,3.53,-14],[-199,3.53,26],[-211,5.4,28],[-236,5.4,28],[-249,3.55,34]],{bridge:true,base:-1,width:4}),
  entryRoad('tiresias-precinct',[[-280,6.45,-267],[-294,6.45,-256],[-327,6.45,-267],[-365,3.53,-245],[-390,3.53,-222],[-418,3.53,-201]]),
  road('northwestern-district-road',[[-182,3.47,-255],[-212,3.53,-277],[-231,3.53,-355]],{width:5}),
  entryRoad('menoetes-pasture',[[-231,3.53,-355],[-208,entryHeight('menoetes-pasture'),-379]]),
  entryRoad('warriors-meadow',[[-231,3.53,-355],[-280,3.53,-370],[-315,entryHeight('warriors-meadow'),-382]]),
  road('northern-district-road',[[160,3.47,-217],[139,3.53,-242],[129,3.53,-272],[134,3.53,-345]],{width:5}),
  entryRoad('hades-treasury',[[134,3.53,-345],[70,3.53,-379],[31,entryHeight('hades-treasury'),-392]],{width:6}),
  entryRoad('horn-ivory-gates',[[134,3.53,-345],[176,3.53,-368],[184,entryHeight('horn-ivory-gates'),-387]],{width:5}),
  road('eastern-district-road',[[294,3.47,-207],[352,3.53,-216],[366,3.53,-285],[370,3.53,-348]],{width:5}),
  entryRoad('erinyes-sanctuary',[[370,3.53,-348],[345,entryHeight('erinyes-sanctuary'),-370]],{width:6}),
  entryRoad('tityos-rock',[[366,3.53,-285],[383,3.53,-237],[413,entryHeight('tityos-rock'),-249]],{width:5}),
  entryRoad('danaid-court',[[352,3.53,-216],[366,3.53,-197],[368,3.53,-155],[391,entryHeight('danaid-court'),-144]],{width:5}),
]);

export const EXPANSION_HILLS = Object.freeze([
  {id:'far-northwestern-ridge',x:-433,z:-394,rx:32,rz:40,base:3.4,top:25},
  {id:'cattle-country-ridge',x:-91,z:-439,rx:30,rz:23,base:3.4,top:21},
  {id:'treasury-hinterland',x:86,z:-455,rx:29,rz:23,base:3.4,top:28},
  {id:'dream-divide',x:253,z:-452,rx:26,rz:25,base:3.4,top:19},
  {id:'eastern-escarpment',x:479,z:-235,rx:16,rz:27,base:3.4,top:28},
  {id:'southern-return-ridge',x:-223,z:239,rx:20,rz:34,base:.6,top:15},
  {id:'southern-country-hills',x:-13,z:260,rx:43,rz:24,base:.6,top:18},
  {id:'roadside-country-hills',x:140,z:255,rx:32,rz:25,base:.6,top:16},
  {id:'southeastern-ridge',x:336,z:227,rx:35,rz:30,base:.6,top:20},
]);
