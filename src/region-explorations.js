import { PHASE_THREE_EXPLORATIONS, DEPTHS_ROUTE } from './phase-three-explorations.js';
import { PHASE_FOUR_EXPLORATIONS, MEMORY_ROUTE } from './phase-four-explorations.js';
import { ROYAL_EXPANSION_EXPLORATIONS } from './royal-expansion-explorations.js';
import { STORY_EXPANSION_EXPLORATIONS } from './story-expansion-explorations.js';
import { REMAINING_ROUTE } from './phase-five-layout.js';
export { DEPTHS_ROUTE, MEMORY_ROUTE, REMAINING_ROUTE };
// Authored camera compositions and a suggested route through phase two.
// Their order and coordinates are design decisions, not ancient geography.
export const SHADES_ROUTE = Object.freeze(['asphodel','persephone-garden','cocytus','styx','unburied-shore','palace']);

export const SHADES_EXPLORATIONS = {
  asphodel: {
    icon:'flower', sourceIds:['geo-odyssey24','geo-odyssey11','met-charon'], characterIds:['hermes','shades'],
    views:[
      {id:'expanse',title:{fa:'پهنهٔ سایه‌ها',en:'The gathering of shades'},caption:{fa:'آسفودل در اودیسه جای حضور روان‌هاست؛ گل‌های کم‌رنگ و فاصله‌های میان جمعیت، تعبیر این جهان از آن پهنه‌اند.',en:'The Odyssey places shades in Asphodel. Pale flowers and spaces between the gatherings shape this interpretation of the meadow.'},camera:{target:[-100,7,-48],position:[-55,39,14]},bounds:[[-143,3.4,-77],[-64,14,-18]]},
      {id:'hermes',title:{fa:'هرمس، راهنمای روان‌ها',en:'Hermes, guide of shades'},caption:{fa:'در آغاز اودیسهٔ ۲۴، هرمس با عصای زرین روان‌ها را راهنمایی می‌کند. حرکت دست و مسیرِ پیشِ رو، این نقش را در صحنه نشان می‌دهند.',en:'At the opening of Odyssey 24, Hermes leads the shades with a golden wand. His gesture and the path ahead make that role visible.'},camera:{target:[-78,5.8,-47],position:[-66,13,-31]},bounds:[[-80,3.4,-51],[-74,8,-45]]},
      {id:'west-path',title:{fa:'راهِ میان گل‌ها',en:'A way through the meadow'},caption:{fa:'از فضای بازِ دشت به سایهٔ درختان برو. این راهِ قابل دنبال‌کردن، اتصالِ طراحی‌شدهٔ دو محیط در اطلس است.',en:'Follow the open meadow toward the shelter of trees. This walk connects two environments in the atlas’s designed geography.'},camera:{target:[-147,5,-29],position:[-122,22,4]},bounds:[[-167,3.4,-43],[-131,12,-17]]},
    ],
  },
  'persephone-garden': {
    icon:'garden', sourceIds:['geo-odyssey10','geo-hymn-demeter'], characterIds:['persephone','odysseus'],
    views:[
      {id:'opening',title:{fa:'در سایهٔ سپیدارها',en:'Beneath the poplars'},caption:{fa:'کرکه در اودیسه، بیشهٔ پرسفونه را با سپیدار و بید کنار مرز آب نشان می‌دهد. تنه‌های بلند و راهِ باز، ساختار این بیشه‌اند.',en:'Circe’s directions describe Persephone’s grove with poplars and willows beside the water. Tall trunks frame an open passage here.'},camera:{target:[-199,13,-11],position:[-157,34,39]},bounds:[[-216,3.4,-29],[-181,38,10]]},
      {id:'willow-shore',title:{fa:'بید و آبِ آرام',en:'Willows at the water'},caption:{fa:'شاخه‌های آویخته و حرکت آرامِ آب، ریتم کرانه را می‌سازند. این بیشهٔ هومری از صحنهٔ انارِ پرسفونه کنار بارگاه جداست.',en:'Hanging branches and slow water give this shore its rhythm. The Homeric grove is distinct from Persephone’s pomegranate scene near the palace.'},camera:{target:[-219,7,6],position:[-203,13,31]},bounds:[[-227,3.4,-8],[-211,20,17]]},
      {id:'poplar-aisle',title:{fa:'گذرگاهِ تنه‌های بلند',en:'The tall-tree passage'},caption:{fa:'فاصلهٔ درخت‌ها راه را خوانا نگه می‌دارد؛ قدِ روان‌ها مقیاسی برای بلندیِ بیشه است. چیدمان و اندازه‌ها تصمیم هنری پروژه‌اند.',en:'Openings between the trunks keep the route legible; human-sized shades reveal the grove’s height. The layout and dimensions are artistic choices.'},camera:{target:[-201,18,-26],position:[-199,20,12]},bounds:[[-213,3.4,-38],[-186,38,-8]]},
    ],
  },
  styx: {
    icon:'boat', sourceIds:['geo-theogony','geo-odyssey10'], characterIds:['styx','iris'],
    views:[
      {id:'overview',title:{fa:'آبِ سوگندِ خدایان',en:'The water of divine oaths'},caption:{fa:'هزیود اقامتگاه سنگیِ استیکس، ستون‌های نقره‌ای و آبی را وصف می‌کند که از بلندی فرو می‌ریزد. این سرچشمه از گذرگاه آکرون جداست.',en:'Hesiod describes Styx’s rocky dwelling, silver columns and water falling from a height. This source is distinct from the Acheron crossing.'},camera:{target:[103,23,-178],position:[83,48,-116]},bounds:[[82,3.4,-191],[124,56,-158]]},
      {id:'oath',title:{fa:'ایریس و جامِ زرین',en:'Iris and the golden jug'},caption:{fa:'در تئوگونی، ایریس آبِ دوردستِ استیکس را در ظرفی زرین برای سوگند خدایان می‌آورد. کنشِ برداشتن آب، مرکز این نماست.',en:'In the Theogony, Iris brings the distant water of Styx in a golden vessel for the gods’ oath. Gathering that water is the focus of this view.'},camera:{target:[107.5,6,-162.5],position:[91,13,-139]},bounds:[[103,3.4,-166],[111,9,-159]]},
      {id:'source',title:{fa:'پایِ صخرهٔ سرچشمه',en:'Below the source cliff'},caption:{fa:'رگه‌های آب از سنگ به حوضچه می‌رسند. معماریِ پیرامون و نسبتِ این جایگاه با کاخ، ترکیبِ امروزیِ اطلس است.',en:'Thin streams descend from rock into the basin. The surrounding precinct and its position relative to the palace belong to this modern atlas.'},camera:{target:[103,27,-182],position:[79,38,-135]},bounds:[[87,3.4,-190],[119,56,-174]]},
    ],
  },
  cocytus: {
    icon:'boat', sourceIds:['geo-odyssey10','geo-phaedo'], characterIds:['shades'],
    views:[
      {id:'overview',title:{fa:'درهٔ کوکیتوس',en:'The Cocytus ravine'},caption:{fa:'آب باریک میان دیواره‌های نزدیک پیش می‌رود. فضای سوگ و مکثِ سایه‌ها، تعبیر محیطی این پروژه از کوکیتوس است.',en:'Narrow water passes between close banks. The stillness of the shades and the mournful setting are this project’s environmental interpretation.'},camera:{target:[-214,9,-66],position:[-204,38,-30]},bounds:[[-229,3.4,-86],[-198,30,-44]]},
      {id:'channel',title:{fa:'کنار خطِ آب',en:'Beside the waterline'},caption:{fa:'در اودیسهٔ ۱۰، کوکیتوس شاخه‌ای از آبِ استیکس است. حرکت پیوستهٔ آب و مکثِ پیکره‌ها دو ریتم متفاوت در این نما دارند.',en:'Odyssey 10 calls Cocytus a branch of Styx. The continuous water and the resting figures have different rhythms in this composition.'},camera:{target:[-214,4.6,-65],position:[-214,10,-38]},bounds:[[-221,3.4,-79],[-204,15,-48]]},
      {id:'echoes',title:{fa:'آبراه و روایت‌های متفاوت',en:'One name, different accounts'},caption:{fa:'فایدون مسیر دیگری برای این آب‌ها شرح می‌دهد. منابعِ هر دو روایت در پروندهٔ مکان آمده‌اند؛ اتصال‌های این مدل، نقشه‌ای ترکیبی‌اند.',en:'The Phaedo describes another course for these waters. Both accounts are linked in the place’s record; the model uses a composed geography.'},camera:{target:[-208.6,5.2,-65],position:[-212,9,-48]},bounds:[[-211,3.4,-72],[-205,9,-59]]},
    ],
  },
  'unburied-shore': {
    icon:'soul', sourceIds:['geo-iliad23','homer-od11','geo-aeneid-burial'], characterIds:['elpenor','shades'],
    views:[
      {id:'overview',title:{fa:'کرانهٔ ناآرامان',en:'The waiting shore'},caption:{fa:'روان‌ها نزدیکِ آب می‌مانند. ایلیاد از درخواستِ خاک‌سپاریِ پاتروکلوس می‌گوید؛ این کرانه، برداشتِ مکانیِ پروژه از آن مضمون است.',en:'Shades remain near the water. The Iliad tells of Patroclus asking for burial; this shore gives that theme a place in the designed world.'},camera:{target:[-204,3.2,113],position:[-166,27,157]},bounds:[[-223,.6,96],[-190,14,137]]},
      {id:'memorial',title:{fa:'الپنُور و یادمانِ پارو',en:'Elpenor and the oar memorial'},caption:{fa:'الپنُور یادمان و پارویش را در ساحلِ جزیرهٔ کرکه می‌خواهد. حضورِ این یادمان در جهان زیرین، اشارهٔ رواییِ پروژه به درخواست اوست.',en:'Elpenor requests a mound and his oar on Circe’s island. Showing that memorial in the underworld is this project’s narrative interpretation.'},camera:{target:[-211.5,3.1,112.6],position:[-193,11.5,137]},bounds:[[-217,.6,105],[-205,8.5,118]]},
      {id:'waiting',title:{fa:'انتظار و یادآوری',en:'Waiting and remembrance'},caption:{fa:'فاصله و حرکتِ آرامِ پیکره‌ها، انتظار را نشان می‌دهند. انتظار صدساله در انه‌اید، روایت رومی است و قانون همگانیِ این جهان معرفی نمی‌شود.',en:'Distance and quiet movement express waiting. The hundred-year wait in the Aeneid belongs to the Roman account, rather than a universal rule.'},camera:{target:[-208.5,2.2,126],position:[-188,10,145]},bounds:[[-217,.6,120],[-199,6.5,134]]},
    ],
  },
};

