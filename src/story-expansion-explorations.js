import { STORY_EXPANSION_VIEWS } from './story-expansion-cameras.js';
const view=(place,id,fa,en,faCaption,enCaption)=>{
  const {target,position,bounds,portraitOffset,desktopBounds}=STORY_EXPANSION_VIEWS[place][id];
  return {id,title:{fa,en},caption:{fa:faCaption,en:enCaption},camera:{target,position},bounds,portraitOffset,...(desktopBounds?{desktopBounds}:{})};
};

export const STORY_EXPANSION_EXPLORATIONS={
  'orpheus-ascent':{
    chapter:'remaining',icon:'theatre',tradition:{fa:'کتابخانه و اووید · روایت‌های بازگشت',en:'Apollodorus and Ovid · return narratives'},
    sourceIds:['apollodorus-1','geo-ovid10'],characterIds:['orpheus','eurydice'],
    views:[
      view('orpheus-ascent','overview','راه بلندِ بازگشت','The long ascent','راه صعودِ اورفئوس و اورودیکه در این شکاف سنگی گسترش یافته است. طول راه، پلکان و آستانهٔ روشن تألیف اطلس‌اند؛ منابع نقشهٔ اندازه‌گیری‌شده‌ای از این مسیر نمی‌دهند.','Orpheus and Eurydice’s ascent unfolds through this rocky cleft. The long stair and lighted threshold are atlas design; the sources supply no measured plan of their route.'),
      view('orpheus-ascent','action','دو همراه در فاصله','Two companions, a distance apart','سازِ اورفئوس و فاصلهٔ اورودیکه، لحظه‌ای از بازگشت را نشان می‌دهند. این قاب از صحنهٔ پیشینِ درخواست نزد فرمانروایان جداست؛ چرخاندن دوربین، سرنوشت داستان را عوض نمی‌کند.','Orpheus’s lyre and Eurydice’s distance stage a moment of return, separate from the earlier appeal to the rulers. Moving the camera does not change the story’s outcome.'),
      view('orpheus-ascent','detail','آستانه در انتهای صعود','The threshold at the ascent’s end','کتابخانه ۱.۳.۲ شرطِ نگاه‌نکردن به پشت سر را نقل می‌کند؛ اووید راه دشوارِ بازگشت را بسط می‌دهد. دروازهٔ سنگی و نورِ محدود، تعبیر بصریِ این فاصله‌اند.','Library 1.3.2 relates the condition against looking back; Ovid develops the difficult return. The stone opening and restrained light interpret that distance visually.'),
    ],
  },
  'forgetfulness-seats':{
    chapter:'remaining',icon:'citadel',tradition:{fa:'اسطوره‌نگاری یونانی · اپیتومه و کتابخانه',en:'Greek mythography · Epitome and Library'},
    sourceIds:['apollodorus-epitome','apollodorus-2'],characterIds:['theseus-pirithous','heracles'],
    views:[
      view('forgetfulness-seats','overview','دو صندلی در تالارِ باز','Two seats in an open hall','اپیتومه از صندلی فراموشی و بندهای مارسان می‌گوید. دو جایگاه، محوطهٔ ستون‌دار و جنس سنگ، طراحیِ این صحنه‌اند؛ تالار، پلانِ بازسازی‌شدهٔ یک بنای باستانی نیست.','The Epitome describes a seat of forgetfulness and serpent bonds. Two seats, a colonnaded court and their stonework are scene design, not a reconstruction of an ancient building plan.'),
      view('forgetfulness-seats','action','پیریتوس در بند','Pirithous remains bound','بندهای مارسان در پیرامون صندلی، ماندن پیریتوس را نشان می‌دهند. این فراموشی جزئی از روایت است؛ نشان‌های سفر، مجموعه‌ها و امکان ادامهٔ کاوش حفظ می‌شوند.','Serpent bonds around the chair show Pirithous’s continued confinement. Forgetfulness belongs to the narrative; travel bookmarks, collections and further exploration remain available.'),
      view('forgetfulness-seats','detail','رهاییِ تسئوس','The release of Theseus','هراکلس تسئوس را رها می‌کند، اما پیریتوس باقی می‌ماند. صندلیِ خالی، بندِ افتاده و دستِ یاری، این تفاوت را در یک ترکیبِ رواییِ تألیفی کنار هم قرار داده‌اند.','Heracles releases Theseus, while Pirithous remains. The vacant chair, slack bond and helping hand place those contrasting fates together in an authored narrative composition.'),
    ],
  },
  'danaid-court':{
    chapter:'remaining',icon:'boat',tradition:{fa:'اسطورهٔ یونانی · آب‌بری در شاهد رومیِ اووید',en:'Greek myth · water-bearing in Roman Ovid'},
    sourceIds:['ovid-met4','apollodorus-2','pausanias-10'],characterIds:['danaids'],
    views:[
      view('danaid-court','overview','محوطهٔ آب‌بران','The water-bearers’ court','پنج پیکره، گروهی نماینده از دانائیدها هستند؛ شمارِ کاملِ دختران ادعا نمی‌شود. محوطه، رواق و ظرفِ بزرگ، صحنه‌پردازیِ اطلس برای آب‌بریِ بی‌ثمر در شاهدِ اووید است.','Five figures represent a subgroup of the Danaids, not their complete number. Court, portico and great vessel stage the fruitless water-bearing attested by Ovid.'),
      view('danaid-court','action','حمل، ریختن، تهی‌شدن','Carrying, pouring, emptying','آب‌بران ظرف‌ها را بالا می‌برند و جریان به ظرفِ باز می‌رسد. حرکتِ محدودِ دست‌ها و ریزشِ آب، چرخهٔ روایی را آشکار می‌کند؛ کاربر موظف به تکرار آن نیست.','The carriers lift their jars and water reaches the open vessel. Restrained arm movement and falling streams reveal the narrative cycle without assigning repetitive work to the visitor.'),
      view('danaid-court','detail','شکاف‌های ظرف','The vessel’s openings','داستان ازدواج در کتابخانه، کیفرِ اووید و زنانِ بی‌تشرف در گزارشِ پاوسانیاس شاهدهای یکسانی نیستند. شکاف‌های واقعیِ این ظرف، انتخابِ طراحی برای خوانا شدنِ تهی‌شدنِ آب‌اند.','The Library’s marriage story, Ovid’s punishment and Pausanias’s uninitiated women are distinct witnesses. The actual openings in this vessel are a design choice that makes the emptying water legible.'),
    ],
  },
  'tityos-rock':{
    chapter:'remaining',icon:'abyss',tradition:{fa:'هومر · اودیسهٔ ۱۱',en:'Homer · Odyssey 11'},
    sourceIds:['homer-od11'],characterIds:['tityus'],
    views:[
      view('tityos-rock','overview','پیکری به اندازهٔ یک منظره','A body at landscape scale','تیتوئوس در اودیسه پیکری بسیار بزرگ و افتاده بر زمین است. صخره، اندازهٔ بدن و فاصلهٔ شاهدان، این عظمت را تفسیر می‌کنند؛ ابعادِ مدل اندازه‌گیریِ لفظیِ متن نیستند.','In the Odyssey, Tityos lies across an immense stretch of ground. Rock, body and distant witnesses interpret that scale; the model does not claim a literal measurement of the poem.'),
      view('tityos-rock','action','تیتوئوس و دو کرکس','Tityos and two vultures','دو کرکسِ اودیسه هویت این صحنه را مشخص می‌کنند. تیتوئوس با پرومتئوس یا تیتان‌های زندانی یکی نیست؛ حالتِ پیکر و حرکتِ بال‌ها، روایت را بدون نمایشِ جراحت بیان می‌کنند.','The Odyssey’s two vultures identify this scene. Tityos is distinct from Prometheus and the imprisoned Titans; his pose and the birds’ wings convey the account without depicting wounds.'),
      view('tityos-rock','detail','انسان در پای صخره','Human scale before the rock','پیکره‌های کوچکِ راه، معیارِ انسانیِ مقیاس‌اند. محلِ توقفِ آن‌ها و مسیرِ پیرامون صخره، افزودهٔ طراحی برای مشاهدهٔ روایت است، نه گروهی نام‌برده در متن.','Small figures on the approach supply a human scale. Their stopping place and the path around the rock are viewing infrastructure designed for the atlas, not a group named by the poem.'),
    ],
  },
  'tiresias-precinct':{
    chapter:'remaining',icon:'soul',tradition:{fa:'هومر · دیدار با مردگان در اودیسهٔ ۱۰ و ۱۱',en:'Homer · the dead in Odyssey 10 and 11'},
    sourceIds:['homer-od10','homer-od11'],characterIds:['tiresias','odysseus','shades'],
    views:[
      view('tiresias-precinct','overview','محلِ فراخواندنِ سایه‌ها','The gathering of the shades','اودیسئوس برای پرسش از تیرسیاس به مرزِ مردگان می‌رسد. حلقهٔ سنگ‌ها و جایگاهِ مستقل، این دیدار را در اطلس از رودهای محلی و تالارِ داوری جدا می‌کنند.','Odysseus reaches the boundary of the dead to question Tiresias. A ring of stones and a distinct precinct separate this encounter from the atlas’s local rivers and judgement court.'),
      view('tiresias-precinct','action','تیرسیاس با عصای زرین','Tiresias with the golden staff','عصای زرین و آگاهیِ ویژهٔ تیرسیاس در اودیسه شاهد دارند. مکثِ او مقابلِ مسافر، صحنه‌پردازیِ همان گفت‌وگوست؛ راهنما برای بازدیدکننده پیشگویی شخصی نمی‌کند.','Tiresias’s golden staff and exceptional understanding are attested in the Odyssey. His pause before the traveller stages that encounter; the guide offers no personal prophecy to the visitor.'),
      view('tiresias-precinct','detail','گودال و فاصلهٔ دو پیکره','The recess between two figures','گودالِ آیینی و شمشیر در متنِ سفر نقش دارند. فرورفتگیِ سنگیِ بی‌تصویرِ خون، ظرف‌ها و فاصلهٔ پیکره‌ها، شیوهٔ غیرگرافیکیِ نمایشِ این عناصر در اطلس‌اند.','A ritual trench and a sword matter in the journey’s text. The stone recess without blood imagery, the vessels and the figures’ separation provide a non-graphic interpretation of those elements.'),
    ],
  },
  'erinyes-sanctuary':{
    chapter:'remaining',icon:'scales',tradition:{fa:'یونانیِ چندروایتی · نشانِ مار در شاهدِ اووید',en:'Greek traditions · serpent imagery from Ovid'},
    sourceIds:['aeschylus-eumenides','apollodorus-1','ovid-met4'],characterIds:['erinyes'],
    views:[
      view('erinyes-sanctuary','overview','جایگاهِ سه ناظر','The three watchers’ precinct','ارینی‌ها در متون تنها نگهبانانِ بی‌نامِ زندان نیستند. این محوطهٔ مستقل، پیوندشان با خون‌خواهی و مرزهای عدالت را یادآوری می‌کند؛ بنا و جای آن تألیفِ نقشه‌اند.','The Erinyes are more than anonymous prison guards in the texts. Their independent precinct recalls blood vengeance and the limits of justice; the building and its location are atlas inventions.'),
      view('erinyes-sanctuary','action','آلکتو، مگایرا و تیسیفونه','Alecto, Megaera and Tisiphone','سه پیکره با حالت‌های متفاوت، نام‌های ثبت‌شده در کتابخانه را نمایندگی می‌کنند. بی‌بال‌بودن با توصیفِ آغاز ائومنیدس سازگار است؛ موی مارسان به شاهدِ جداگانهٔ اووید ارجاع دارد.','Three differently posed figures represent the names recorded in the Library. Their wingless forms respect the opening of the Eumenides; serpent hair refers to the separately identified witness of Ovid.'),
      view('erinyes-sanctuary','detail','راهِ رسیدن به محوطه','The approach to the precinct','دو جرز، مشعل‌ها و پلکان، فاصلهٔ میان راه عمومی و جایگاهِ سه ناظر را خوانا می‌کنند. این عناصر، معماریِ تألیفی‌اند و قفل یا آزمونِ اخلاقی برای بازدیدکننده ایجاد نمی‌کنند.','Two piers, torches and steps articulate the distance between the public route and the watchers. These are authored architectural elements, without an access lock or moral test for visitors.'),
    ],
  },
  'warriors-meadow':{
    chapter:'remaining',icon:'elysium',tradition:{fa:'روایت رومی · انه‌اید ۶.۴۷۷–۴۹۳',en:'Roman narrative · Aeneid 6.477–493'},
    sourceIds:['geo-aeneid-warriors'],characterIds:['aeneas','warrior-shades'],
    views:[
      view('warriors-meadow','overview','چمنزارِ دیدارِ جنگجویان','The meadow of the warriors’ encounter','این محیط به دیدارِ آئنیاس با جنگجویان در انه‌اید تعلق دارد. با آسفودلِ هومری یا الیزیوم یکی نشده است؛ درختان، راه و نشان‌های بی‌نوشته، طرحِ معاصرِ محلِ دیدارند.','This setting belongs to Aeneas’s encounter with warriors in the Aeneid. It remains distinct from Homeric Asphodel and Elysium; trees, paths and uninscribed markers are contemporary scene design.'),
      view('warriors-meadow','action','آئنیاس میانِ کهنه‌سربازان','Aeneas among the veterans','سه پیکرهٔ نزدیک و گروه‌های دور، نمایندگانِ بی‌نامِ جنگجویان‌اند. سپر و کلاه، نقش آن‌ها را خوانا می‌کند؛ این مدل‌ها پرترهٔ تاریخی یا شمارِ همهٔ نام‌های شعر نیستند.','Three nearby figures and distant groups are unnamed representatives of the warriors. Shield and helmet make their role legible; these models are neither historical portraits nor a count of every name in the poem.'),
      view('warriors-meadow','detail','نشان‌های خاموشِ راه','Quiet markers along the path','سنگ‌های بی‌نوشته و سپرهای تکیه‌داده، جزئیاتِ محیطیِ تألیفی هستند. شاهدِ اصلی، دیدار در شعر ویرژیل است؛ این نشانه‌ها ادعای گورستان یا کتیبهٔ باستانی ندارند.','Uninscribed stones and resting shields are authored environmental details. Virgil’s poetic encounter is the primary witness; these markers make no claim to an ancient cemetery or inscription.'),
    ],
  },
  'psyche-descent':{
    chapter:'remaining',icon:'gates',tradition:{fa:'ادبیات رومی · آپولیوس، دگردیسی‌ها ۶.۱۸–۲۱',en:'Roman literature · Apuleius, Metamorphoses 6.18–21'},
    sourceIds:['apuleius-ass6'],characterIds:['psyche'],
    views:[
      view('psyche-descent','overview','برج و راهِ امانت','The tower and the entrusted journey','در رمان آپولیوس، برج پسوخه را برای سفر راهنمایی می‌کند. برج، پلکان و راهِ این محیط، نشانه‌های یک روایتِ ادبیِ رومی‌اند؛ جای دقیقِ آن‌ها در اطلس، تصمیم طراحی است.','In Apuleius’s novel, the tower advises Psyche on her journey. Tower, stair and path identify a Roman literary account; their exact positions in the atlas are design decisions.'),
      view('psyche-descent','action','صندوقِ بسته در دستِ پسوخه','Psyche carries the closed box','صندوقِ امانت، سفرِ پسوخه نزد پروسرپینا را معرفی می‌کند. این پیکره لحظه‌ای از حمل آن را نشان می‌دهد؛ ظاهر و پوششِ او تعبیر هنری‌اند و بالِ پروانه‌ایِ بی‌منبع به آن افزوده نشده است.','The entrusted box identifies Psyche’s visit to Proserpina. Her figure stages a moment of carrying it; appearance and clothing are artistic interpretations, without adding unsourced butterfly wings.'),
      view('psyche-descent','detail','برجِ راهنما','The advising tower','برج در متن سخن می‌گوید و وسایلِ سفر را شرح می‌دهد. صورتِ سنگی و دو خوراکِ نمایشی در کنار راه، نشانه‌های محیطی‌اند؛ برای کاوش، سکه یا خوراک لازم نیست.','The tower speaks in the text and explains the journey’s provisions. Its stone form and two displayed cakes are environmental cues; exploration requires no coin or offering.'),
    ],
  },
};
