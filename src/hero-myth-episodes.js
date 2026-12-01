import { REGIONS } from './world-layout.js';

const words = (fa, en) => ({fa, en});
const freeze = value => {
  if(value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
};
const origin = (region, x, z, floor) => [REGIONS[region].x+x, REGIONS[region].y+floor, REGIONS[region].z+z];

// Small narrated stages share the existing regional ground. Their juxtaposition
// and compressed routes are editorial staging, never an ancient geographic plan.
export const HERO_MYTH_LAYOUTS = freeze({
  'odysseus-nekyia': {position:origin('tiresias-precinct',14,14,.05), footprint:[20,12]},
  'hermes-procession': {position:origin('dream-gates',17,16,.04), footprint:[18,10]},
  'heracles-cerberus': {position:origin('taenarum',0,13,0), footprint:[18,10]},
  'chair-forgetfulness': {position:origin('forgetfulness-seats',0,19,.05), footprint:[18,10]},
});

const shot = (episode,id,faTitle,enTitle,fa,en,target,position,subjectNames,bounds,portraitOffset=[.22,.8,1]) => {
  const base=HERO_MYTH_LAYOUTS[episode].position;
  const world=vector=>vector.map((value,index)=>value+base[index]);
  return {id,title:words(faTitle,enTitle),text:words(fa,en),subjectNames,
    camera:{target:world(target),position:world(position)},bounds:bounds.map(world),portraitOffset};
};

export const HERO_MYTH_EPISODES = freeze([
  {
    id:'odysseus-nekyia',storyId:'odysseus-nekyia',regionId:'tiresias-precinct',
    title:words('پرسش اودیسئوس از مردگان','Odysseus asks the dead'),
    subtitle:words('رسیدن، شنیدن و جست‌وجوی راه بازگشت','Arrival, listening and the search for home'),
    characterIds:['odysseus','tiresias','shades'],sourceIds:['homer-od10','homer-od11'],
    tradition:words('اودیسهٔ هومر، ۱۰.۴۸۷–۵۴۰ و ۱۱.۹۰–۱۵۱','Homer, Odyssey 10.487–540 and 11.90–151'),
    interpretation:words('این صحنهٔ فشرده، ملاقات هومری را در کنار محوطهٔ موجود بازمی‌گوید. سنگ‌ها، جای دقیق گودی و حرکت پیکره‌ها طراحی پروژه‌اند. گودیِ بی‌خون اشاره‌ای به آیین است؛ نه بازسازی کامل آن و نه مسیر گردش در همهٔ جهان مردگان.',
      'This compact stage retells the Homeric encounter beside the existing precinct. The stones, recess and gestures are project design. The bloodless recess alludes to the rite without reconstructing it in full or turning the encounter into a tour of every underworld district.'),
    shots:[
      shot('odysseus-nekyia','arrival','پرسشی در آستانه','A question at the boundary',
        'اودیسئوس به راهنمایی کیرکه، برای پرسیدن راه بازگشت نزد مردگان می‌آید. کنار گودی مکث می‌کند؛ این دیدار، سفرِ آزاد در همهٔ محله‌های هادس نیست.',
        'Guided by Circe, Odysseus comes to ask the dead about his homeward journey. He pauses beside the recess; this encounter is not a tour through every district of Hades.',
        [0,1.6,0],[13,11,21],['Nekyia-Odysseus','Nekyia-Tiresias'],[[-7.4,.1,-3],[7.3,4,4]]),
      shot('odysseus-nekyia','prophecy','عصای زرینِ پیشگو','The seer’s golden staff',
        'تیرسیاس با عصای زرین نزدیک می‌شود و از بازگشت و خطرِ دست‌بردن به گاوهای هلیوس می‌گوید. اودیسئوس می‌ایستد و گوش می‌دهد.',
        'Tiresias approaches with a golden staff and speaks of the homeward journey and the danger of harming Helios’s cattle. Odysseus stops to listen.',
        [-1,1.8,0],[9,9,16],['Nekyia-Tiresias','Nekyia-Odysseus'],[[-7.4,.1,-2],[7.3,4,4]]),
      shot('odysseus-nekyia','departure','راه بازگشت ادامه دارد','The homeward journey continues',
        'تیرسیاس پس از سخن‌گفتن بازمی‌گردد. راه اودیسئوس هنوز ادامه دارد؛ حرکت دورشدن در این قاب، پایانِ نمایشیِ همین گفت‌وگوست.',
        'After speaking, Tiresias withdraws. Odysseus’s journey continues; the departing movement closes this staged conversation.',
        [1,1.6,0],[12,12,23],['Nekyia-Tiresias','Nekyia-Odysseus'],[[-8,.1,-3],[8,4,4]]),
    ],
  },
  {
    id:'hermes-procession',storyId:'hermes-procession',regionId:'dream-gates',
    title:words('هرمس و راهِ سایه‌ها','Hermes and the path of shades'),
    subtitle:words('گردآمدن، عبور و رسیدن به آسفودل','Gathering, crossing and arriving at Asphodel'),
    characterIds:['hermes','shades'],sourceIds:['homer-od24','geo-odyssey24'],
    tradition:words('اودیسهٔ هومر، ۲۴.۱–۲۲','Homer, Odyssey 24.1–22'),
    interpretation:words('شش سایه، نمایندگانِ گروه‌اند و شمارشان ادعای متن نیست. این راهِ کوتاه، مراحل سفر را فشرده می‌کند؛ دروازهٔ بزرگِ پشت صحنه همان نشانِ هومری است، نه دروازه‌های شاخ و عاج. گل‌های انتهای مسیر اشارهٔ نمایشی به آسفودل‌اند.',
      'Six shades represent the group, not a number claimed by the poem. The short route compresses the journey. The great gate behind it is the Homeric landmark, not the gates of horn and ivory; flowers at the end allude to Asphodel.'),
    shots:[
      shot('hermes-procession','gathering','اشارهٔ راهبر','The guide’s gesture',
        'هرمس با عصای زرین سایه‌های خواستگاران را گرد می‌آورد. گروه مکث می‌کند و سپس به اشارهٔ او راه می‌افتد.',
        'With his golden wand, Hermes gathers the shades of the suitors. The group pauses, then follows his gesture.',
        [-4,1.7,0],[9,10,20],['Procession-Hermes','Procession-shades'],[[-8.3,.1,-3],[8,3.9,3]]),
      shot('hermes-procession','crossing','از مرزهای هومری','Across Homer’s boundaries',
        'سایه‌ها از کنار سنگ سپید و دروازه‌های خورشید می‌گذرند. فاصلهٔ پیکره‌ها و جهت عصا، حرکت یک گروهِ راه‌یافته را نشان می‌دهد.',
        'The shades pass the White Rock and Gates of the Sun. Their spacing and the wand’s direction make the guided procession legible.',
        [0,1.6,0],[10,12,23],['Procession-Hermes','Procession-shades'],[[-8.3,.1,-3],[8,3.9,3]]),
      shot('hermes-procession','asphodel','رسیدن به دشت','Arrival at the meadow',
        'مسیر هرمس به آسفودل می‌رسد. گروه آرام می‌گیرد؛ این گل‌های کوچک نشانهٔ پایان سفرند و مکان دقیقِ دشت را بازسازی نمی‌کنند.',
        'Hermes’s route reaches Asphodel. The group settles; these small flowers mark the journey’s end without reconstructing the meadow’s exact location.',
        [3,1.7,0],[13,10,21],['Procession-Hermes','Procession-shades'],[[-8.3,.1,-3],[8,3.9,3]]),
    ],
  },
  {
    id:'heracles-cerberus',storyId:'heracles-cerberus',regionId:'taenarum',
    title:words('هراکلس و بازگشتِ سربروس','Heracles and Cerberus’s return'),
    subtitle:words('اجازه، نیروی بی‌سلاح و بازگرداندن نگهبان','Permission, unarmed strength and the guardian’s return'),
    characterIds:['heracles','cerberus','hades','persephone'],sourceIds:['apollodorus-2'],
    tradition:words('کتابخانهٔ منسوب به آپولودوروس، ۲.۵.۱۲','Pseudo-Apollodorus, Library 2.5.12'),
    interpretation:words('کنار تاینارون، گرفتن و بازگرداندن سگ در یک صحنهٔ کوتاه بازگفته می‌شود؛ متن محلِ همهٔ این لحظه‌ها را یک ساحل نمی‌داند. مدل سه‌سر، دم مارسان و دست‌های بی‌سلاح از روایت پیروی می‌کنند. حلقهٔ حرکت نگهبان را نمی‌کشد و دروازهٔ اصلی را خالی نمی‌کند.',
      'Beside Taenarum, capture and return are compressed into a short retelling; the source does not place every moment on this coast. Three heads, a serpent tail and unarmed hands follow the account. The loop neither kills the guardian nor empties his main gate.'),
    shots:[
      shot('heracles-cerberus','permission','شرطِ هادس','Hades’s condition',
        'هادس گرفتن سربروس را به شرطِ نداشتن سلاح می‌پذیرد. هراکلس با دست‌های خالی به نگهبان نزدیک می‌شود؛ این استثنا، قانونِ ورود همگان نیست.',
        'Hades permits the capture on condition that Heracles use no weapons. The hero approaches empty-handed; this exception is not a rule for every visitor.',
        [0,1.6,0],[12,11,21],['Labour-Heracles','Labour-Cerberus'],[[-8,.1,-3],[7,4,4]]),
      shot('heracles-cerberus','unarmed','نیرو، بدون سلاح','Strength without a weapon',
        'هراکلس نگهبان سه‌سر را با نیروی تن مهار می‌کند. سپس سگ را موقتاً به جهان بالا می‌برد؛ حرکت آهسته و همراهیِ دو پیکره این گذر را نشان می‌دهد.',
        'Heracles restrains the three-headed guardian with bodily strength, then takes him temporarily above. The two figures move together to express that passage.',
        [0,1.7,0],[8,8,17],['Labour-Heracles','Labour-Cerberus'],[[-8,.1,-3],[7,4,4]]),
      shot('heracles-cerberus','return','نگهبان بازمی‌گردد','The guardian returns',
        'پس از نمایش سربروس به ائوروستئوس، هراکلس او را بازمی‌گرداند. سگ زنده می‌ماند و دوباره نگهبانِ مرز می‌شود.',
        'After showing Cerberus to Eurystheus, Heracles brings him back. The dog remains alive and resumes his place as guardian.',
        [1,1.6,0],[13,11,22],['Labour-Heracles','Labour-Cerberus'],[[-8,.1,-3],[7,4,4]]),
    ],
  },
  {
    id:'chair-forgetfulness',storyId:'chair-forgetfulness',regionId:'forgetfulness-seats',
    title:words('دو صندلی، دو سرنوشت','Two seats, different fates'),
    subtitle:words('تسئوس رها می‌شود؛ پیریتوس می‌ماند','Theseus is released; Pirithous remains'),
    characterIds:['theseus-pirithous','heracles','hades','persephone'],sourceIds:['apollodorus-epitome','apollodorus-2'],
    tradition:words('اپیتومه ۱.۲۳–۲۴ و کتابخانه ۲.۵.۱۲','Library Epitome 1.23–24 and Library 2.5.12'),
    interpretation:words('دو جایگاهِ کوچک در پیش‌فضای تالار، لحظه‌های روایت را بازمی‌گویند؛ متن، نقشهٔ این تالار را ارائه نمی‌کند. بازشدن بندِ تسئوس و ایستادن او، تعبیر حرکتی پروژه است؛ پیریتوس آزاد نمی‌شود. فراموشی هیچ اثری بر ذخیره‌ها و نشان‌های سفر کاربر ندارد.',
      'Two small seats in the forecourt retell the episode; the text does not supply this hall’s plan. Theseus’s loosening bond and rising pose are authored movement; Pirithous is not freed. Forgetfulness never changes the visitor’s saved collections or bookmarks.'),
    shots:[
      shot('chair-forgetfulness','binding','مهمانیِ بی‌بازگشت','A welcome without departure',
        'تسئوس و پیریتوس برای ربودن ملکه می‌آیند؛ هادس آن‌ها را بر صندلی فراموشی می‌نشاند. بندهای مارسان، هر دو را نگه داشته‌اند.',
        'Theseus and Pirithous come to abduct the queen. Hades seats them on the Chair of Forgetfulness, where serpent bonds hold them.',
        [0,1.6,0],[-12,12,22],['Seats-Theseus','Seats-Pirithous','Seats-Heracles'],[[-7.6,.2,-1.6],[4.5,3.5,3.4]],[-.25,.9,1]),
      shot('chair-forgetfulness','release','دستِ یاریِ هراکلس','Heracles’s helping hand',
        'هراکلس به تسئوس یاری می‌دهد و او را از جایگاهش برمی‌خیزاند. یک بند شل می‌شود و صندلیِ نخست کم‌کم خالی می‌ماند.',
        'Heracles helps Theseus rise from his seat. One binding loosens and the first seat is gradually left empty.',
        [-3,1.7,0],[-12,10,19],['Seats-Theseus','Seats-Heracles','Seats-Pirithous'],[[-7.6,.2,-1.6],[4.5,3.5,3.4]],[-.25,.9,1]),
      shot('chair-forgetfulness','remaining','یک جایگاه هنوز اشغال است','One seat remains occupied',
        'تسئوس با هراکلس دور می‌شود، اما پیریتوس در بند می‌ماند. تفاوتِ صندلی خالی و پیکرهٔ نشسته، پایانِ این نسخهٔ روایت است.',
        'Theseus leaves with Heracles, while Pirithous remains bound. The empty seat and the seated figure show the unequal ending of this version.',
        [0,1.7,0],[12,12,23],['Seats-Theseus','Seats-Pirithous','Seats-Heracles'],[[-7.6,.2,-1.6],[4.5,3.5,3.4]]),
    ],
  },
]);