export const REGION_EXPLORATIONS = {...SHADES_EXPLORATIONS,...PHASE_THREE_EXPLORATIONS,...PHASE_FOUR_EXPLORATIONS,...ROYAL_EXPANSION_EXPLORATIONS,...STORY_EXPANSION_EXPLORATIONS};
export const EXPLORATION_CHAPTERS = Object.freeze({
  shades:{id:'shades',title:{fa:'فصل سایه‌ها',en:'THE SHADES'},icon:'soul',route:SHADES_ROUTE},
  depths:{id:'depths',title:{fa:'ژرفا و نیک‌بختی',en:'DEPTHS & THE BLESSED'},icon:'abyss',route:DEPTHS_ROUTE},
  memory:{id:'memory',title:{fa:'حافظه، رؤیا و مرزها',en:'MEMORY, DREAMS & BOUNDARIES'},icon:'moon',route:MEMORY_ROUTE},
  remaining:{id:'remaining',title:{fa:'سرزمین‌ها و راه‌های بازگشت',en:'PLACES & PATHS OF RETURN'},icon:'compass',route:REMAINING_ROUTE},
});
export function regionChapter(id) { return EXPLORATION_CHAPTERS[regionExploration(id)?.chapter] || EXPLORATION_CHAPTERS.shades; }
export function nextRegionPlace(id) { const route=Object.values(EXPLORATION_CHAPTERS).find(chapter=>chapter.route.includes(id))?.route;const index=route?.indexOf(id)??-1;return index<0?null:route[index+1]||null; }
export function regionExploration(id) { return Object.hasOwn(REGION_EXPLORATIONS,id) ? REGION_EXPLORATIONS[id] : null; }
export function regionView(id,index=0) { return Number.isInteger(index) ? regionExploration(id)?.views[index] || null : null; }
export function nextShadePlace(id) { const index=SHADES_ROUTE.indexOf(id); return index<0?null:SHADES_ROUTE[index+1] || null; }
