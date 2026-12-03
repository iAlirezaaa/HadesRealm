import { REGIONS, RIVER, riverCenterZ } from './world-layout.js';
import { ACHEROUSIA_LAKE, PHASE_FOUR_APPROACHES, NORTHERN_COAST_WATERLINE, TAENARUM_COAST_WATERLINE } from './phase-four-layout.js';
import { EXPANSION_APRONS, EXPANSION_CONNECTIONS, EXPANSION_HILLS } from './phase-five-geography.js';
import { MYTH_LAYOUTS } from './myth-episodes.js';

// All shapes below are authored game geography, not claims about ancient
// cosmography. Keep the regional anchors, local stages and ferry unchanged.
export const ACHERON_EXTENT = Object.freeze({ minX:-410, maxX:368 });
export function acheronHalfWidth(x) {
  return x > 315 ? 15.3 - 11.9 * Math.min(1,(x-315)/53) : 15.3;
}
export function acheronSurfaceY(x) {
  return RIVER.waterY - .3 * Math.max(0,Math.min(1,(-245-x)/165));
}
export const ACHERON_CENTRELINE = Object.freeze(Array.from({length:197},(_,i)=>{
  const x=ACHERON_EXTENT.minX+(ACHERON_EXTENT.maxX-ACHERON_EXTENT.minX)*i/196;
  return [x,acheronSurfaceY(x),riverCenterZ(x)];
}));
export const PIT_OUTLINE = Object.freeze(Array.from({length:28},(_,i)=>{
  const a=i/28*Math.PI*2,r=REGIONS.tartarus.radius+Math.sin(i*2.7)*2.1;
  return [REGIONS.tartarus.x+Math.cos(a)*r,REGIONS.tartarus.z+Math.sin(a)*r*.79];
}));
const bank=(start,end,side)=>Array.from({length:Math.ceil(Math.abs(end-start)/5)+1},(_,i)=>{
  const x=start+(end-start)*i/Math.ceil(Math.abs(end-start)/5);
  return [x,riverCenterZ(x)+side*(acheronHalfWidth(x)+(side<0?.1:.5))];
});
export const PALACE_TERRACE=[[-35,-96],[-34,-147],[-12,-171],[43,-169],[72,-145],[68,-103],[42,-91],[-12,-90]];
export const BLESSED_TERRACE=[[-211,-106],[-205,-157],[-173,-176],[-127,-172],[-109,-143],[-116,-94],[-158,-83],[-191,-91]];
// One outline per connected continent. No shared internal walls, duplicated
// coplanar tops or unsupported eastern bank. Preserve the pit and lake holes.
export const WORLD_LANDFORMS=Object.freeze([
  {id:'unified-mainland',top:3.4,bottom:-94,material:'ground',outline:[
    [-486,-355],[-415,-485],[-223,-490],[44,-493],[244,-490],[390,-484],
    [497,-386],[500,-220],[470,-105],[435,-15],[388,28],
    ...bank(368,-230,-1),[-309,46],[-314,-35],[-280,-85],[-230,-81],
    [-216,-145],[-179,-185],[-164,-208],[-182,-247],[-328,-247],
    [-356,-214],[-383,-183],[-475,-181],[-492,-260]
  ],holes:[PIT_OUTLINE],holeBottom:-68.6,waterline:NORTHERN_COAST_WATERLINE},
  {id:'unified-southern-country',top:.6,bottom:-30,material:'ash',outline:[
    ...bank(-240,368,1),[368,108],[407,153],[406,242],[341,319],[223,340],
    [93,296],[-40,314],[-183,321],[-372,320],[-395,245],[-360,205],
    [-300,185],[-240,180],[-244,160],[-247,150],[-284,155],[-313,147],
    [-313,121],[-281,112],[-244,118]
  ],holes:[ACHEROUSIA_LAKE.outline],holeBottom:null,waterline:{...TAENARUM_COAST_WATERLINE,lowerOrder:-7.1}},
]);
const local=(id,points)=>points.map(([x,z])=>[x+REGIONS[id].x,z+REGIONS[id].z]);
const ellipse=(rx,rz,n=32)=>Array.from({length:n},(_,i)=>[Math.cos(i/n*Math.PI*2)*rx,Math.sin(i/n*Math.PI*2)*rz]);
// Surveyed water and floor vertices are shared by the native environments
// and the atlas. Seas render behind land; lakes remain inside their basins.
export const AVERNUS_GROUND_OUTLINE=Object.freeze(local('avernus',ellipse(35,34,40).map((p,i)=>i===5?[26,29]:p)));
export const AVERNUS_LAKE_OUTLINE=Object.freeze(local('avernus',ellipse(18.5,16.2,40).map(([x,z])=>[x,z+2])));
export const TAENARUM_WATER_OUTLINE=Object.freeze(local('taenarum',[[-36,13],[-30,14],[-8,24],[15,24],[33,12],[35,47],[-36,47]]));
export const BLESSED_SEA_OUTLINE=Object.freeze([[-337,-221],[-303,-233],[-263,-224],[-233,-196],[-233,-130],[-249,-91],[-302,-88],[-338,-124]]);
export const ATLAS_WATER_BODIES=Object.freeze([
  {id:'acherousia-lake',kind:'lake',outline:ACHEROUSIA_LAKE.outline,waterY:ACHEROUSIA_LAKE.waterY},
  {id:'avernus-lake',kind:'lake',outline:AVERNUS_LAKE_OUTLINE,waterY:REGIONS.avernus.y+.10},
  {id:'taenarum-coastal-water',kind:'sea',outline:TAENARUM_WATER_OUTLINE,waterY:TAENARUM_COAST_WATERLINE.y},
  {id:'blessed-island-sea',kind:'sea',outline:BLESSED_SEA_OUTLINE,waterY:-.6},
]);
// Broad foothills outside the authored stage floors. Interior actor/camera
// coordinates are never rescaled, and the actual lake interiors stay open.
export const TERRAIN_APRONS=Object.freeze([
  ...EXPANSION_APRONS,
  {id:'palace-foothills',outline:PALACE_TERRACE,top:25,base:3.4,reach:19},
  {id:'elysium-foothills',outline:BLESSED_TERRACE,top:16,base:3.4,reach:12},
  {id:'night-foothills',outline:local('night-house',[[-39,24],[-40,-20],[-24,-33],[13,-35],[36,-21],[40,17],[21,31],[-16,29]]),top:18.04,base:3.4,reach:18},
  {id:'dream-foothills',outline:local('dream-gates',[[-35,21],[-32,-28],[-10,-39],[18,-35],[34,-21],[35,17],[13,29],[-14,28]]),top:10.04,base:3.4,reach:13},
  {id:'memory-foothills',outline:local('mnemosyne',[[-28,22],[-28,-19],[-12,-29],[16,-27],[29,-12],[27,22],[7,28],[-16,26]]),top:12.04,base:3.4,reach:13},
  {id:'lethe-foothills',outline:local('lethe',[[-39,22],[-37,-22],[-17,-33],[22,-30],[39,-16],[38,23],[16,33],[-21,31]]),top:4.24,base:3.4,reach:5},
  {id:'avernus-foothills',outline:AVERNUS_GROUND_OUTLINE,top:6.30,base:3.4,reach:8},
  {id:'mourning-foothills',outline:local('mourning-fields',[[-46,-11],[-40,-34],[-20,-43],[17,-42],[39,-29],[46,-3],[40,33],[14,39],[-21,35],[-42,20]]),top:10,base:3.4,reach:12},
]);
// The Orpheus court precedes the later Elysian foothill. Excavate its actual
// platform with a small construction clearance; retain the actor path, roads,
// cameras and the surrounding slope. Triangle clipping happens in the native
// relief builder, so a large original face cannot bridge this ground bed.
const orpheusCourt=MYTH_LAYOUTS.orpheus;
export const TERRAIN_COURTS=Object.freeze([Object.freeze({
  id:'orpheus-court',floor:3.414,
  minX:orpheusCourt.position[0]-orpheusCourt.platform[0]/2-.2,
  maxX:orpheusCourt.position[0]+orpheusCourt.platform[0]/2+.2,
  minZ:orpheusCourt.position[2]-orpheusCourt.platform[1]/2-.2,
  maxZ:orpheusCourt.position[2]+orpheusCourt.platform[1]/2+.2,
})]);
// Interstitial hills give the expanded country continuous changes of relief
// without piling new rocks into the populated stages or over the water.
export const RELIEF_HILLS=Object.freeze([
  ...EXPANSION_HILLS,
  {id:'northwest-ridge',x:-211,z:-318,rx:31,rz:25,base:3.4,top:20},
  {id:'western-saddle',x:-183,z:-285,rx:24,rz:23,base:3.4,top:12},
  {id:'northern-saddle',x:-21,z:-322,rx:24,rz:25,base:3.4,top:16},
  {id:'oath-hinterland',x:88,z:-282,rx:32,rz:25,base:3.4,top:19},
  {id:'north-ridge',x:117,z:-341,rx:34,rz:20,base:3.4,top:24},
  {id:'dream-hinterland',x:321,z:-322,rx:23,rz:22,base:3.4,top:19},
  {id:'eastern-ridge',x:321,z:-230,rx:26,rz:22,base:3.4,top:17},
  {id:'eastern-low-ridge',x:320,z:-43,rx:23,rz:25,base:3.4,top:12},
  {id:'fire-valley-foothills',x:272,z:-45,rx:27,rz:19,base:3.4,top:13},
  {id:'arrival-country-ridge',x:-76,z:147,rx:24,rz:12,base:.6,top:5.8},
  {id:'southern-ridge',x:150,z:145,rx:34,rz:22,base:.6,top:12},
  {id:'southern-foothills',x:245,z:125,rx:38,rz:26,base:.6,top:9},
]);
const road=(id,width,points,base=3.4)=>({id,width,points,base});
// Native floor raycasts require the deck to finish its ascent before the
// stage boundary, including the outside edge of each road. Added controls
// lie on the existing plan; all original junction and entry heights remain.
const raisedApproaches={
  'night-approach':[[206,3.47,-60],[219,12.2,-87],[205,18.15,-90],[156,18.15,-86]],
  'memory-approach':[[160,3.47,-190],[160,3.47,-217],[185.2,12.15,-258.4],[188,12.15,-263]],
  'dream-approach':[[160,3.47,-217],[225,5,-239],[238.5,10.15,-253.25],[243,10.15,-258]],
  'mourning-approach':[[-105,3.47,-191],[-130,3.47,-230],[-92,10.15,-247],[-63,10.15,-265]],
};
// Each connector joins an existing path or a named stage approach. The
// ferry and offshore islands deliberately have no artificial land crossing.
export const WORLD_CONNECTIONS=Object.freeze([
  ...EXPANSION_CONNECTIONS,
  ...PHASE_FOUR_APPROACHES.map(r=>({...r,base:r.bridge?-9:r.id==='acherousia-approach'||r.id==='taenarum-coast-road'?.6:3.4,
    // Move the existing bridge's mainland landing east of Cocytus.
    points:r.id==='oceanus-shore-bridge'?[[-210,5.9,-92],[-228,5.9,-93],[-250,3.55,-91],...r.points.slice(2)]:raisedApproaches[r.id]||r.points})),
  road('south-bank-link',5,[[-130,.68,117],[-113,.70,127],[-79,.70,135],[-43,.70,131]],.6),
  road('west-bank-link',5,[[-232,.70,127],[-208,.70,135],[-172,.70,136],[-145,.70,128],[-130,.68,117]],.6),
  road('northern-network-link',5,[[156,18.15,-86],[174,18.12,-91],[187,18.12,-98],[199.1,18.12,-101.85],[209,14,-105],[217,8,-125],[214,3.53,-164],[185,3.53,-189],[160,3.47,-190]]),
  road('asphodel-network-link',4,[[-92,3.48,-48],[-108,3.53,-55],[-132,3.53,-61]]),
  road('western-network-link',5,[[-132,3.53,-61],[-157,3.53,-72],[-183,3.53,-82],[-194,3.9,-88],[-210,5.9,-92]]),
  road('west-to-mourning',5,[[-132,3.53,-61],[-108,3.53,-83],[-100,3.53,-124],[-101,3.53,-159],[-105,3.47,-191]]),
  road('garden-approach',4,[[-132,3.53,-61],[-153,3.53,-52],[-174,3.53,-32],[-181,3.53,-14]]),
  road('cocytus-approach',4,[[-183,3.53,-82],[-193,3.53,-72],[-201,3.55,-56],[-207,3.60,-47],[-211.9,3.58,-48]]),
  road('styx-approach',4,[[20,3.48,-60],[50,3.53,-72],[78,3.53,-110],[95,3.53,-141],[112.3,3.54,-158]]),
  road('judgement-to-east',5,[[47,3.48,-10],[67,3.53,-18],[83,3.53,-27],[89,3.53,-77],[101,3.53,-86],[143,3.53,-79],[181,3.53,-66],[206,3.47,-60]]),
  road('phlegethon-approach',4,[[206,3.47,-60],[200,3.53,-42],[194,3.53,-18],[194,3.53,11],[201,3.53,29]]),
  road('phlegethon-east-bank',4,[[206,3.47,-60],[234,3.53,-37],[241,3.53,-15],[230,3.53,1],[218,3.60,13]]),
  road('punishment-approach',4,[[83,3.53,-27],[87,3.53,-43],[95,3.53,-49]]),
]);
// The two Elysium-side legs of this existing road cross coarse apron faces.
// Use the rendered strip's own sections, with .2 clearance at either edge;
// no control point, deck height or visible road width is changed.
const mourningRoad=WORLD_CONNECTIONS.find(route=>route.id==='west-to-mourning');
const mourningSections=stripSections(mourningRoad.points,mourningRoad.width+.4,2.5);
export const TERRAIN_ROAD_CUTS=Object.freeze(mourningSections.slice(1).flatMap((section,index)=>{
  const previous=mourningSections[index];
  if(previous.center[2]>-82.999999||section.center[2]<-159.000001)return [];
  return [Object.freeze({id:'mourning-road-'+index,floor:Math.min(previous.center[1],section.center[1])-.08,
    polygon:Object.freeze([previous.left,previous.right,section.right,section.left].map(point=>Object.freeze([point[0],point[2]]))),
  })];
}));
// Exact local join equations are also used by the existing regional scenes.
export const cocytusX=t=>-214+Math.sin(t*Math.PI*1.65-.7)*2.25;
export const phlegethonX=t=>211+Math.sin(t*Math.PI*1.7-.9)*2.7;
export const amelesZ=x=>-140+9+Math.sin(x*.09)*2.3;
const reach=(id,kind,width,points,end=null)=>({id,kind,width,points,end});
export const RIVER_REACHES=Object.freeze([
  reach('cocytus-headwaters','cocytus',4.2,[[-222,6.8,-106],[-220,5.4,-97],[-217,3.55,-88],[cocytusX(0),3.53,-83.08],[cocytusX(.015),3.53,-82.46]],'spring'),
  reach('cocytus-to-acheron','cocytus',4.2,[[cocytusX(.985),3.53,-47.54],[cocytusX(1),3.53,-47],[-220,3.53,-31],[-222,3.52,-11],[-225,3.52,19],[-223,3.51,40],[-223,3.50,riverCenterZ(-223)-15.4],[-223,-1.16,riverCenterZ(-223)-12.8]],null),
  reach('styx-downstream','styx',4.6,[[94,3.52,-173],[90,3.52,-173],[85,3.52,-175],[80,3.51,-188],[73,3.51,-211],[55,3.51,-228],[52,3.51,-245],[52,3.51,-261],[65,3.51,-273]],'sink'),
  reach('phlegethon-downstream','phlegethon',6.4,[[phlegethonX(.985),3.54,36.28],[phlegethonX(1),3.54,37],[215,3.54,38],[230,3.54,35],[250,3.53,26],[276,3.53,12],[301,3.52,12],[322,3.52,22]],'sink'),
  reach('ameles-headwaters','ameles',2.9,[[331,6.2,-188],[340,5.3,-173],[348,4.4,-153],[349.5,4.275,-137],[347,4.275,amelesZ(34)],[344,4.275,amelesZ(34)],[343.6,4.275,amelesZ(33.6)]],'spring'),
  reach('ameles-downstream','ameles',2.9,[[276.4,4.275,amelesZ(-33.6)],[276,4.275,amelesZ(-34)],[270,4.275,amelesZ(-34)],[264,3.56,-127],[252,3.54,-116],[249,3.53,-95],[257,3.52,-75]],'sink'),
]);
// The small map also includes the water inside the existing local stages,
// not just their added extensions, so the map cannot show a false break.
export const ATLAS_WATER_REACHES=Object.freeze([
  ...RIVER_REACHES,
  {id:'cocytus-local',kind:'cocytus',width:4.2,points:Array.from({length:49},(_,i)=>[cocytusX(i/48),3.53,-83+36*i/48])},
  {id:'phlegethon-local',kind:'phlegethon',width:6.4,points:Array.from({length:49},(_,i)=>[phlegethonX(i/48),3.54,-11+48*i/48])},
  {id:'ameles-local',kind:'ameles',width:2.9,points:Array.from({length:33},(_,i)=>{const x=-34+i*68/32;return[310+x,4.275,amelesZ(x)];})},
  {id:'styx-local-pool',kind:'styx',width:4.6,points:[[103,3.52,-180],[103,3.52,-173],[94,3.52,-173]]},
]);
// A top-view projection uses one scale for both axes.
export function atlasProjection(bounds,width,height,margin=14){
  const scale=Math.min((width-2*margin)/(bounds.maxX-bounds.minX),(height-2*margin)/(bounds.maxZ-bounds.minZ));
  const ox=(width-(bounds.maxX-bounds.minX)*scale)/2,oz=(height-(bounds.maxZ-bounds.minZ)*scale)/2;
  return {scale,x:value=>ox+(value-bounds.minX)*scale,y:value=>oz+(value-bounds.minZ)*scale};
}
export function acheronOutline(){
  const bank=side=>ACHERON_CENTRELINE.map(([x,y,z])=>[x,y,z+side*acheronHalfWidth(x)]);
  return [...bank(-1),...bank(1).reverse()];
}
export function hillOutline(h,fraction=1,segments=32){
  return Array.from({length:segments},(_,i)=>{
    const a=i/segments*Math.PI*2,r=1+.025*Math.cos(a*5);
    return [h.x+Math.cos(a)*h.rx*fraction*r,h.z+Math.sin(a)*h.rz*fraction*r];
  });
}
export function riverTravel(points){
  const distances=[0];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];distances.push(distances.at(-1)+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
  }
  return {points,distances,length:distances.at(-1)};
}
// Motion follows actual 3D arc length and downhill direction.
export function sampleRiver(travel,distance){
  const {points,distances,length}=travel;
  if(!length)return {position:[...points[0]],direction:[1,0,0],fraction:0};
  const d=((distance%length)+length)%length;
  let i=1;while(i<distances.length-1&&distances[i]<d)i++;
  const a=points[i-1],b=points[i],span=distances[i]-distances[i-1]||1,t=(d-distances[i-1])/span;
  return {position:a.map((v,j)=>v+(b[j]-v)*t),direction:b.map((v,j)=>(v-a[j])/span),fraction:d/length};
}
export function bridgePierAllowed(x,z,clearance=2){
  return ATLAS_WATER_REACHES.every(r=>nearestOnPath(x,z,r.points).distance>r.width/2+clearance);
}
// Horizontal-distance closest point, with height interpolated at that point.
export function nearestOnPath(x,z,points) {
  let closest={distance:Infinity,y:0};
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],l=dx*dx+dz*dz;
    if(!l)continue;
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/l));
    const distance=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz);
    if(distance<closest.distance)closest={distance,y:a[1]+t*(b[1]-a[1])};
  }
  return closest;
}
export function clearRelief(x,y,z,base){
  for(const route of [...WORLD_CONNECTIONS.filter(r=>!r.bridge),...RIVER_REACHES]){
    const {distance,y:level}=nearestOnPath(x,z,route.points);
    const t=Math.max(0,Math.min(1,(distance-route.width/2-1.25)/5));
    y=Math.min(y,Math.max(base,level-.08)+(y-Math.max(base,level-.08))*t);
  }
  return Math.max(base,y);
}
// Shared cross sections make an unbroken, non-gapped road or water surface.
// Subdivide linearly; no spline overshoot into the pit or neighboring stages.
export function stripSections(points,width,maxStep=3){
  const sampled=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/maxStep));
    for(let j=0;j<n;j++)sampled.push(a.map((v,k)=>v+(b[k]-v)*j/n));
  }
  sampled.push([...points.at(-1)]);
  return sampled.map((p,i)=>{
    const a=sampled[Math.max(0,i-1)],b=sampled[Math.min(sampled.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;
    const half=width/2,ox=dz/l*half,oz=-dx/l*half;
    return {center:p,left:[p[0]+ox,p[1],p[2]+oz],right:[p[0]-ox,p[1],p[2]-oz]};
  });
}
export function ringOutline(outline,reach=0,step=4){
  const cx=outline.reduce((a,p)=>a+p[0],0)/outline.length,cz=outline.reduce((a,p)=>a+p[1],0)/outline.length;
  const result=[];
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
    for(let j=0;j<n;j++){
      const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,d=Math.hypot(x-cx,z-cz)||1;
      result.push([x+(x-cx)/d*reach,z+(z-cz)/d*reach]);
    }
  }
  return result;
}
