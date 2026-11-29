import { MEMORY_VIEWS } from './memory-cameras.js';
import { BOUNDARY_VIEWS } from './boundary-cameras.js';
export { MEMORY_ROUTE } from './phase-four-layout.js';

// Camera order is a reading route through different traditions, not a claim
// that their poets described one continuous ancient geography.
const cameras = {...MEMORY_VIEWS,...BOUNDARY_VIEWS};
const view = (region,id,fa,en,faCaption,enCaption) => {
  const {target,position,bounds,portraitOffset}=cameras[region][id];
  return {id,title:{fa,en},caption:{fa:faCaption,en:enCaption},camera:{target,position},bounds,portraitOffset};
};
export const PHASE_FOUR_EXPLORATIONS = {
  'night-house':{
    chapter:'memory',icon:'moon',tradition:{fa:'هزیود · آستانهٔ کیهانی',en:'Hesiod · a cosmic threshold'},
    sourceIds:['geo-theogony'],characterIds:['nyx','hypnos','thanatos'],
    views:[
      view('night-house','overview','خانه بر لبهٔ شب','The house at night’s edge','هزیود خانهٔ شب را در مرزهای کیهانی می‌گذارد. آستانهٔ مفرغی و حجمِ سنگینِ این بنا، تعبیر طراحی از آن توصیف‌اند.','Hesiod places Night’s dwelling at the cosmic limits. This bronze threshold and heavy architecture interpret that description.'),
      view('night-house','action','نیکس بر آستانه','Nyx at the threshold','در تئوگونی، شب و روز بر آستانه از کنار هم می‌گذرند و با هم در خانه نمی‌مانند. پیکرهٔ نیکس و تغییرِ آرامِ نور، اشارهٔ بصریِ ما به این تناوب‌اند.','In the Theogony, Night and Day pass one another at the threshold and never remain inside together. Nyx’s figure and a slow shift in light evoke that alternation.'),
      view('night-house','detail','خواب و مرگ؛ دو برادر','Sleep and Death, two brothers','هیپنوس و تاناتوس در تئوگونی دو فرزندِ شب‌اند. حالتِ آرمیدهٔ خواب و ایستادنِ مرگ، تفاوتِ دو برادر را در این صحنه بیان می‌کنند؛ این پزها انتخابِ طراحی‌اند.','Hypnos and Thanatos are Night’s two sons in the Theogony. Sleep’s reclining pose and Death’s upright presence distinguish the brothers; these poses are artistic choices.'),
    ],
  },
  'dream-gates':{
    chapter:'memory',icon:'gates',tradition:{fa:'هومر · اودیسهٔ ۲۴',en:'Homer · Odyssey 24'},
    sourceIds:['geo-odyssey24'],characterIds:['hermes','shades'],
    views:[
      view('dream-gates','overview','سنگ، دروازه و رؤیا','Rock, gates and dreams','اودیسهٔ ۲۴ از سنگ سپید، دروازه‌های خورشید و سرزمین خواب‌ها در مسیرِ روان‌ها نام می‌برد. این سه نشانه در یک محیطِ ترکیبی دیده می‌شوند.','Odyssey 24 names the White Rock, the Gates of the Sun and the land of dreams on the shades’ route. Three distinct landmarks share this composed environment.'),
      view('dream-gates','action','هرمس در گذرِ سایه‌ها','Hermes on the shades’ passage','هرمس روان‌ها را از این نشانه‌ها به سوی آسفودل می‌برد. فاصله‌ها و راهِ مه‌آلود، طراحیِ امروزِ این مسیرند؛ متن اندازه یا نقشه‌ای برای آن نمی‌دهد.','Hermes guides the shades past these landmarks toward Asphodel. Distances and the misted path are present-day staging; the poem gives no measured plan.'),
      view('dream-gates','detail','دروازه‌های خورشید','The Gates of the Sun','شکافِ روشن، نشانِ دروازه‌های خورشید است. دروازه‌های شاخ و عاجِ اودیسهٔ ۱۹، روایتِ دیگری دربارهٔ خواب‌اند و با این مکان یکی نشده‌اند.','The bright opening marks the Gates of the Sun. The horn and ivory gates of Odyssey 19 belong to a different account of dreams and remain distinct.'),
    ],
  },
  mnemosyne:{
    chapter:'memory',icon:'garden',tradition:{fa:'لوح‌های زرین · سنت‌های تشرف',en:'Gold tablets · initiatory traditions'},
    sourceIds:['geo-petelia','geo-getty-tablet','geo-getty-variants'],characterIds:['shades'],
    views:[
      view('mnemosyne','overview','دو آب و یک پرسش','Two waters and a question','لوح پِتِلیا از دو چشمه و آبی از دریاچهٔ یاد سخن می‌گوید. دو خروجیِ آب، سرو سپید و نگهبانان، خوانشی بصری از همین شواهدند.','The Petelia tablet distinguishes two springs and water from the Lake of Memory. Two outlets, a white cypress and guardians give those witnesses a visual setting.'),
      view('mnemosyne','action','مکث پیشِ نگهبانان','Before the guardians','در لوح پِتِلیا، روان در برابر نگهبانان هویت خود را بیان می‌کند. این مکث یک صحنهٔ روایی است؛ برای کاوش یا دسترسی به مقصدها رمزی لازم نیست.','In the Petelia tablet, the soul declares its identity to the guardians. Their encounter is a narrative scene; exploring or opening destinations requires no password.'),
      view('mnemosyne','detail','لوح و تفاوتِ راه‌ها','The tablet and different paths','جای چشمه و معنای سرو در لوح پِتِلیا و لوح گتی یکسان نیست. لوحِ زرینِ بی‌نوشتهٔ این صحنه نشانهٔ آن سنت‌هاست؛ راهِ راست یا چپ را قانون همگانی نمی‌کند.','Petelia and the Getty tablet differ about the spring and the cypress. The scene’s uninscribed gold leaf evokes these traditions without making left or right a universal instruction.'),
    ],
  },
  lethe:{
    chapter:'memory',icon:'boat',tradition:{fa:'افلاطون و ویرژیل · روایت‌های جدا',en:'Plato and Virgil · distinct accounts'},
    sourceIds:['geo-republic','geo-aeneid6'],characterIds:['shades'],
    views:[
      view('lethe','overview','دشتِ فراموشی','The plain of forgetting','در پایانِ جمهوری، روان‌ها به دشتِ لته و رودِ آمِلِس می‌رسند. پهنهٔ خشک و مسیرِ کم‌رنگ، ترجمهٔ محیطیِ ما از این بخشِ روایتِ اِر است.','At the end of the Republic, souls reach the plain of Lethe and the river Ameles. Dry ground and a fading path interpret this part of Er’s account.'),
      view('lethe','action','پیش از بازگشت','Before the return','در روایت افلاطون، نوشیدنِ آب با فراموشی و بازگشت به زندگی پیوند دارد. نزدیک‌شدنِ روان‌ها به آب، کنشِ طراحی‌شدهٔ این صحنه است.','In Plato’s account, drinking is linked with forgetting and returning to life. The shades’ approach to the water is an authored action for this scene.'),
      view('lethe','detail','نامِ دشت و نامِ رود','The plain and the river','در بندِ ۶۲۱a جمهوری، لته نامِ دشت و آمِلِس نامِ رود است؛ ویرژیل از آبِ لته در روایتی رومی سخن می‌گوید. کاوشِ این آب‌ها، یادداشت سفر و کوله‌بارت را پاک نمی‌کند.','At Republic 621a, Lethe is the plain and Ameles the river; Virgil describes Lethe’s water in a Roman account. Exploring these waters preserves your bookmarks and collection.'),
    ],
  },
  acherousia:{
    chapter:'memory',icon:'boat',tradition:{fa:'افلاطون · فایدون',en:'Plato · Phaedo'},
    sourceIds:['geo-phaedo'],characterIds:['shades'],
    views:[
      view('acherousia','overview','پهنهٔ آرامِ آکروسیا','The quiet Acherusian lake','فایدون، آکرون را به دریاچهٔ آکروسیا می‌رساند. آبِ باز و کرانه‌های کم‌ارتفاع، آن را از گذرگاهِ خارون و دره‌های باریکِ اطلس جدا می‌کنند.','The Phaedo brings Acheron to the Acherusian lake. Open water and low banks distinguish it from Charon’s crossing and the atlas’s narrow ravines.'),
      view('acherousia','action','مکث در کرانه','A pause on the shore','در روایتِ فلسفیِ فایدون، برخی روان‌ها در این دریاچه می‌مانند و مسیرِ بعدیِ خود را می‌پیمایند. پیکره‌های منتظر، برداشتِ تصویریِ همین مکث‌اند.','In the Phaedo’s philosophical account, some souls remain at this lake before continuing their course. Waiting figures interpret that pause.'),
      view('acherousia','detail','سنگ‌ها و آبِ آرام','Stone islets and quiet water','سنگ‌های پراکنده و حرکتِ آهستهٔ آب، ریتمِ این دریاچه را می‌سازند. جای سنگ‌ها انتخابِ طراحی است؛ ادامهٔ سفر در این محیط همیشه در دسترس می‌ماند.','Scattered stones and slow currents set this lake’s rhythm. Their placement is an artistic choice; continuing your journey remains available at every moment.'),
    ],
  },
  taenarum:{
    chapter:'memory',icon:'gates',tradition:{fa:'تاینارون · روایتِ ورودیِ یونانی',en:'Taenarum · a Greek entrance tradition'},
    sourceIds:['geo-apollodorus2','geo-pausanias3'],characterIds:['heracles'],
    views:[
      view('taenarum','overview','غارِ کنارِ دریا','The cave beside the sea','آپولودور، تاینارون را ورودیِ فرودِ هراکلس می‌نامد. ساحلِ سنگی، غار و جایگاهِ کوچکِ پوزئیدون، این روایتِ محلی را در اطلس نمایندگی می‌کنند.','Apollodorus names Taenarum as the entrance for Heracles’ descent. A rocky coast, cave and small sanctuary of Poseidon represent this local tradition.'),
      view('taenarum','action','هراکلس بر آستانه','Heracles at the threshold','گرز و پوستِ شیر، هراکلس را در آستانه معرفی می‌کنند. این مکثِ پیش از فرود، صحنه‌پردازیِ پروژه برای آغازِ سفرِ اوست.','Club and lion skin identify Heracles at the entrance. This pause before descent is the project’s staging of his journey’s beginning.'),
      view('taenarum','detail','جایگاهِ پوزئیدون','Poseidon’s sanctuary','جایگاهِ ستون‌دار و نشانِ سه‌شاخه، اشارهٔ طراحی به پرستشگاهِ پوزئیدون در گزارشِ پاوسانیاس‌اند. او وجودِ راهِ زیرزمینی در غارِ تاینارون را نیز محلِ تردید می‌داند.','The columned pavilion and trident are an artistic reference to the sanctuary of Poseidon in Pausanias’ account. He also questions the existence of an underground route through the Taenarum cave.'),
    ],
  },
  oceanus:{
    chapter:'memory',icon:'boat',tradition:{fa:'هومر · مرزِ کیهانیِ اوکئانوس',en:'Homer · the cosmic Oceanus'},
    sourceIds:['geo-odyssey10','geo-odyssey24'],characterIds:['odysseus','hermes','shades'],
    views:[
      view('oceanus','overview','آبی فراتر از کرانه','Water beyond the shore','در راهنماییِ کرکه و مسیرِ هرمس، اوکئانوس مرزی دوردست است. پهنای بازِ آب و نبودِ کرانهٔ روبه‌رو، مقیاسِ متفاوتِ آن را در این جهان نشان می‌دهند.','In Circe’s directions and Hermes’ passage, Oceanus marks a distant boundary. Broad open water and no opposing bank give it a different scale here.'),
      view('oceanus','action','اودیسئوس بر کرانه','Odysseus at the shore','پیکرهٔ اودیسئوس کنارِ آب به سفرِ اودیسهٔ ۱۰ اشاره می‌کند. مکثِ او بر این کرانه، صحنه‌پردازیِ اطلس است؛ کشتی‌اش را در نمایِ بازِ محیط می‌بینی.','Odysseus at the water recalls the voyage in Odyssey 10. His pause on this shore is atlas staging; the environment’s wide view also reveals his ship.'),
      view('oceanus','detail','جریانِ پهناور','The broad current','خطوطِ بلندِ جریان از قاب می‌گذرند. این آب با رودهای محلیِ آکرون، کوکیتوس و فلگتون یکی نیست؛ نسبتِ آن‌ها در روایت‌های باستانی نیز یکسان نیست.','Long current lines pass beyond the frame. These waters remain distinct from the local Acheron, Cocytus and Phlegethon settings; ancient accounts also differ in their relationships.'),
    ],
  },
  avernus:{
    chapter:'memory',icon:'gates',tradition:{fa:'روایت رومی · انه‌ایدِ ویرژیل',en:'Roman account · Virgil’s Aeneid'},
    sourceIds:['geo-aeneid-avernus','geo-aeneid-bough','geo-aeneid6'],characterIds:['aeneas','cumaean-sibyl'],
    views:[
      view('avernus','overview','دریاچهٔ بسته و راهِ فرود','The enclosed lake and descent','ویرژیل، غاری سنگی را کنار دریاچهٔ تیره و بیشه وصف می‌کند. این ورودیِ آوِرنوس در فصلِ رومیِ اطلس، جایگاهِ مستقلِ خود را دارد.','Virgil describes a rocky cavern beside a dark lake and woodland. Avernus occupies its own setting as an entrance in the atlas’s Roman tradition.'),
      view('avernus','action','سیبیل پیشاپیشِ آئنیاس','The Sibyl leads Aeneas','سیبیل پیش می‌رود و آئنیاس همراهش وارد غار می‌شود. شاخهٔ زرین، نشانهٔ روایتِ اوست؛ حملِ آن در این قاب، ترکیبی از بخش‌های مختلفِ کتابِ ششم است.','The Sibyl leads and Aeneas follows her into the cave. The golden bough identifies his account; showing it here combines moments from Book 6.'),
      view('avernus','detail','دهانهٔ فرود','The mouth of the descent','غارِ سنگیِ انه‌اید با تاریکیِ بیشه و دریاچه احاطه می‌شود. پلکان و مشعل‌های این دهانه، راهِ فرود را در طراحیِ اطلس خوانا می‌کنند.','The Aeneid’s rocky cave is enclosed by woodland darkness and the lake. Steps and torches make the descent legible in this atlas’s design.'),
    ],
  },
  'mourning-fields':{
    chapter:'memory',icon:'garden',tradition:{fa:'روایت رومی · انه‌ایدِ ویرژیل',en:'Roman account · Virgil’s Aeneid'},
    sourceIds:['geo-aeneid-mourning','geo-aeneid6'],characterIds:['dido','aeneas','shades'],
    views:[
      view('mourning-fields','overview','بیشهٔ راه‌های پنهان','The grove of hidden paths','انه‌اید، دشت‌های سوگ را با راه‌های پنهان و بیشهٔ مورد وصف می‌کند. فاصلهٔ میان پیکره‌ها و راه‌های باریک، شکلِ این اقلیمِ رومی را می‌سازند.','The Aeneid describes the Mourning Fields with hidden paths and a myrtle grove. Space between the figures and narrow passages shape this Roman setting.'),
      view('mourning-fields','action','دیدو روی برمی‌گرداند','Dido turns away','آئنیاس با دیدو سخن می‌گوید؛ او نگاهش را پایین نگه می‌دارد و دور می‌شود. چرخشِ بدن و فاصلهٔ دو شخصیت، این پاسخِ خاموش را در صحنه بیان می‌کنند.','Aeneas speaks to Dido; she keeps her eyes lowered and withdraws. Her turning body and the distance between them express that silent response.'),
      view('mourning-fields','detail','جایِ غیبت در میانِ درخت‌ها','Absence between the trees','این بیشه، جایِ روایت‌های رنجِ عشق در کتاب ششم است و با دشتِ آسفودلِ هومر یکی نشده. راهِ باز میانِ درختان، پایانِ این فصل و آغازِ کاوشِ آزاد توست.','This grove holds Book 6’s accounts of love’s suffering and remains distinct from Homeric Asphodel. An opening between the trees ends the chapter and invites free exploration.'),
    ],
  },
};
