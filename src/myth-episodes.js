// The stage positions and camera framing are contemporary spatial design.
// Source IDs resolve against mythology/knowledge.json; none claims a canonical
// ancient map or a literal reconstruction of the sovereigns' palace.
import { HERO_MYTH_LAYOUTS, HERO_MYTH_EPISODES } from './hero-myth-episodes.js';
import { COSMIC_MYTH_LAYOUTS, COSMIC_MYTH_EPISODES } from './cosmic-myth-episodes.js';
import { mythNarrative } from './myth-narrative.js';
const words = (fa, en) => ({ fa, en });
const frozen = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(frozen); Object.freeze(value);
  }
  return value;
};

export const MYTH_LAYOUTS = frozen({
  plouton: { position:[20,28,-130], footprint:[26,18] },
  persephone: { position:[88,3.6,-113], footprint:[28,24] },
  orpheus: { position:[-130,3.6,-78], footprint:[34,16], platform:[33,13] },
  sisyphus: { position:[101,3.6,-53], footprint:[22,20] },
  tantalus: { position:[155,3.6,-52], footprint:[22,20] },
  ixion: { position:[196,3.6,-24], footprint:[18,18] },
  ...HERO_MYTH_LAYOUTS,
  ...COSMIC_MYTH_LAYOUTS,
});

const shot = (id, faTitle, enTitle, fa, en, origin, target, position) => ({
  id, title:words(faTitle,enTitle), text:words(fa,en),
  camera:{
    target:target.map((value,index)=>value+origin[index]),
    position:position.map((value,index)=>value+origin[index]),
  },
});
const P = MYTH_LAYOUTS.plouton.position, K = MYTH_LAYOUTS.persephone.position;
const O = MYTH_LAYOUTS.orpheus.position, S = MYTH_LAYOUTS.sisyphus.position;
const T = MYTH_LAYOUTS.tantalus.position, I = MYTH_LAYOUTS.ixion.position;

