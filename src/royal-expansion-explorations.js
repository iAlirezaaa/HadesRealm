import { ROYAL_EXPANSION_VIEWS } from './royal-expansion-cameras.js';

const view=(region,id,fa,en,faCaption,enCaption)=>{
  const{target,position,bounds,portraitOffset}=ROYAL_EXPANSION_VIEWS[region][id];
  return{id,title:{fa,en},caption:{fa:faCaption,en:enCaption},camera:{target,position},bounds,portraitOffset};
};

export const ROYAL_EXPANSION_EXPLORATIONS={
  'hades-treasury':{
    chapter:'remaining',icon:'forge',tradition:{fa:'فراوانیِ زمین · معماریِ تألیفی',en:'Earth’s abundance · authored architecture'},
    sourceIds:['plato-cratylus','orphic-plouton'],characterIds:['hades'],
    views:[
      view('hades-treasury','overview','سنگ، غله و ثروتِ پنهان','Stone, grain and hidden wealth','کراتیلوس نامِ پلوتون را به ثروتِ برخاسته از زمین پیوند می‌دهد؛ سرودِ پلوتون محصولِ سالانه را نیز می‌آورد. معدن، انبار و این چیدمان، تعبیرِ هنریِ پروژه‌اند.','The Cratylus links Plouton’s name with wealth from the earth; the hymn to Plouton also evokes annual produce. The mine, stores and their arrangement are this project’s interpretation.'),
      view('hades-treasury','action','کار در کنار رگهٔ سنگ','Work beside the ore','حرکتِ ابزار و بالابر، کاری در مقیاس انسان را کنارِ صخرهٔ بزرگ نشان می‌دهند. این کارگران و روشِ استخراج، جزئیاتِ تألیفی‌اند و بازسازیِ معدنِ معینی در متن باستانی نیستند.','A tool and rope hoist put human work beside the large rock face. These workers and extraction methods are authored details, not a reconstruction of a mine described by an ancient text.'),
      view('hades-treasury','detail','دهانهٔ معدن و رگه‌های زر','The mine mouth and its veins','رگه‌های محدودِ زر از درونِ سنگ خوانده می‌شوند و غله و ظروف در انبارِ جانبی‌اند. فراوانیِ زیرِ زمین در این صحنه فقط به سکه و خزانه فروکاسته نمی‌شود.','Restrained gold veins emerge from stone, with grain and vessels in a side store. This scene’s image of underground abundance includes more than coins.'),
    ],
  },
  'palace-halls':{
    chapter:'remaining',icon:'citadel',tradition:{fa:'کاخِ دو فرمانروا · برشِ معماریِ تألیفی',en:'The two rulers’ house · an authored cutaway'},
    sourceIds:['geo-theogony','geo-hymn-demeter','getty-underworld-krater'],characterIds:['hades','persephone'],
    views:[
      view('palace-halls','overview','تالارِ گشودهٔ بارگاه','The opened palace hall','این تالارِ بدون سقف، برشی برای دیدنِ درونِ بارگاه است. نقشِ دو فرمانروا به شواهدِ ادبی و کراترِ آلتامورا پیوند دارد؛ پلان، ستون‌ها و اتاق‌بندی طراحیِ امروزند.','This roofless hall is a cutaway for looking inside the palace. The two rulers draw on literary witnesses and the Altamura krater; the plan, columns and rooms are present-day design.'),
      view('palace-halls','action','دو جایگاهِ هم‌ارزش','Two equal royal places','دو تخت با اندازه و ارتفاعِ برابر، اختیارِ هادس و پرسفونه را در طرحِ تالار بیان می‌کنند. پیکره‌های فرمانروایان در صحنهٔ بارگاهِ قبلی باقی‌اند؛ اینجا خودِ فضای درونی خوانده می‌شود.','Two seats of equal size and height express Hades and Persephone’s authority in the hall’s design. Their figures remain in the existing royal tableau; here the interior itself is the subject.'),
      view('palace-halls','detail','راهرو، ستون و اشیای روزمره','Aisle, columns and daily objects','ریتمِ ستون‌ها، میزهای جانبی و ظروف، فاصلهٔ میانِ مقیاسِ انسانی و بنای بزرگ را نشان می‌دهند. نقش‌ها و اشیا، کتیبه یا اثری باستانیِ بازسازی‌شده معرفی نمی‌شوند.','Columns, side tables and vessels distinguish human scale from the monumental building. Their patterns and objects do not claim to reproduce an ancient inscription or artefact.'),
    ],
  },
  'charon-dock':{
    chapter:'remaining',icon:'boat',tradition:{fa:'خارون بر آکرون · گسترشِ تألیفیِ بندر',en:'Charon on Acheron · an authored harbour'},
    sourceIds:['geo-pausanias10','met-charon'],characterIds:['charon','shades'],
    views:[
      view('charon-dock','overview','بندر بر کرانهٔ آکرون','The harbour on Acheron','پاوسانیاس در توصیفِ نقاشیِ پولوگنوتوس، خارون را بر آکرون می‌آورد. حیاط، دو اسکله و کارگاهِ این بندر گسترشِ طراحی‌شدهٔ گذرگاه‌اند؛ نقشهٔ بندری باستانی نیستند.','In his account of Polygnotus’s painting, Pausanias places Charon on Acheron. The court, two piers and workshop expand the crossing by design; they are not an ancient harbour plan.'),
      view('charon-dock','action','طناب، انتظار و کارِ کرانه','Rope, waiting and shore work','مسافرها در حیاط و کارگر کنارِ طناب‌اند. این کنش‌های محلی به بندر زندگی می‌دهند؛ قایقِ متحرک و خودِ خارون همچنان در گذرگاهِ اصلیِ رود دیده می‌شوند.','Travellers gather in the court while a worker handles rope. These local actions inhabit the harbour; the moving ferry and Charon remain at the river’s original crossing.'),
      view('charon-dock','detail','قایقِ بسته به اسکله','The moored boat','این قایق خالی، آرام روی همان آبِ آکرون حرکت می‌کند. اسکله‌ها روی پایه‌های بازند و سطحِ رود را با خشکی نمی‌پوشانند. حرکتِ کاربر به پرداخت یا انتظار وابسته نیست.','This empty boat moves gently on Acheron’s existing water. The piers stand on open piles rather than filling the river with land. Travel remains available without payment or waiting.'),
    ],
  },
  'ascalaphus-orchard':{
    chapter:'remaining',icon:'garden',tradition:{fa:'کتابخانه و اووید · دو روایتِ جدا',en:'The Library and Ovid · separate accounts'},
    sourceIds:['apollodorus-1','apollodorus-2','ovid-met5'],characterIds:['ascalaphus','persephone'],
    views:[
      view('ascalaphus-orchard','overview','باغ، سنگ و شاهدِ انار','Orchard, stone and the witness','آسکالافوس شاهدِ خوردنِ انار است. درخت‌ها، سنگ و جای نشستنِ جغد، سه نشانهٔ خواندنِ روایت‌اند؛ عنوانِ باغبانِ رسمیِ کاخ از این صحنه نتیجه نمی‌شود.','Ascalaphus witnesses the eating of the pomegranate. Trees, stone and an owl perch are three signs for reading the story; this setting does not establish an official palace-gardener role.'),
      view('ascalaphus-orchard','action','جغدِ آسکالافوس','Ascalaphus as an owl','جغد پایانِ روایتِ دگردیسی است. کتابخانه و اووید دربارهٔ مادرِ آسکالافوس و عاملِ دگردیسی یکسان نیستند؛ اندازه، رنگ و چرخشِ سرِ این پیکره انتخابِ هنری‌اند.','The owl is the story’s transformed figure. The Library and Ovid differ about Ascalaphus’s mother and the agent of transformation; this owl’s size, colour and head movement are artistic choices.'),
      view('ascalaphus-orchard','detail','سنگِ برداشته‌شده','The removed stone','در کتابخانه، هراکلس سنگِ نهاده‌شده بر آسکالافوس را برمی‌دارد. سنگِ کنارِ راه به همان بخش اشاره می‌کند؛ روایتِ رومیِ اووید در پروندهٔ مکان جدا توضیح داده شده است.','In the Library, Heracles removes the stone laid over Ascalaphus. The stone beside the path recalls that episode; Ovid’s Roman version is explained separately in the place’s record.'),
    ],
  },
  'menoetes-pasture':{
    chapter:'remaining',icon:'flower',tradition:{fa:'کتابخانهٔ ۲.۵.۱۲ · گله‌بانِ هادس',en:'Library 2.5.12 · Hades’s herdsman'},
    sourceIds:['apollodorus-2'],characterIds:['menoetes','heracles'],
    views:[
      view('menoetes-pasture','overview','مرتعِ گاوهای هادس','The pasture of Hades’s cattle','کتابخانه از گاوهای هادس و نگهبانشان منویتس سخن می‌گوید. این مرتع، حصار و آبشخور، فضای تألیفیِ آن نقش‌اند؛ شمارِ گاوهای مدل از متن استخراج نشده است.','The Library names Hades’s cattle and their keeper Menoetes. This pasture, enclosure and trough give that role an authored setting; the model’s cattle count is not taken from the text.'),
      view('menoetes-pasture','action','منویتس و مراقبت از گله','Menoetes tending the herd','اشارهٔ گله‌بان و سرهای خم‌شدهٔ گاوها، مراقبت از چراگاه را نشان می‌دهند. منویتسِ این روایت با تیتانِ هم‌نام یکی نیست؛ درگیریِ او با هراکلس در دانشنامه توضیح دارد.','The keeper’s gesture and the cattle’s lowered heads show care for the pasture. This Menoetes is distinct from the similarly named Titan; his encounter with Heracles is explained in the encyclopaedia.'),
      view('menoetes-pasture','detail','گاوها و آبشخورِ باز','Cattle and the open trough','گاوها بدن، پا، سم و شاخِ خوانا دارند و کنارِ آبشخور مکث می‌کنند. حرکتِ آرامِ سرها و پراکندگیِ علف، زندگیِ روزمرهٔ این گوشه از جهان را شکل می‌دهند.','The cattle have legible bodies, legs, hooves and horns, pausing beside the trough. Slow head movements and scattered grass shape daily life in this part of the world.'),
    ],
  },
  'horn-ivory-gates':{
    chapter:'remaining',icon:'gates',tradition:{fa:'هومر · اودیسهٔ ۱۹، سخنِ پنلوپه',en:'Homer · Odyssey 19, Penelope’s speech'},
    sourceIds:['geo-odyssey19'],characterIds:[],
    views:[
      view('horn-ivory-gates','overview','دو دروازه برای خواب‌ها','Two gates for dreams','پنلوپه در اودیسهٔ ۱۹ از دو دروازهٔ خواب، یکی از شاخ و دیگری از عاج، سخن می‌گوید. این جفتِ مستقل با دروازه‌های خورشیدِ اودیسهٔ ۲۴ یکی نیست.','In Odyssey 19, Penelope speaks of two gates for dreams, one of horn and one of ivory. This independent pair is distinct from the Gates of the Sun in Odyssey 24.'),
      view('horn-ivory-gates','action','دروازهٔ شاخ','The gate of horn','در سخنِ پنلوپه، خواب‌هایی که از شاخ می‌گذرند با تحقق پیوند دارند. انحنای شاخ‌مانند و مادهٔ تیره‌تر، ترجمهٔ بصریِ ما از این تقابل‌اند؛ شکلِ دروازه از متن اندازه‌گیری نشده است.','In Penelope’s speech, dreams passing through horn are associated with fulfilment. Horn-like curves and darker material interpret the contrast; the gate’s shape is not measured from the poem.'),
      view('horn-ivory-gates','detail','دروازهٔ عاج','The gate of ivory','پنلوپه خواب‌های گذرنده از عاج را فریبنده توصیف می‌کند. سطحِ روشن و قابِ متفاوت، این سوی جفت را مشخص می‌کنند؛ بازدیدکننده آزمونِ راست و دروغ یا مانعِ ورود ندارد.','Penelope describes dreams passing through ivory as deceptive. Pale surfaces and a different frame distinguish this half of the pair; visitors face no truth test or access barrier.'),
    ],
  },
  waystation:{
    chapter:'remaining',icon:'citadel',tradition:{fa:'زیرساختِ تألیفیِ اطلس',en:'Authored infrastructure for the atlas'},
    sourceIds:['geo-odyssey24'],characterIds:['shades'],
    views:[
      view('waystation','overview','پناهگاهِ میانِ راه‌ها','A shelter between routes','این پاسگاه و ایستگاه، طراحیِ خودِ پروژه برای پیوندِ مسیرها و مقیاسِ جهان است. راهبریِ روان‌ها در اودیسه الهامِ سفر است؛ متن، چنین ساختمانِ معینی را توصیف نمی‌کند.','This lookout and waystation are the project’s own infrastructure for connected routes and world scale. The Odyssey’s guiding of shades inspires travel; the poem does not describe this particular building.'),
      view('waystation','action','مکثِ مسافر کنارِ آب','A traveller pauses by water','مسافر ظرفی برمی‌دارد و گروهی کنارِ راه مکث می‌کنند. این کنش‌های روزمره تألیفی‌اند؛ ایستگاه شرطِ ادامهٔ سفر، ثبتِ بازدید یا دسترسی به لینک‌ها نیست.','A traveller lifts a vessel while a group pauses beside the road. These everyday actions are authored; the station never gates travel, a recorded visit or access to links.'),
      view('waystation','detail','برجِ دیدبانیِ راه‌ها','The road lookout','برجِ سنگی در کنارِ سایبانِ چوبی، نشانی از فاصلهٔ دور برای پیدا کردنِ تقاطع است. سنگ‌چینی و پرچمِ ورمیلیون به زبانِ بصریِ HadesRealm تعلق دارند.','A stone lookout beside a timber shelter marks the junction from a distance. Its masonry and vermilion banner belong to HadesRealm’s visual language.'),
    ],
  },
};
