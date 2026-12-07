import { PHASE_FIVE_PLACES } from './phase-five-layout.js';

export const WORLD_PLACES = [
  {id:'threshold', title:{fa:'آستانهٔ جهان زیرین',en:'The Threshold'}, icon:'gates', phase:1, status:'ready'},
  {id:'acheron', title:{fa:'کرانهٔ آکرون',en:'Acheron Crossing'}, icon:'boat', phase:1, status:'ready'},
  {id:'cerberus-gate', title:{fa:'دروازهٔ سربروس',en:'Cerberus Gate'}, icon:'hound', phase:1, status:'ready'},
  {id:'judgement', title:{fa:'دادگاه و دوراهی',en:'The Judgement Meadow'}, icon:'scales', phase:1, status:'ready'},
  {id:'asphodel', title:{fa:'دشت آسفودل',en:'Asphodel Meadows'}, icon:'flower', phase:2, status:'ready'},
  {id:'palace', title:{fa:'کاخ هادس و پرسفونه',en:'House of Hades & Persephone'}, icon:'citadel', phase:2, status:'ready'},
  {id:'tartarus', title:{fa:'ژرفای تارتاروس',en:'Tartarus'}, icon:'abyss', phase:3, status:'ready'},
  {id:'elysium', title:{fa:'الیزیوم',en:'Elysium'}, icon:'elysium', phase:3, status:'ready'},
  {id:'night-house', title:{fa:'آستانهٔ شب',en:'The House of Night'}, icon:'moon', phase:4, status:'ready'},
  // New local cameras follow the original nine so the 1–9 shortcuts stay stable.
  // Parent is a navigation grouping, not an ancient containment claim.
  {id:'persephone-garden', title:{fa:'بیشهٔ پرسفونه',en:'Persephone’s Grove'}, icon:'garden', phase:2, status:'ready', local:true, parent:'palace'},
  {id:'styx', title:{fa:'استیکس و جایگاه سوگند',en:'Styx and the Oath Sanctuary'}, icon:'boat', phase:2, status:'ready', local:true, parent:'palace'},
  {id:'cocytus', title:{fa:'رود کوکیتوس',en:'Cocytus'}, icon:'boat', phase:2, status:'ready', local:true, parent:'asphodel'},
  {id:'unburied-shore', title:{fa:'کرانهٔ ناآرامان',en:'Shore of the Unburied'}, icon:'soul', phase:2, status:'ready', local:true, parent:'acheron'},
  {id:'titan-prison', title:{fa:'زندان تیتان‌ها',en:'Prison of the Titans'}, icon:'gates', phase:3, status:'ready', local:true, parent:'tartarus'},
  {id:'phlegethon', title:{fa:'رود فلگتون',en:'Phlegethon'}, icon:'forge', phase:3, status:'ready', local:true, parent:'tartarus'},
  {id:'punishments', title:{fa:'گذرگاه کیفرهای اسطوره‌ای',en:'The Punishment Promenade'}, icon:'theatre', phase:3, status:'ready', local:true, parent:'tartarus'},
  {id:'sisyphus-slope', title:{fa:'شیب سیزیف',en:'The Slope of Sisyphus'}, icon:'abyss', phase:3, status:'ready', local:true, parent:'punishments'},
  {id:'tantalus-pool', title:{fa:'برکهٔ تانتالوس',en:'The Pool of Tantalus'}, icon:'garden', phase:3, status:'ready', local:true, parent:'punishments'},
  {id:'isles-blessed', title:{fa:'جزایر خجستگان',en:'Isles of the Blessed'}, icon:'elysium', phase:3, status:'ready', local:false, parent:'elysium'},
  {id:'dream-gates',title:{fa:'دروازه‌های خورشید و رؤیا',en:'Sun Gates and Dreams'},icon:'gates',phase:4,status:'ready'},
  {id:'mnemosyne',title:{fa:'چشمهٔ یاد',en:'The Water of Memory'},icon:'garden',phase:4,status:'ready'},
  {id:'lethe',title:{fa:'دشت لته و رود آمِلِس',en:'Lethe and Ameles'},icon:'boat',phase:4,status:'ready'},
  {id:'acherousia',title:{fa:'دریاچهٔ آکروسیا',en:'The Acherusian Lake'},icon:'boat',phase:4,status:'ready'},
  {id:'taenarum',title:{fa:'غار تاینارون',en:'The Cave at Taenarum'},icon:'gates',phase:4,status:'ready'},
  {id:'oceanus',title:{fa:'مرز اوکئانوس',en:'The Oceanus Boundary'},icon:'boat',phase:4,status:'ready'},
  {id:'avernus',title:{fa:'آوِرنوس',en:'Avernus'},icon:'gates',phase:4,status:'ready'},
  {id:'mourning-fields',title:{fa:'دشت‌های سوگ',en:'The Mourning Fields'},icon:'garden',phase:4,status:'ready'},
  ...PHASE_FIVE_PLACES,
];
export const FIRST_JOURNEY = ['threshold','acheron','cerberus-gate','judgement'];
export const PHASES = [
  {id:1,title:{fa:'آستانه‌ها و انتخاب مسیر',en:'Thresholds & choices'},status:'ready',descriptionFa:'ورودی صخره‌ای، آکرون و خارون، دروازهٔ سربروس و دادگاه سه داور با محیط تفصیلی سه‌بعدی و حرکت‌های محیطی. سفر نخست از این چهار ایستگاه می‌گذرد.'},
  {id:2,title:{fa:'سرزمین سایه‌ها و خانهٔ فرمانروایان',en:'The shades & the royal house'},status:'ready',descriptionFa:'دشت آسفودل و هرمسِ راهبر، بیشهٔ مستقلِ سپیدار و بیدِ پرسفونه، سرچشمهٔ استیکس با ایریس، درهٔ کوکیتوس و کرانهٔ ناآرامان در کنار بارگاه تفصیلی آماده‌اند. پنج محیط تازه، پانزده نمای محلی، حرکتِ ساکنان و آب و مسیرِ اختیاریِ فصل دوم دارند؛ پژوهش و مقصدهای سایت از ابتدا در دسترس‌اند.'},
  {id:3,title:{fa:'ژرفا و سرزمین نیک‌بختان',en:'The depths & the blessed'},status:'ready',descriptionFa:'هشت محیطِ ژرفای تارتاروس، زندان تیتان‌ها و صد‌دستان، فلگتون، گذرگاه کیفرها، شیب سیزیف، برکهٔ تانتالوس، الیزیوم و جزایر خجستگان با دوربین مستقل و بیست‌وچهار نمای ناحیه‌ای آماده‌اند. زندان کیهانی از کیفرهای انسانی جداست؛ روایت‌های هومر، هزیود، افلاطون و نویسندگان رومی در منابع تفکیک می‌شوند. این فصل اختیاری است و مقصدها به پیشروی در آن وابسته نیستند.'},
  {id:4,title:{fa:'حافظه، رؤیا و روایت‌های دیگر',en:'Memory, dreams & other traditions'},status:'ready',descriptionFa:'نه محیطِ خانهٔ شب، دروازه‌های خورشید و رؤیا، چشمهٔ یاد، لته و آمِلِس، آکروسیا، تاینارون، اوکئانوس، آوِرنوس و دشت‌های سوگ با بیست‌وهفت نمای ناحیه‌ای آماده‌اند. سرزمین در شمال، شرق و جنوب گسترش یافته و مقیاس انسانیِ محیط‌های پیشین حفظ شده است. سنت‌های هومری، هزیودی، افلاطونی، لوح‌های زرین و روایت رومی با برچسب و منابعِ جدا خوانده می‌شوند. مسیرِ اختیاریِ فصل، جای مکان و نمای آخر را مستقل از فصل‌های دیگر نگه می‌دارد.'},
  {id:5,title:{fa:'سرزمین‌های گمشده و راه‌های بازگشت',en:'Lost places & paths of return'},status:'ready',descriptionFa:'تمام پانزده محیطِ برنامهٔ گسترش، از خزانه و تالارهای کاخ تا بندر مستقل خارون، صندلی‌های فراموشی، دانائیدها، تیتوئوس، تیرسیاس، ارینی‌ها، چراگاه، باغ آسکالافوس و راه‌های اورفئوس و پسوخه ساخته شده‌اند. دروازه‌های شاخ و عاج از دروازه‌های خورشید جدا هستند و چمنزار جنگجویان روایت رومی خود را دارد. چهل‌وپنج نمای تازه، راه‌های متصل و فصل پانزده‌ایستگاهی اختیاری در نقشه در دسترس‌اند.'},
];
// Camera proxies are project navigation aids, not ancient adjacency or containment claims.
export const REGION_GROUPS = {};
export const REGION_PHASES = {
  threshold:1, acheron:1, 'cerberus-gate':1, judgement:1,
  asphodel:2, palace:2, 'persephone-garden':2, styx:2, cocytus:2, 'unburied-shore':2,
  tartarus:3, 'titan-prison':3, punishments:3, 'sisyphus-slope':3, 'tantalus-pool':3, phlegethon:3, elysium:3, 'isles-blessed':3,
  'night-house':4, 'dream-gates':4, lethe:4, mnemosyne:4, acherousia:4, taenarum:4, oceanus:4, avernus:4, 'mourning-fields':4,
  ...Object.fromEntries(PHASE_FIVE_PLACES.map(place=>[place.id,5])),
};
export function mapPlaceForRegion(id) {
  return WORLD_PLACES.find(place=>place.id===id) || WORLD_PLACES.find(place=>place.id===REGION_GROUPS[id]) || null;
}
export function regionPhase(id) { return REGION_PHASES[id] || null; }
export function isDetailedRegion(id) { return WORLD_PLACES.some(place=>place.id===id && place.status==='ready'); }