export const MYTH_EPISODES = frozen([
  {
    id:'plouton', title:words('بارگاهِ ثروتِ پنهان','The court of hidden wealth'),
    subtitle:words('هادس و پرسفونه؛ فرمانروایی در ژرفای زمین','Hades and Persephone, sovereigns beneath the earth'),
    regionId:'palace', characterIds:['hades','persephone'],
    sourceIds:['plato-cratylus','getty-pluto','getty-underworld-krater'],
    tradition:words('متن فلسفی یونانی و شواهد تصویری باستانی','Greek philosophical text and ancient visual evidence'),
    interpretation:words('دو تخت، شاخِ فراوانی و خوشه‌ها از شواهد باستانی الهام گرفته‌اند؛ ابعاد بارگاه، رگه‌های زر و حرکت پیکره‌ها طراحی این پروژه‌اند. پلوتون، عنوان هادس، با پلوتوسِ خدای ثروت یکی گرفته نمی‌شود.','The paired thrones, cornucopia and grain draw on ancient evidence. The court’s dimensions, gold seams and gestures are this project’s design. Plouton, Hades’s title, is distinguished from Ploutos.'),
    shots:[
      shot('sovereigns','دو فرمانروا','Two sovereigns','در مرکز بارگاه، هادس و پرسفونه در دو جایگاه هم‌وزن نشسته‌اند. نقاشی‌های جهان زیرین در سفال‌های جنوب ایتالیا نیز این زوج را در کاخ نشان می‌دهند.','Hades and Persephone occupy equal seats at the court’s center. South Italian underworld vase paintings also show the pair within a palace.',P,[0,5,0],[19,15,32]),
      shot('cornucopia','شاخِ فراوانی','The horn of plenty','شاخِ فراوانی کنار هادس، ثروتِ برآمده از زمین را به یاد می‌آورد: خوراک، باروری و فراوانی. در کراتیلوس، نام پلوتون با ثروتی که از زیر زمین می‌آید پیوند داده می‌شود.','The cornucopia beside Hades recalls the earth’s bounty: nourishment, fertility and abundance. In the Cratylus, the name Plouton is connected with wealth coming from beneath the earth.',P,[-6,5,2],[-18,10,19]),
      shot('queen','ملکهٔ جهان زیرین','Queen of the underworld','پرسفونه جایگاه فرمانرواییِ مستقل دارد. خوشه و انار، پیوند میان جهان زیرین، رویش و بازگشت را در این صحنه بیان می‌کنند.','Persephone has her own sovereign seat. Grain and pomegranate connect the underworld, growth and return in this staged scene.',P,[6,5,1],[20,10,18]),
    ],
  },
  {
    id:'persephone', title:words('انار و بازگشت','The pomegranate and the return'),
    subtitle:words('پرسفونه؛ میان دو جهان','Persephone, between two worlds'),
    regionId:'palace', storyId:'persephone-return', characterIds:['persephone','demeter','hermes'],
    sourceIds:['hymn-demeter','met-persephone','ovid-met5'],
    tradition:words('سرود هومری به دمتر؛ با ثبت تفاوت نسخهٔ رومی','Homeric Hymn to Demeter, with the Roman variant distinguished'),
    interpretation:words('باغ انار و تغییر هم‌زمان شاخه‌ها، صحنه‌پردازی معاصر برای روایتِ بازگشت است؛ سرود دمتر نقشهٔ یک باغ ثابت کنار کاخ نمی‌دهد. نسبت یک‌سوم سال در سرود با تقسیمِ نیم‌سال در اووید فرق دارد.','The pomegranate garden and changing branches are contemporary staging. The hymn does not provide a fixed garden plan beside the palace. Its one-third-year division differs from Ovid’s half-year account.'),
    shots:[
      shot('seed','دانه‌ای که می‌ماند','A seed that binds','در سرود دمتر، خوردن دانهٔ انار به بازگشتِ کامل پرسفونه به جهان بالا پایان می‌دهد. این میوه در مرکز صحنه، نشانهٔ پیوند او با جهان زیرین است.','In the Homeric Hymn to Demeter, the pomegranate prevents Persephone’s complete return above. The fruit at the center marks her bond with the underworld.',K,[0,3,0],[12,14,19]),
      shot('withering','زمینِ بی‌رویش','The barren earth','دمتر از رویاندن زمین خودداری می‌کند. شاخه‌های خالی و خوشه‌های فروافتاده، این وقفه در باروری را به زبانِ محیط ترجمه می‌کنند.','Demeter withholds the earth’s growth. Bare branches and lowered grain translate that interruption of fertility into the environment.',K,[-5,4,-3],[-10,14,22]),
      shot('return','راهِ بازگشت','The path of return','بازگشت پرسفونه، رویش را دوباره ممکن می‌کند. چرخهٔ برگ‌ها و حرکت به سوی گذرگاه، تعبیر بصری این رفت‌وبرگشت است.','Persephone’s return makes growth possible again. The leaf cycle and movement toward the passage give visual form to that return.',K,[4,4,-4],[12,12,10]),
    ],
  },
  {
    id:'orpheus', title:words('نگاهِ آخرِ اورفئوس','Orpheus’s last glance'),
    subtitle:words('موسیقی، راهِ خروج و فاصله‌ای که از دست می‌رود','Music, the outward path and a distance lost'),
    regionId:'asphodel', storyId:'orpheus-eurydice', characterIds:['orpheus','eurydice'],
    sourceIds:['apollodorus-1','geo-ovid10','getty-underworld-krater'],
    tradition:words('روایت یونانیِ کتابخانه؛ تصویرپردازی و بازخوانی رومی','Greek mythographic account, ancient imagery and Roman reception'),
    interpretation:words('رواق و مسیر کنار آسفودل، مکان‌یابیِ نمایشیِ پروژه‌اند. محوشدن اورودیکه و تکرار حلقهٔ حرکت، لحظهٔ از‌دست‌رفتن را نشان می‌دهد؛ فرمان یا مأموریت تازه‌ای به روایت افزوده نمی‌شود.','The colonnade and path by Asphodel are project staging. Eurydice’s fading and the repeating movement express the loss without adding a new command or quest to the account.'),
    shots:[
      shot('lyre','موسیقی در قلمروِ سکوت','Music in the silent realm','اورفئوس برای بازگرداندن اورودیکه به جهان مردگان می‌آید. سازِ او در نقش‌های باستانی نیز نشانهٔ حضور این شاعر و نوازنده است.','Orpheus enters the realm of the dead to recover Eurydice. His instrument also identifies the poet and musician in ancient images.',O,[-7,2,0],[-19,8,15]),
      shot('path','دو پیکره در یک راه','Two figures on one path','اجازهٔ بازگشت با شرطی همراه است: اورفئوس نباید پیش از رسیدن به جهان بالا پشت سرش را نگاه کند. فاصلهٔ میان دو پیکره، این انتظار را در صحنه نگه می‌دارد.','Permission to return carries a condition: Orpheus must not look behind before reaching the world above. The distance between the figures holds that suspense in the scene.',O,[0,2,0],[13,14,27]),
      shot('glance','نگاهی پیش از رسیدن','A glance before arrival','اورفئوس برمی‌گردد؛ اورودیکه از دست می‌رود. حرکت دوباره از آغاز می‌شود تا این لحظه به‌صورت یک روایتِ محیطی قابل تماشا بماند.','Orpheus turns; Eurydice is lost. The movement begins again so the moment remains visible as an environmental story.',O,[5,2,0],[18,6,11]),
    ],
  },
  {
    id:'sisyphus', title:words('سنگِ سیزیف','The stone of Sisyphus'),
    subtitle:words('صعود، لغزش و آغاز دوباره','Ascent, reversal and another beginning'),
    regionId:'sisyphus-slope', characterIds:['sisyphus'], sourceIds:['homer-od11'],
    tradition:words('اودیسهٔ هومر، ۱۱.۵۹۳–۶۰۰','Homer, Odyssey 11.593–600'),
    interpretation:words('شیب و حرکت سنگ از تصویر هومر الهام گرفته‌اند. قرارگیری این صحنه در کنار تارتاروس انتخابِ نقشهٔ پروژه است؛ هومر این بند را نقشهٔ تارتاروس معرفی نمی‌کند و در آن علتِ کیفر را شرح نمی‌دهد.','The slope and rolling stone draw on Homer’s image. Their placement beside Tartarus is this project’s arrangement; the passage is not a map of Tartarus and does not explain the reason for the punishment.'),
    shots:[
      shot('weight','وزنِ سنگ','The weight of stone','سیزیف سنگ را با دست و شانه به بالای بلندی می‌راند. شیبِ طولانی و اختلاف اندازهٔ سنگ با بدن، فشارِ این کار را نشان می‌دهند.','Sisyphus drives the stone uphill with hands and shoulders. The long incline and the stone’s size against his body show the weight of the task.',S,[-5,4,0],[-19,10,20]),
      shot('summit','نزدیکِ قله','Almost at the summit','درست پیش از استقرار، سنگ بازمی‌گردد. مسیر صعود آهسته و بازگشت تندتر است تا لحظهٔ شکست در حرکت خوانده شود.','Just before it can settle, the stone returns. The ascent is slow and the reversal faster, making the failure legible through movement.',S,[4,7,0],[15,13,16]),
      shot('again','آغازِ دوباره','Beginning again','سنگ به پایین می‌رسد و سیزیف دوباره پشت آن قرار می‌گیرد. این حلقه، تصویرِ اودیسه را به روایتی قابل مشاهده در جهان تبدیل می‌کند.','The stone reaches the foot of the slope and Sisyphus takes his place behind it again. The loop makes the Odyssey’s image visible within the world.',S,[0,4,0],[3,19,28]),
    ],
  },
  {
    id:'tantalus', title:words('آبِ دست‌نیافتنی','Water beyond reach'),
    subtitle:words('تانتالوس؛ فراوانی در فاصلهٔ یک دست','Tantalus, abundance just beyond the hand'),
    regionId:'tantalus-pool', characterIds:['tantalus'], sourceIds:['homer-od11'],
    tradition:words('اودیسهٔ هومر، ۱۱.۵۸۲–۵۹۲','Homer, Odyssey 11.582–592'),
    interpretation:words('برکه، شاخه‌های متحرک و عقب‌نشینی آب بر پایهٔ تصویر هومری ساخته شده‌اند. نزدیکی مکانی به دیگر کیفرها طراحی پروژه است؛ علت‌های متأخرِ مجازات در این صحنه با متن هومر مخلوط نمی‌شوند.','The pool, moving branches and retreating water follow Homer’s image. Their proximity to other punishments is project design; later explanations of the punishment are not silently added to this passage.'),
    shots:[
      shot('abundance','میوه و آب','Fruit and water','تانتالوس در میان آب و زیر شاخه‌های میوه ایستاده است. آنچه نیاز دارد دیده می‌شود و نزدیک به نظر می‌رسد.','Tantalus stands in water beneath fruit-laden branches. What he needs is visible and seems close.',T,[0,3,0],[16,11,22]),
      shot('water','آبی که پس می‌رود','Water that retreats','وقتی برای نوشیدن خم می‌شود، آب عقب می‌رود. حرکتِ بدن و تغییرِ سطح آب در یک ریتم به هم پاسخ می‌دهند.','When he bends to drink, the water retreats. His movement and the changing pool answer one another in a shared rhythm.',T,[0,1,1],[8,6,12]),
      shot('fruit','شاخه‌ای که بالا می‌رود','The rising branch','وقتی دستش را به سوی میوه می‌برد، شاخه از دسترسش دور می‌شود. این کیفر با فاصله و میل خوانده می‌شود.','When he reaches for fruit, the branch moves beyond him. The punishment is expressed through longing and distance.',T,[0,5,-2],[-12,8,13]),
    ],
  },
  {
    id:'ixion', title:words('چرخِ ایکسیون','The wheel of Ixion'),
    subtitle:words('یک تصویر، دو جایگاه در روایت‌ها','One image, different settings in the accounts'),
    regionId:'punishments', characterIds:['ixion'], sourceIds:['apollodorus-epitome','ovid-met4'],
    tradition:words('اپیتومهٔ کتابخانه و بازخوانیِ اووید','The Library Epitome and Ovid’s reception'),
    interpretation:words('در اپیتومه، چرخ با بادها در هوا می‌گردد؛ اووید ایکسیون را میان کیفرشدگان جهان زیرین می‌آورد. نصب چرخ در این محوطه، انتخابِ نمایشی پروژه با اشاره به خوانش رومی است.','In the Epitome, the wheel turns with the winds in the air; Ovid places Ixion among the underworld’s punished. Installing the wheel here is project staging informed by the Roman reception.'),
    shots:[
      shot('wheel','پیکر و چرخ','The figure and the wheel','ایکسیون به چرخی بسته شده که از حرکت نمی‌ایستد. پره‌ها و پیکره با هم می‌گردند؛ ستون‌های ثابت، حرکت را خوانا می‌کنند.','Ixion is bound to a wheel that does not stop. The spokes and figure turn together, framed by stationary pillars.',I,[0,6,0],[15,11,23]),
      shot('rotation','دورِ بی‌پایان','The unending turn','چرخش آهسته و پیوسته، تکرار را نشان می‌دهد. نور محدودِ لبه، شکل چرخ را در برابر سنگِ تیره حفظ می‌کند.','The slow continuous rotation conveys repetition. A restrained rim light keeps the wheel’s form clear against dark stone.',I,[0,6,0],[3,7,15]),
      shot('traditions','جایگاهِ یک روایت','A story’s setting','این صحنه کنار کیفرهای دیگر چیده شده است، اما روایت یونانی و رومی محلِ یکسانی برای چرخ توصیف نمی‌کنند. منابع هر دو خوانش در دسترس‌اند.','This scene stands beside other punishments, but the Greek and Roman accounts do not give the wheel an identical setting. Sources for both readings remain available.',I,[0,6,0],[-15,14,23]),
    ],
  },
  ...HERO_MYTH_EPISODES,
  ...COSMIC_MYTH_EPISODES,
].map(episode => ({ ...episode, narrative: mythNarrative(episode.id) })));

export function mythEpisode(id) { return MYTH_EPISODES.find(episode=>episode.id===id) || null; }
export const getMythEpisode = mythEpisode;
export function mythShot(id, index=0) {
  const episode=mythEpisode(id);
  return episode?.shots[Math.max(0,Math.min(2,Math.trunc(Number(index)||0)))] || null;
}
