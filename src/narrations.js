export const NARRATIONS = Object.freeze({
  "styx": {
    "id": "styx-2026-12-02-fa",
    "regionId": "styx",
    "language": "fa",
    "date": "2026-12-02",
    "title": "استیکس؛ رودی که خدایان به آن قسم می‌خوردند",
    "durationSeconds": 91.92,
    "bytes": 1103372,
    "sha256": "61346e66562de7c5117ef2f56865fa53122003887856fd8ff7979a00b90507fe",
    "voice": "Charon",
    "model": "gemini-3.8-flash-tts",
    "file": "styx-2026-12-02.fa.mp3",
    "source": {
      "title": "تئوگونی هزیود، بندهای ۷۷۵ تا ۸۰۶",
      "url": "https://chs.harvard.edu/primary-source/hesiod-theogony-sb/",
      "passage": "775–806"
    },
    "transcript": "لبهٔ پرتگاه وایسا و به آب نگاه کن. توی روایت هِزیود، اینجا به یه رود معمولی نگاه نمی‌کنی. آبیه که حتی خدایانِ المپ هم نمی‌تونن با قسم به اسمش دروغ بگن و بی‌هزینه از کنارش رد بشن.\n\nاسم رود، اِستیکسِه. هِزیود همین اسم رو برای الهه‌ای هم به کار می‌بره که دور از بقیهٔ خدایان، میان صخره‌ها زندگی می‌کنه. توی تئوگونی، وقتی بین خدایان دعوا بالا می‌گیره و پای دروغ وسط میاد، زئوس کسی رو می‌فرسته که آب رو بیاره: ایریس، پیام‌رسان خدایان. اون از راه دور می‌رسه و از آبی که از صخرهٔ بلند پایین می‌ریزه، توی یه کوزهٔ طلایی برمی‌داره.\n\nحالا تصور کن اون کوزه رو گذاشتن جلوی یکی از خدایان. باید به همین آب قسم بخوره. اگه قسمش دروغ باشه، نمی‌میره؛ اما یک سال بی‌نفس و بی‌صدا می‌افته و از خوراک و نوشیدنی خدایان محروم می‌مونه. بعد از اون هم، نه سال از جمعشون دوره. نه توی شورا جایی داره، نه سر سفره. مجازاتش برای یه موجود جاودانه اینه که هنوز هست، ولی سال‌ها هیچ سهمی از زندگیِ بقیه نداره.\n\nتوی نقشهٔ سرزمین هادس، این بخش رو جدا از اسکلهٔ آکِرون می‌بینی. آکِرون جاییه که در این بازآفرینی، کارون با قایقش منتظره. اینجا، کنار اِستیکس، بهتره دنبال قایق نگردی. به صخره و مسیری نگاه کن که آب ازش پایین میاد. توی این روایت، چیزی که از این رود به جهان بالا می‌رسه، مسافر نیست. یه کوزهٔ آبه که قراره معلوم کنه قسمِ یه خدا چقدر وزن داره.",
    "interpretation": "پاراگراف پایانی، راهنمای بازآفرینی هنری نقشهٔ HadesRealm است؛ جغرافیای قطعی منابع باستانی نیست."
  }
});
export function renderNarration(record,prefix,language="fa"){if(!record)return "";const e=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));const label=language==="en"?"Persian audio narration":"روایت صوتی فارسی";const textLabel=language==="en"?"Transcript (Persian)":"متن همراه";return '<section class="region-narration" lang="fa" dir="rtl" style="margin:12px 0;min-width:0"><h4 style="margin:0 0 6px">'+e(label)+' · <bdi>'+e(formatNarrationDuration(record.durationSeconds))+'</bdi></h4><p style="margin:0 0 8px">'+e(record.title)+'</p><audio controls preload="none" style="display:block;width:100%;max-width:100%" aria-label="'+e(record.title)+'" src="'+e(prefix+record.file)+'"></audio><details style="margin-top:8px"><summary>'+e(textLabel)+'</summary>'+record.transcript.split("\n\n").map(p=>'<p>'+e(p)+'</p>').join("")+'<p><small>'+e(record.interpretation)+'</small></p><p><a href="'+e(record.source.url)+'" target="_blank" rel="noopener noreferrer">'+e(record.source.title)+'</a></p></details><p><a href="'+e(prefix+record.file)+'" download>'+e(language==="en"?"Download MP3":"دریافت MP3")+'</a></p></section>'}

export function formatNarrationDuration(seconds) {
  const rounded = Math.round(seconds);
  return Math.floor(rounded / 60) + ':' + String(rounded % 60).padStart(2, '0');
}
