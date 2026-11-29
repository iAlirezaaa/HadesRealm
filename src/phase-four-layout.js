// Authored geography for the atlas, not a canonical map of ancient belief.
// Existing regions keep their coordinates; new traditions occupy distinct
// outer districts instead of being stacked onto the earlier environments.
export const PHASE_FOUR_BOUNDS = Object.freeze({
  minX: -465, maxX: 380, minZ: -385, maxZ: 220, minY: -70, maxY: 112,
});

export const PHASE_FOUR_REGIONS = Object.freeze({
  'night-house': { x: 156, z: -115, y: 18, height: 66, radius: 42, span: 144, scale: 1 },
  'dream-gates': { x: 266, z: -280, y: 10, height: 36, radius: 34, span: 108, scale: 1 },
  lethe: { x: 310, z: -140, y: 4.2, height: 13, radius: 36, span: 110, scale: 1 },
  mnemosyne: { x: 188, z: -290, y: 12, height: 27, radius: 28, span: 88, scale: 1 },
  acherousia: { x: 32, z: 151, y: .6, height: 12, radius: 43, span: 128, scale: 1 },
  taenarum: { x: -312, z: 119, y: .6, height: 34, radius: 34, span: 108, scale: 1 },
  oceanus: { x: -385, z: -104, y: -1.5, height: 12, radius: 60, span: 190, scale: 1 },
  avernus: { x: -303, z: -295, y: 6, height: 35, radius: 38, span: 116, scale: 1 },
  'mourning-fields': { x: -99, z: -295, y: 10, height: 24, radius: 49, span: 140, scale: 1 },
});

export const MEMORY_ROUTE = Object.freeze([
  'night-house', 'dream-gates', 'mnemosyne', 'lethe', 'acherousia',
  'taenarum', 'oceanus', 'avernus', 'mourning-fields',
]);

// The regional basin and its surrounding country share one exact opening.
// A solid country top would sit above this shallow water in WebGL, even when
// SVG's painter ordering happened to show the water over it.
export const ACHEROUSIA_LAKE = Object.freeze({
  waterY: PHASE_FOUR_REGIONS.acherousia.y - .22,
  outline: Object.freeze(Array.from({length:40},(_,i)=>{
    const angle=i*Math.PI*2/40,radius=1+Math.sin(i*2.7+.5)*.035;
    return Object.freeze([
      PHASE_FOUR_REGIONS.acherousia.x+Math.cos(angle)*34*radius,
      PHASE_FOUR_REGIONS.acherousia.z+Math.sin(angle)*25*radius,
    ]);
  })),
});

// Coastal water hides the submerged country wall, while the exposed shore
// remains in front. These layers are shared with the regional sea renderer.
export const TAENARUM_COAST_WATERLINE = Object.freeze({
  y: PHASE_FOUR_REGIONS.taenarum.y - 1.8,
  upperOrder: -4.1, lowerOrder: -5, waterOrder: -4.5,
});

// Deep faces of the northern extension must stay behind the retained island
// sea and Oceanus. Cut at the lower sea level to preserve the exposed coast
// of both, without moving their water surfaces or changing their own layers.
export const NORTHERN_COAST_WATERLINE = Object.freeze({
  y: PHASE_FOUR_REGIONS.oceanus.y, upperOrder: -5, lowerOrder: -7.1,
});

// The northern country leaves open water south of Avernus, so the three
// Blessed Islands retain their independent shorelines and sea approaches.
// The same contours are drawn by the world and by the atlas.
export const PHASE_FOUR_LANDFORMS = Object.freeze([
  {id:'northern-country',top:3.4,bottom:-94,outline:[[-351,-350],[-188,-371],[145,-365],[333,-356],[354,-239],[350,-106],[289,-91],[239,-88],[224,-151],[160,-184],[75,-196],[-19,-194],[-101,-200],[-164,-208],[-182,-247],[-328,-247]],waterline:NORTHERN_COAST_WATERLINE},
  {id:'southern-lake-country',top:.6,bottom:-30,outline:[[-52,107],[-25,106],[15,101],[67,106],[91,137],[83,183],[37,207],[-10,190],[-52,144]],holes:[ACHEROUSIA_LAKE.outline]},
  {id:'taenarum-coastal-approach',top:.6,bottom:-30,outline:[[-313,121],[-281,112],[-244,118],[-228,134],[-247,150],[-284,155],[-313,147]],waterline:TAENARUM_COAST_WATERLINE},
]);

export const PHASE_FOUR_APPROACHES = Object.freeze([
  {id:'night-approach',width:6,points:[[206,3.47,-60],[219,8,-87],[205,14,-90],[156,18.15,-86]]},
  {id:'memory-approach',width:5,points:[[160,3.47,-190],[160,3.47,-217],[188,12.15,-263]]},
  {id:'dream-approach',width:5,points:[[160,3.47,-217],[225,5,-239],[243,10.15,-258]]},
  {id:'lethe-approach',width:5,points:[[225,5,-239],[294,3.47,-207],[314,4.35,-169]]},
  {id:'acherousia-approach',width:5,points:[[-43,.7,131],[-14,.7,137],[15,.75,130],[32,.75,118]]},
  {id:'mourning-approach',width:5,points:[[-105,3.47,-191],[-130,3.47,-230],[-92,6,-247],[-63,10.15,-265]]},
  {id:'avernus-approach',width:5,points:[[-130,3.47,-230],[-182,3.47,-255],[-229,3.47,-258],[-280,6.45,-267]]},
  {id:'taenarum-coast-road',width:5,points:[[-232,.7,127],[-265,.7,141],[-307,.78,143]]},
  {id:'oceanus-shore-bridge',width:5,bridge:true,points:[[-219,3.55,-93],[-250,3.55,-91],[-290,3.55,-91],[-326,2.65,-91]]},
]);
