// The complete remaining-location programme. Distances, architecture and
// routes are authored atlas geography, not a single ancient underworld map.
// Earlier camera anchors and the 1–9 keyboard shortcuts remain untouched.
export const PHASE_FIVE_BOUNDS = Object.freeze({
  minX: -525, maxX: 535, minZ: -505, maxZ: 365, minY: -70, maxY: 112,
});

export const PHASE_FIVE_REGIONS = Object.freeze({
  'hades-treasury': { x: 12, z: -433, y: 12, height: 42, radius: 38, span: 122, scale: 1 },
  'palace-halls': { x: 8, z: -225, y: 25, height: 50, radius: 33, span: 108, scale: 1 },
  'charon-dock': { x: 125, z: 108, y: .6, height: 16, radius: 30, span: 100, scale: 1 },
  'orpheus-ascent': { x: -136, z: 236, y: 8, height: 32, radius: 35, span: 114, scale: 1 },
  'forgetfulness-seats': { x: -70, z: -220, y: 8, height: 24, radius: 27, span: 94, scale: 1 },
  'danaid-court': { x: 410, z: -184, y: 6, height: 28, radius: 30, span: 102, scale: 1 },
  'tityos-rock': { x: 432, z: -293, y: 8, height: 26, radius: 37, span: 120, scale: 1 },
  'tiresias-precinct': { x: -435, z: -235, y: 3.4, height: 19, radius: 30, span: 100, scale: 1 },
  'erinyes-sanctuary': { x: 320, z: -417, y: 10, height: 41, radius: 36, span: 118, scale: 1 },
  'ascalaphus-orchard': { x: -271, z: 4, y: 3.4, height: 24, radius: 25, span: 86, scale: 1 },
  'menoetes-pasture': { x: -176, z: -410, y: 7, height: 23, radius: 42, span: 138, scale: 1 },
  'horn-ivory-gates': { x: 184, z: -431, y: 11, height: 39, radius: 33, span: 110, scale: 1 },
  'warriors-meadow': { x: -325, z: -430, y: 9, height: 29, radius: 40, span: 132, scale: 1 },
  'psyche-descent': { x: -322, z: 265, y: 5, height: 33, radius: 35, span: 114, scale: 1 },
  waystation: { x: 248, z: 252, y: 2.5, height: 25, radius: 34, span: 110, scale: 1 },
});

export const REMAINING_ROUTE = Object.freeze([
  'charon-dock', 'waystation', 'psyche-descent', 'orpheus-ascent',
  'ascalaphus-orchard', 'tiresias-precinct', 'warriors-meadow',
  'menoetes-pasture', 'forgetfulness-seats', 'palace-halls',
  'hades-treasury', 'horn-ivory-gates', 'erinyes-sanctuary',
  'tityos-rock', 'danaid-court',
]);

export const PHASE_FIVE_PLACES = Object.freeze([
  ['hades-treasury','خزانه و معادن هادس','Treasury and Mines','forge','palace'],
  ['palace-halls','تالارهای داخلی کاخ','The Palace Halls','citadel','palace'],
  ['charon-dock','بندرگاه خارون','Charon’s Harbour','boat','acheron'],
  ['orpheus-ascent','گذرگاه بازگشت اورفئوس','Orpheus’s Ascent','theatre','threshold'],
  ['forgetfulness-seats','صندلی‌های فراموشی','The Seats of Forgetfulness','citadel','palace'],
  ['danaid-court','محوطهٔ دانائیدها','The Danaids’ Court','boat','punishments'],
  ['tityos-rock','صخرهٔ تیتوئوس','The Rock of Tityos','abyss','punishments'],
  ['tiresias-precinct','جایگاه پیشگویی تیرسیاس','Tiresias’s Precinct','soul','oceanus'],
  ['erinyes-sanctuary','جایگاه ارینی‌ها','The Erinyes’ Sanctuary','scales','judgement'],
  ['ascalaphus-orchard','محوطهٔ آسکالافوس','Ascalaphus’s Orchard','garden','persephone-garden'],
  ['menoetes-pasture','چراگاه منویتس','Menoetes’s Pasture','flower','asphodel'],
  ['horn-ivory-gates','دروازه‌های شاخ و عاج','The Gates of Horn and Ivory','gates','dream-gates'],
  ['warriors-meadow','چمنزار جنگجویان','The Warriors’ Meadow','elysium','avernus'],
  ['psyche-descent','مسیر امانت پسوخه','Psyche’s Descent','gates','taenarum'],
  ['waystation','ایستگاه بین‌راهی','The Waystation','citadel','threshold'],
].map(([id,fa,en,icon,parent])=>Object.freeze({id,title:{fa,en},icon,parent,phase:5,status:'ready',local:true})));
