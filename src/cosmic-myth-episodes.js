// Four sourced accounts, staged as contemporary narrative tableaux. These
// footprints do not add historical geography or relocate the 42 region anchors.
const words = (fa, en) => ({ fa, en });
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
};

export const COSMIC_MYTH_LAYOUTS = freeze({
  'alcestis-return': { position: [-110, .6, 138], footprint: [22, 16] },
  'psyche-descent': { position: [-334, 5.05, 283], footprint: [20, 14] },
  'titan-war': { position: [139, -62.6, 24], footprint: [24, 16] },
  'plato-judgment': { position: [70, 3.4, -33], footprint: [22, 18] },
});

const shot = (episodeId, id, faTitle, enTitle, fa, en, target, camera, subjectNames, localBounds) => {
  const origin = COSMIC_MYTH_LAYOUTS[episodeId].position;
  const world = point => point.map((v, i) => v + origin[i]);
  return {
    id, title: words(faTitle, enTitle), text: words(fa, en),
    camera: { target: world(target), position: world(camera) }, subjectNames,
    bounds: localBounds.map(world),
  };
};

export const COSMIC_MYTH_EPISODES = freeze([
  {
    id: 'alcestis-return', storyId: 'alcestis-return', regionId: 'threshold',
    title: words('آلکستیس؛ بازگشت از مرگ', 'Alcestis, returned from death'),
    subtitle: words('روایت اوریپید؛ کشتی کنار گور و بازگشت خاموش', 'Euripides: a struggle at the tomb and a silent return'),
    characterIds: ['alcestis', 'heracles', 'thanatos'],
    sourceIds: ['euripides-alcestis', 'apollodorus-1'],
    tradition: words('اوریپید، آلکستیس، ۸۴۳–۸۶۰ و ۱۱۴۰–۱۱۴۸', 'Euripides, Alcestis 843–860 and 1140–1148'),
    interpretation: words(
      'گور و سه پیکره، اقتباسی نمایشی از نسخهٔ اوریپیدند؛ این رخداد کنار گور و در جهان زندگان است، نه نبردی در کاخ هادس. جای این یادمان کنار آستانه، انتخاب نقشهٔ پروژه است. روایت‌های بازفرستادن به دست کوره و نبرد با هادس در کتابخانهٔ ۱.۹.۱۵ جدا می‌مانند. آلکستیس در بازگشت خاموش است؛ روایت منتظرماندن کاربر را لازم نمی‌کند.',
      'The tomb and three figures stage Euripides’s version. The struggle belongs beside a grave in the living world, not inside Hades’s palace. Placing this memorial beside the atlas threshold is project design. The return by Kore and struggle with Hades in Library 1.9.15 remain separate variants. Alcestis returns silently; the account imposes no waiting period on the visitor.'),
    shots: [
      shot('alcestis-return', 'grave', 'قرارِ کنار گور', 'Beside the tomb',
        'آلکستیس به جای آدمتوس جان می‌دهد. در روایت اوریپید، هراکلس تصمیم می‌گیرد کنار گور با مرگ روبه‌رو شود؛ این صحنه در جهان زندگان است.',
        'Alcestis dies in Admetus’s place. In Euripides, Heracles resolves to confront Death beside the tomb. This scene belongs to the world of the living.',
        [-2, 2, 0], [-13, 10, 17], ['Alcestis-tomb', 'Alcestis-Heracles', 'Alcestis-Thanatos'], [[-8.2, .1, -3.5], [9, 5, 5.5]]),
      shot('alcestis-return', 'struggle', 'کشتی با مرگ', 'Wrestling with Death',
        'هراکلس تاناتوس را در کشتی مهار می‌کند تا آلکستیس را پس بگیرد. گره‌خوردن دست‌ها و عقب‌رفتن مرگ، کنش را بدون خشونت تصویری بازمی‌گویند.',
        'Heracles restrains Thanatos to recover Alcestis. Joined arms and Death’s retreat retell the struggle without graphic violence.',
        [-1, 2.1, 1.2], [-10, 7, 13], ['Alcestis-Heracles', 'Alcestis-Thanatos'], [[-8.2, .1, -3.5], [9, 5, 5.5]]),
      shot('alcestis-return', 'return', 'بازگشتِ خاموش', 'The silent return',
        'هراکلس آلکستیس را بازمی‌آورد. او در پایان نمایش هنوز سخن نمی‌گوید؛ کناررفتن مرگ و حرکت دو پیکره به سوی روشنایی، این بازگشت را نشان می‌دهد.',
        'Heracles brings Alcestis back. She remains silent at the play’s ending. Death withdraws while the two figures move toward the open path.',
        [3, 2, 2], [3, 14, 16], ['Alcestis-returning', 'Alcestis-Heracles'], [[-8.2, .1, -3.5], [9, 5, 5.5]]),
    ],
  },
  {
    id: 'psyche-descent', storyId: 'psyche-descent', regionId: 'psyche-descent',
    title: words('پسوخه و صندوقِ بسته', 'Psyche and the sealed box'),
    subtitle: words('امانت، کنجکاوی و بیداری در رمان آپولیوس', 'An entrusted gift, curiosity and awakening in Apuleius'),
    characterIds: ['psyche', 'persephone', 'cupid'], sourceIds: ['apuleius-ass6'],
    tradition: words('روایت رومی؛ آپولیوس، دگردیسی‌ها ۶.۱۸–۲۱', 'Roman literature: Apuleius, Metamorphoses 6.18–21'),
    interpretation: words(
      'این سه پرده، مسیر بلند روایت لاتینی را در محوطه‌ای نمایشی کنار برج فشرده می‌کنند. صندوق، دو سکه و دو خوراک اشیای همین داستان‌اند؛ قانون همگانی آیین‌های یونانی یا هزینهٔ دسترسی به سایت نیستند. خم‌شدن پیکره و بسته‌شدن دوبارهٔ صندوق تعبیرِ خواب و نجات‌اند. نام پروسرپینا در متن رومی با مدخل تطبیقی پرسفونه پیوند می‌خورد.',
      'These three scenes compress the long Latin tale into a staged court beside the tower. The box, two coins and two cakes are props from this story, not universal Greek ritual or a price for access. The lowering figure and reclosed lid represent sleep and rescue. The Roman name Proserpina links to the comparative Persephone entry.'),
    shots: [
      shot('psyche-descent', 'entrusted', 'راه با یک امانت', 'An entrusted gift',
        'در رمان آپولیوس، پسوخه با راهنمایی برج سفر می‌کند. دو سکه و دو خوراک برای رفت‌وبرگشت دارد و صندوق پروسرپینا را بسته بازمی‌گرداند.',
        'In Apuleius’s novel, Psyche follows the tower’s advice. Two coins and two cakes serve the outward and return journeys; she brings back Proserpina’s closed box.',
        [-2, 2, 0], [-12, 9, 15], ['Psyche-narrative-traveller', 'Psyche-narrative-coffer', 'Psyche-narrative-provisions'], [[-7.6, .1, -3.8], [8, 5, 4.3]]),
      shot('psyche-descent', 'sleep', 'صندوقی که گشوده می‌شود', 'The opened box',
        'پسوخه در راه بازگشت صندوق را می‌گشاید. درون آن زیباییِ قابل برداشتن نیست؛ خواب مرگ‌مانند بر او می‌افتد و حرکتش فرو می‌نشیند.',
        'On the return journey Psyche opens the box. There is no beauty to take from it: a deathlike sleep overcomes her and her movement subsides.',
        [.7, 1.7, 1], [9, 7, 13], ['Psyche-narrative-traveller', 'Psyche-narrative-coffer'], [[-7.6, .1, -3.8], [8, 5, 4.3]]),
      shot('psyche-descent', 'awakening', 'کوپید و بیداری', 'Cupid and awakening',
        'کوپید خواب را به صندوق بازمی‌گرداند و پسوخه را بیدار می‌کند. بسته‌شدن درِ صندوق و برخاستن او، پایان این بخش از روایت رومی است.',
        'Cupid returns the sleep to the box and awakens Psyche. The closing lid and her rising body mark the end of this part of the Roman account.',
        [2, 2, 0], [12, 8, 14], ['Psyche-narrative-traveller', 'Psyche-Cupid-rescuer', 'Psyche-narrative-coffer'], [[-7.6, .1, -3.8], [8, 5, 4.3]]),
    ],
  },
  {
    id: 'titan-war', storyId: 'titan-war', regionId: 'titan-prison',
    title: words('جنگ نسل‌ها و دروازهٔ مفرغی', 'The war of generations and the bronze gate'),
    subtitle: words('از یاریِ صد‌دستان تا حبس تیتان‌ها', 'From the Hundred-Handers’ aid to the Titans’ confinement'),
    characterIds: ['titans', 'hecatoncheires'], sourceIds: ['hesiod-theogony', 'apollodorus-1'],
    tradition: words('هزیود، تئوگونی ۶۱۷–۷۳۵؛ کتابخانه ۱.۲.۱', 'Hesiod, Theogony 617–735; Library 1.2.1'),
    interpretation: words(
      'این یادمان متحرک روی تراسی در برابر زندان، پیشینهٔ حبس را بازمی‌گوید؛ ادعا نمی‌کند که نبرد اصلی در همین زندان رخ داده است. یک صد‌دستِ نماینده و دو تیتان، خلاصهٔ نمایشیِ دو گروه‌اند، نه فهرست همهٔ خدایان. شمار صد بازو و پنجاه سر در پیکره حفظ می‌شود. پرواز محدود سنگ‌ها، دروازه و بندها طراحی پروژه‌اند؛ جنگ کیهانی از داوری اخلاقی انسان‌ها جداست.',
      'This moving memorial on a terrace before the prison recounts the conflict preceding confinement; it does not relocate the original battle into the prison. One representative Hundred-Hander and two Titans stand for the groups, not a full roster of gods. The figure retains one hundred arms and fifty heads. Bounded stone trajectories, gate and bonds are project staging. Cosmic war remains distinct from human moral judgment.'),
    shots: [
      shot('titan-war', 'allies', 'یاریِ صد‌دستان', 'The Hundred-Handers’ aid',
        'در تئوگونی، آزادی صد‌دستان و همراهی آنان با زئوس به جنگ نیرو می‌بخشد. پیکرهٔ چنددست و پرتاب سنگ، نقش این متحدان را بازمی‌گوید.',
        'In the Theogony, the freed Hundred-Handers join Zeus’s side. The many-limbed figure and its stone volley express these allies’ part in the conflict.',
        [-3.5, 3.1, 0], [-15.5, 27.1, -12], ['Titan-war-Hundred-Hander', 'Titan-war-volley'], [[-9.8, .1, -5.5], [9.5, 8.1, 5.7]]),
      shot('titan-war', 'defeat', 'فرونشستنِ نبرد', 'The battle subsides',
        'تیتان‌های مغلوب به ژرفا رانده می‌شوند. عقب‌نشینی پیکره‌ها و فرود سنگ‌ها، گذار از نبرد به حبس را در این یادمان نمایشی نشان می‌دهد.',
        'The defeated Titans are driven into the depths. Retreating figures and settling stones carry this staged memorial from conflict toward confinement.',
        [2.5, 2.8, -1.5], [14.5, 26.8, -13.5], ['Titan-war-captive-west', 'Titan-war-captive-east', 'Titan-war-volley'], [[-9.8, .1, -5.5], [9.5, 8.1, 5.7]]),
      shot('titan-war', 'confinement', 'حبسِ قدرت‌های کیهانی', 'Cosmic powers confined',
        'بند و دروازهٔ مفرغی بسته می‌شوند. این زندانیان قدرت‌های کیهانی‌اند؛ صحنهٔ آنان با دادگاه مردگان و کیفرهای انسانی یک روایت نیست.',
        'Bonds tighten and the bronze gate closes. These prisoners are cosmic powers; their confinement is distinct from judgment and human punishments.',
        [3, 3.3, -2], [3, 30.3, -20], ['Titan-war-bronze-gates', 'Titan-war-captive-west', 'Titan-war-captive-east'], [[-9.8, .1, -5.5], [9.5, 8.1, 5.7]]),
    ],
  },
  {
    id: 'plato-judgment', storyId: 'plato-judgment', regionId: 'judgement',
    title: words('داوریِ بی‌نشانِ منزلت', 'Judgment without signs of rank'),
    subtitle: words('سه داور و دوراهیِ گرگیاس', 'The three judges and the Gorgias crossroads'),
    characterIds: ['minos', 'rhadamanthys', 'aeacus', 'shades'], sourceIds: ['plato-gorgias'],
    tradition: words('اسطورهٔ فلسفی افلاطون؛ گرگیاس ۵۲۳a–۵۲۴b', 'Plato’s philosophical myth, Gorgias 523a–524b'),
    interpretation: words(
      'سه جایگاه و دو راه، اقتباسی از اسطورهٔ گرگیاس‌اند. تاج و جامهٔ کنارگذاشته‌شده نشانه‌های تصویریِ منزلت‌اند؛ پیکرهٔ روان با سیلوئت ساده نمایش داده می‌شود. این مسیر با چرخِ ضرورت و انتخاب زندگی در جمهوری ادغام نشده است. جایگاه صحنه کنار دادگاه و حرکتِ دو روان طراحی پروژه‌اند؛ هیچ انتخاب یا رفتار کاربر قضاوت، امتیازدهی یا مانع دسترسی نمی‌شود.',
      'Three seats and two paths interpret the Gorgias myth. The set-aside crown and cloak visualize worldly rank; the soul is represented by a simple silhouette. This scene is not combined with the Republic’s spindle and choice of lives. Its position beside the court and the motion of two souls are project staging. No visitor choice or behavior is judged, scored or used to restrict access.'),
    shots: [
      shot('plato-judgment', 'rank', 'نشان‌هایی که کنار می‌مانند', 'Rank left behind',
        'در گرگیاس، لباس و ثروت و منزلت داوری را به خطا می‌بردند. روانِ مرده باید بی‌پرده دیده شود؛ تاج و جامه در کنار مسیر باقی می‌مانند.',
        'In the Gorgias, clothing, wealth and rank once misled judgment. The dead soul must be seen without disguise; crown and cloak remain beside the path.',
        [-3, 2, 2], [9, 16.2, 14], ['Judgment-rank-left-behind', 'Judgment-arriving-soul'], [[-9, .12, -5.5], [9, 5.3, 6.2]]),
      shot('plato-judgment', 'judges', 'سه داور در چمنزار', 'Three judges in the meadow',
        'ائاکوس و رادامانتوس داوری می‌کنند و مینوس در موارد دشوار حکم نهایی می‌دهد. سه پیکره در برابر روان حاضر می‌شوند؛ این تمثیل افلاطونی است.',
        'Aeacus and Rhadamanthys judge, while Minos settles difficult cases. The three figures face the soul; this is Plato’s philosophical account.',
        [0, 2.1, -1.5], [18, 17.2, -1.5], ['Judgment-Aeacus', 'Judgment-Minos', 'Judgment-Rhadamanthys', 'Judgment-arriving-soul'], [[-9, .12, -5.5], [9, 5.3, 6.2]]),
      shot('plato-judgment', 'crossroads', 'دو راه پس از داوری', 'Two paths after judgment',
        'دوراهیِ گرگیاس به جزایر نیک‌بختان و تارتاروس می‌رود. دو مسیرِ نمایشی، ساختار این روایت را نشان می‌دهند؛ کاربر در این دادگاه سنجیده نمی‌شود.',
        'The Gorgias crossroads leads toward the Isles of the Blessed and Tartarus. These staged routes show that account’s structure; the visitor is never judged.',
        [0, 2, 0], [12, 26, 12], ['Judgment-arriving-soul', 'Judgment-second-soul', 'Judgment-paths'], [[-9, .12, -5.5], [9, 5.3, 6.2]]),
    ],
  },
]);
