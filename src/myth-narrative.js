// Authored performance timing, not an ancient chronology. The host supplies
// elapsed seconds; this module has no timer, camera, DOM or storage state.
import { EXPANDED_MYTH_NARRATIVES } from './expanded-myth-narratives.js';
const words = (fa, en) => ({ fa, en });
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
};
function narrative(id, entries, shotCues) {
  let start = 0;
  const beats = entries.map(([id, duration, fa, en, faText, enText, cue = .62], index) => {
    const beat = { id, index, start, duration, end: start + duration,
      title: words(fa, en), text: words(faText, enText), seekTime: start + duration * cue };
    start = beat.end; return beat;
  });
  return { id, duration: start, beats, shotCues };
}

export const MYTH_NARRATIVES = freeze({
  ...EXPANDED_MYTH_NARRATIVES,
  plouton: narrative('plouton', [
    ['court', 4, 'دو جایگاهِ هم‌وزن', 'Two equal seats', 'دو فرمانروا مکث می‌کنند؛ نگاه‌ها، جایگاه مشترکشان را روشن می‌کند.', 'The sovereigns settle; their eyelines establish the shared court.'],
    ['wealth', 6, 'فراوانیِ برخاسته از زمین', 'The earth’s abundance', 'هادس شاخِ فراوانی را پیش می‌آورد و به میوه و خوشه نگاه می‌کند.', 'Hades presents the cornucopia and looks toward its fruit and grain.'],
    ['queen', 6, 'اشارهٔ ملکه', 'The queen’s gesture', 'پرسفونه خوشه را بالا می‌آورد؛ انار در دست دیگرش باقی می‌ماند.', 'Persephone raises the grain; the pomegranate stays in her other hand.'],
    ['acknowledge', 4, 'نگاه به بارگاه', 'Attention to the court', 'نگاه و دستِ دو فرمانروا رو به فضای بارگاه باز می‌شود.', 'Both figures turn their attention and gestures toward the court.'],
    ['rest', 4, 'بازگشت به وقارِ آغاز', 'Returning to stillness', 'دست‌ها آرام پایین می‌آیند و این حرکتِ نمایشی از نو آماده می‌شود.', 'Their hands settle, preparing the staged gesture to repeat.'],
  ], [0, 7, 14]),
  persephone: narrative('persephone', [
    ['barren', 6, 'زمین از رویش می‌ایستد', 'Growth is withheld', 'پرسفونه مکث می‌کند؛ برگ‌ها و خوشه‌ها در تعبیرِ نمایشیِ قحطی فرو می‌افتند.', 'She pauses while leaves and grain lower in this staging of the barren earth.'],
    ['seed', 6, 'دانهٔ انار', 'The pomegranate seed', 'دانه به لب می‌رسد؛ انار، پیوندِ پرسفونه با جهان زیرین را نشان می‌دهد.', 'The seed reaches her lips; the pomegranate marks her bond below.'],
    ['waiting', 4, 'مکث در زمینِ بی‌رویش', 'A hold in the barren garden', 'شاخه‌ها خالی می‌مانند؛ نگاهِ پرسفونه به راهِ بازگشت می‌رود.', 'The branches stay bare; Persephone looks toward the return passage.'],
    ['return', 8, 'حرکت به سوی گذرگاه', 'Moving toward the passage', 'پرسفونه از کنارِ محراب می‌گذرد و به سوی درگاه قدم برمی‌دارد.', 'Persephone walks around the altar toward the passage.'],
    ['growth', 5, 'رویش دوباره', 'Growth returns', 'با رسیدن به سوی گذرگاه، برگ‌ها باز می‌شوند و خوشه‌ها سر بلند می‌کنند.', 'As she reaches the passage, the leaves open and the grain rises.'],
    ['reset', 3, 'آغازِ دوبارهٔ نمایش', 'The scene begins again', 'یک گذار کوتاه، این اقتباسِ نمایشی را برای تماشای دوباره آماده می‌کند.', 'A brief transition prepares this staged interpretation to repeat.', .15],
  ], [8.8, 3.8, 16.05]),
  orpheus: narrative('orpheus', [
    ['music', 5, 'درخواست با موسیقی', 'A plea through music', 'اورفئوس ساز می‌زند؛ اورودیکه در پشتِ او، در همان راه دیده می‌شود.', 'Orpheus plays; Eurydice is visible behind him on the same path.'],
    ['ascent', 10, 'راه‌رفتن بدون نگاهِ پشت سر', 'Walking without looking back', 'اورفئوس پیش می‌رود؛ اورودیکه با فاصله دنبالش می‌آید.', 'Orpheus leads; Eurydice follows at a distance.'],
    ['hesitate', 3, 'مکث پیش از رسیدن', 'A pause before arrival', 'قدم‌ها می‌ایستند؛ اورفئوس هنوز به پایانِ راه نرسیده است.', 'The steps stop before Orpheus has reached the end of the path.'],
    ['look', 2.5, 'نگاهِ آخر', 'The backward glance', 'سر و سپس بالاتنهٔ اورفئوس به سوی اورودیکه برمی‌گردد.', 'His head and then his body turn toward Eurydice.'],
    ['loss', 5, 'فاصله‌ای که خالی می‌شود', 'The distance becomes empty', 'دست‌ها به سوی هم می‌روند؛ اورودیکه محو می‌شود و فاصله باقی می‌ماند.', 'Their hands reach toward one another; Eurydice fades, leaving the gap.'],
    ['silence', 3.5, 'دستِ بی‌پاسخ', 'The unanswered hand', 'اورفئوس رو به جای خالیِ اورودیکه مکث می‌کند.', 'Orpheus holds his gesture toward the place where Eurydice stood.'],
    ['reset', 3, 'آغازِ دوبارهٔ نمایش', 'The scene begins again', 'این گذار، بازپخشِ صحنه است؛ نگاهِ دوربین سرنوشتِ روایت را عوض نمی‌کند.', 'This transition replays the scene; the camera does not determine its outcome.', .15],
  ], [2, 10, 22]),
  sisyphus: narrative('sisyphus', [
    ['brace', 3, 'قرارگرفتن پشتِ سنگ', 'Bracing behind the stone', 'سیزیف پاها را محکم می‌کند و هر دو دست را بر سنگ می‌گذارد.', 'Sisyphus plants his feet and places both hands on the stone.'],
    ['push', 12, 'فشار و صعود', 'Pushing uphill', 'بدن رو به شیب خم می‌شود؛ دست‌ها با سنگ بالا می‌روند.', 'His body leans into the slope; his hands travel with the rising stone.'],
    ['crest', 3, 'مکث نزدیکِ قله', 'A hold near the summit', 'سنگ به بالای مسیر نزدیک می‌شود و زیر فشارِ دست‌ها مکث می‌کند.', 'The stone approaches the top and holds beneath his hands.'],
    ['release', 1.6, 'رهاشدنِ سنگ', 'The stone breaks away', 'سنگ برمی‌گردد؛ سیزیف دست‌ها را جدا می‌کند و از مسیرِ آن کنار می‌رود.', 'The stone reverses; Sisyphus releases it and steps clear.'],
    ['fall', 3.4, 'بازغلتیدن', 'Rolling back', 'سنگ سریع‌تر پایین می‌رود؛ سیزیف از کنارِ مسیر نگاهش می‌کند.', 'The stone rolls down faster while Sisyphus watches from beside its path.'],
    ['descent', 5, 'پایین‌آمدن و بازگشت', 'Descending to begin again', 'سیزیف در کنارِ سنگراه پایین می‌آید و دوباره پشتِ سنگ قرار می‌گیرد.', 'Sisyphus walks down beside the stone’s path and returns behind it.'],
  ], [1.8, 16.5, 25.5]),
  tantalus: narrative('tantalus', [
    ['abundance', 1.5, 'آب و میوه در نزدیکی', 'Water and fruit nearby', 'تانتالوس میان آب می‌ایستد و به میوهٔ نزدیک نگاه می‌کند.', 'Tantalus stands in the water and notices the nearby fruit.'],
    ['drink', 3.5, 'خم‌شدن برای نوشیدن', 'Bending to drink', 'دست و صورت پایین می‌روند؛ آب پس از نزدیک‌شدن او فرو می‌نشیند.', 'His hands and face lower; the water sinks after he approaches it.'],
    ['water-loss', 2, 'کفِ خشک زیرِ دست', 'Dry ground beneath the hand', 'آب از زیرِ دست ناپدید می‌شود و او خمیده مکث می‌کند.', 'The water disappears beneath his hands; he holds the empty reach.'],
    ['recover', 2, 'نگاه به شاخه', 'Looking toward the branch', 'تانتالوس راست می‌شود و نگاهش را از آب به میوه می‌برد.', 'He straightens and shifts his attention from water to fruit.'],
    ['fruit', 2.5, 'دست‌بردن به میوه', 'Reaching for fruit', 'دست به سوی میوه بالا می‌رود؛ شاخه هنوز نزدیک است.', 'His hand rises toward the fruit while the branch is still close.'],
    ['branch-loss', 3, 'شاخه دور می‌شود', 'The branch withdraws', 'شاخه پس از دست‌درازکردن بالا می‌رود و میوه از دسترس بیرون می‌ماند.', 'The branch rises after his reach, carrying the fruit beyond his hand.'],
    ['release', 3, 'پایین‌آمدنِ دستِ خالی', 'The empty hand lowers', 'دستِ خالی آرام پایین می‌آید؛ شاخه هنوز بالاست.', 'His empty hand lowers while the branch remains high.'],
    ['reset', 2.5, 'نزدیکیِ دوباره', 'Abundance draws close again', 'آب و شاخه به جای آغاز برمی‌گردند تا همان فاصله دوباره تکرار شود.', 'The water and branch return to their starting positions; the distance repeats.'],
  ], [0, 5.8, 12.8]),
  ixion: narrative('ixion', [
    ['bound', 8, 'پیکرِ بسته به چرخ', 'Bound to the wheel', 'بندها همراهِ مچ‌ها و پاها می‌چرخند؛ محور در جای خود ثابت است.', 'The bindings rotate with wrists and feet; the axle stays fixed.'],
    ['turn', 8, 'ادامهٔ چرخش', 'The turn continues', 'پیکره و پره‌ها یک مجموعه‌اند؛ ستون‌های ثابت، جهت حرکت را روشن می‌کنند.', 'Figure and spokes turn together against the stationary pillars.'],
    ['inverted', 8, 'پیکره در نیمهٔ دیگرِ دور', 'The figure across the turn', 'چرخ از نیمهٔ دیگرِ دور می‌گذرد و اتصالِ پیکره به آن باقی می‌ماند.', 'The wheel crosses the other half of its turn with the figure still attached.'],
    ['return', 8, 'دورِ پیوسته', 'The continuous circuit', 'یک دور کامل می‌شود و بی‌پرش به دورِ بعد می‌رسد.', 'One revolution joins the next without a jump.'],
  ], [0, 8, 16]),
});

export const mythNarrative = id => Object.hasOwn(MYTH_NARRATIVES,id) ? MYTH_NARRATIVES[id] : null;
export function sampleMythNarrative(id, elapsed = 0) {
  const story = mythNarrative(id); if (!story) return null;
  const safeTime = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  const time = safeTime % story.duration, cycle = Math.floor(safeTime / story.duration);
  const beat = story.beats.find(item => time < item.end) || story.beats.at(-1);
  return { id, time, duration: story.duration, progress: time / story.duration,
    cycle, beatIndex: beat.index, beatId: beat.id, beatProgress: (time - beat.start) / beat.duration, beat };
}
export function mythBeatTime(id, indexOrId) {
  const story = mythNarrative(id); if (!story) return null;
  const beat = typeof indexOrId === 'string' ? story.beats.find(item => item.id === indexOrId)
    : Number.isInteger(indexOrId) ? story.beats[indexOrId] : null;
  return beat?.seekTime ?? null;
}
export const narrativeEase = value => {
  const t = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return t * t * (3 - 2 * t);
};
