# بررسی و شواهد انتشار HadesRealm

## نسخهٔ ۴٫۸ — نامزدِ طبقات، گذرگاه‌ها و لحظه‌های روایت

در ۱ دسامبر ۲۰۲۶، اجرای کامل محلی **۲۱۵ آزمون، ۲۱۵ موفق، صفر ناموفق** در حدود ۳۴٫۲ ثانیه داشت. ساختِ Vite 8.4.0 نیز موفق شد؛ دانشنامه از ۴۲ مکان، ۴۰ شخصیت/گروه، ۱۰ روایت، ۵۶ مدخل منبع در ۵۲ نشانی و **هشت دفتر پژوهش فارسی** تولید شد. فایل‌های تولیدیِ دانشنامه از اسکریپت ساخته شدند.

آزمون‌های تازه، پنج مسیرِ دارای کف واقعی، دو دهانهٔ سطحی، سقفِ توخالیِ چهار غار، ۱۳۰ پلهٔ باقی‌ماندهٔ تارتاروس، برگشت بدون جابه‌جایی فیزیکی، فیلترِ طبقات و ۳۶ لحظهٔ روایی را بررسی می‌کنند. ۳۰ جابه‌جاییِ مرتب بین شش دوربین ژرفا با سطح و دیوار واقعی سنجیده شدند؛ فقط چهار حرکتِ برخوردکننده به مسیرِ امن ارتقا یافتند. آزمون‌های روایت، تماسِ دست/سنگ و پا/شیب، نبودِ نفوذِ بدن سیزیف در چرخهٔ کامل، نگاه پیش از فقدان، دانه و لب‌ها، دورشدن آب/میوه و اتصال‌های چرخ را نیز پوشش می‌دهند.

پیش‌نمایش زندهٔ SVG، برش و فضای سرپوشیدهٔ تاینارون را نشان داد. همین بررسی، پس‌زمینهٔ پیش‌فرض نامناسب دکمه‌های تازه و ناخواناییِ نسبیِ اختلاف تراز را آشکار کرد؛ دکمه‌ها و برچسب‌های دو سر مسیر اصلاح شدند. بازبینیِ کد نیز گم‌شدن فوکوس پس از بازسازی کنترل‌ها و باقی‌ماندن فیلترِ طبقه در جست‌وجوی تازه را یافت؛ هر سه مسیر بازتولید به آزمون مرورگر افزوده شدند.

**در لحظهٔ ثبت این نامزد، بررسیِ کاملِ مرورگر و انتشار هنوز انجام نشده‌اند.** برنامهٔ QA، حفظ ۱۱۰ تصویر قبلی به‌علاوهٔ ۱۵ نمای گذرگاه و هشت لحظهٔ روایت، در مجموع ۱۳۳ تصویر برای هر رندر است. نتیجهٔ واقعی و شناسه‌های انتشار باید پس از اتمامِ دروازه‌ها ثبت شوند؛ این تعدادِ برنامه‌ریزی‌شده، ادعای مشاهدهٔ تصویر نیست.

### بازبینی نامزد نخست و اصلاح‌های پیدا‌شده

نامزد `77653031b96aefeced0789f36b39091f0b234bc9` در [آزمون و ساخت 46661705138](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46661705138) با همان ۲۱۵ آزمون موفق شد. هر ۲۵ فایلِ artifact ساخت با خروجی محلی تطابق بایتی داشتند؛ SHA-256 بستهٔ آن `99f849214c8ad0af9e06398aaa4859a6ef30819d21721401d46727019c270779` است. هر دو اجرای [مرورگر 46661704525](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46661704525) پس از ۱۱۰ تصویر حفظ‌شده و سه نمای تاینارون، در آزمونِ پنهان‌شدن واقعیِ زبانه متوقف شدند. گزارش‌ها خطای برنامه در مرورگر نداشتند؛ شبیه‌سازیِ فوکوس در محیط معمول Playwright مانعِ ورود واقعیِ سند به وضعیت hidden می‌شد. این اجراها موفق یا کامل محسوب نمی‌شوند.

۱۱۰ تصویر حفظ‌شده و سه نمای تاینارون در هر دو رندر واقعاً مرور شدند. تصویر اصلیِ اورفئوس، دفن‌شدنِ بدن در دامنهٔ الیزیوم را نشان داد؛ پرتو به mesh واقعیِ زمین این برخورد را بازتولید کرد. کفِ صحنه و مختصاتِ بازیگران ثابت مانده‌اند و همان قسمتِ زمین با دیواره‌های نگه‌دارنده به زیرِ سکو بریده شده است. بررسیِ بیش از ۸۰۰ نقطه در عرضِ کاملِ راه مجاور نیز ۷۶ برخوردِ واقعیِ دامنه و جاده را آشکار کرد؛ اصلاح به سطحِ موجودِ راه محدود است و دیواره‌ای در محل اتصالِ برش‌ها باقی نمی‌ماند. mesh زمین با ۴۵۸ مثلث افزوده، ۱۷٬۱۴۶ مثلث دارد؛ سطحِ راه و ارتفاعِ زمینِ بیرون از برش ثابت‌اند.

دو قاب‌بندیِ تازه برای اورفئوس و سیزیف، محدودهٔ کلِ حرکت بازیگرها و سنگ را در فضای باقی‌مانده میان کنترل‌های واقعاً اندازه‌گیری‌شده قرار می‌دهند. جهت سه دوربینِ دسکتاپ، زمان داستان و قاب‌بندی پیشینِ پرسفونه حفظ شده‌اند. آزمونِ بازتولید، ۹ نمونهٔ پوشیدگیِ حرکت با رابطِ قبلی را پیدا می‌کند؛ چرخه‌های کاملِ ۳۲ و ۲۸ ثانیه‌ای، همهٔ نقاطِ تغییرِ لحظه، سه دوربین و نمونه‌های فارسی/انگلیسی در اندازه‌های ۱۲۸۰، ۳۹۰ و ۳۲۰ پیکسل بررسی می‌شوند. نمونه‌های اندازه‌گیری‌شده و تقریب‌های محافظه‌کارانهٔ موبایل در آزمون صریحاً جدا هستند.

بررسیِ خطوط دید، ۲٬۳۹۹ mesh واقعیِ جهان، هر نه ماژول ناحیه‌ای و جمعیتِ ۴۸۰۰تایی را مصرف می‌کند. دوربینِ دورترِ سیزیف در صفحهٔ ۳۲۰پیکسلی مانعِ هندسی ندارد. در اورفئوس، ستونِ جلویی سر و کمرِ اورودیکه را در بخشی از حرکت می‌پوشاند؛ هر دو ستون با همان ابعاد، از X محلیِ ۱۴± به ۱۶± و درونِ سکوی ۳۳واحدی منتقل شدند. آزمون، مثلث‌های خودِ ستون‌ها را برای بازتولیدِ حالت قبلی جابه‌جا می‌کند و سپس بیش از ۴۰۰۰ پرتو را از دوربین‌های تازه و قبلی در لحظه‌های اصلی و میانیِ هر دو روایت می‌سنجد. برنامهٔ تصویریِ نامزد بعد، ۱۶ تصویرِ جدا از همین دوربین‌ها در زبان دوم و صفحهٔ کوچک اضافه می‌کند: **هدفِ این اجرا ۱۴۹ تصویر برای هر رندر است**؛ موفقیت و بازبینیِ واقعیِ آن هنوز باید ثبت شود.

در تصویر WebGL، کف و مشعلِ غار خوانا بودند ولی دیوار و طاق بیش از حد تاریک دیده می‌شدند. نورِ پُرکنندهٔ ثابت فقط هنگامِ حضور در چهار فضای سرپوشیده روشن می‌شود؛ سطح، برش، جهان اصلی و پلکانِ روباز تارتاروس همان نورپردازی قبلی را دارند. آزمونِ چرخهٔ عمر نیز اکنون از زبانه‌های واقعیِ Chromium و رویدادهای trustedِ visibilitychange استفاده می‌کند و جداگانه حفظ مکث دستی، توقفِ مسیرِ درحال‌حرکت و ادامهٔ آن پس از بازگشت را می‌سنجد. نتیجهٔ اجرای این اصلاح‌ها باید در نامزد بعد ثبت شود.

پس از اصلاحِ ستون و افزودنِ آزمونِ جهانِ کامل، اجرای محلیِ نهایی **۲۲۴ آزمون موفق، صفر شکست** در حدود ۳۵٫۷ ثانیه داشت. ساختِ تولیدی و بازسازیِ دانشنامه نیز موفق شدند. این نتیجه، شاملِ بررسیِ تازهٔ مرورگر یا انتشار نیست؛ تصاویرِ ۱۴۹تاییِ هر رندر و نسخهٔ زنده هنوز دروازه‌های باقی‌مانده‌اند.

### اجرای کاملِ گذرگاه‌ها و روایت‌ها، پیش از اصلاحِ سایهٔ دیوار

نامزد `2466777ce71f75e88385be5f4d923d1d9b9ed1fb` در [آزمون و ساخت 46669530221](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46669530221) با ۲۲۴ آزمون موفق شد. هر ۲۵ فایلِ خروجی با build محلی تطابق بایتی داشتند. در [اجرای مرورگر 46669530934](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46669530934)، فرمانِ دریافت اطلاعاتِ راه‌اندازیِ Chromium به‌دلیل نبودِ گزینهٔ لازم `--enable-automation` متوقف شد؛ این شکست پیش از آزمونِ چرخهٔ عمر بود. گزینه فقط به مرورگرِ موقتِ آزمون اضافه شد.

نامزد `c70cd2c035c688ce321b2a87e54714cf4e114af2` در [آزمون و ساخت 46671045225](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46671045225) با **۲۲۴ آزمون موفق** شد؛ هر ۲۵ فایلِ برنامه با نامزد پیشین یکسان‌اند. هر دو اجرای [مرورگر 46671045257](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46671045257) نیز موفق شدند: **۱۴۹ تصویر در هر رندر، مجموعاً ۲۹۸ تصویر**. هر مجموعه شامل ۱۱۰ تصویر حفظ‌شده، ۱۵ نمای گذرگاه، هشت لحظهٔ داستان و ۱۶ قابِ اورفئوس/سیزیف در زبان و اندازه‌های متفاوت است. وضعیت واقعیِ hidden و رویدادهای trustedِ پنهان/آشکار در Chromium 159.0.8154.6 ثبت شدند؛ مکثِ دستی حفظ شد، مسیرِ درحال‌حرکت در زبانهٔ پنهان پیش نرفت و پس از بازگشت ادامه یافت. همهٔ پنج گذرگاه و ۳۶ لحظهٔ شش داستان بررسی شدند.

بازبینیِ قاب‌های تازهٔ دسکتاپ، پوشیدگیِ شخصیت‌ها یا کنترل‌ها را نشان نداد، اما نوارهای کاذبِ سایه روی دیوارِ آشکارشدهٔ پشتِ اورفئوس دیده شد. هفت نمونهٔ واقعیِ تصویر به همان دیوارِ Z برابر ۸۴٫۷− با نرمالِ رو به ۱− در Z برخورد می‌کنند؛ سمتِ بازِ حیاط در جهتِ مثبت Z است. هر ۴۴ وجهِ دیوارِ حیاط جهتِ معکوس دارند و نمونه‌ها سطحِ هم‌مکانِ تکراری نشان نمی‌دهند. این ایرادِ بصری مانعِ انتشارِ همین نامزد شد؛ اصلاحِ محدودِ جهتِ وجه‌ها و بررسیِ دوبارهٔ سایه در مرحلهٔ بعد ثبت می‌شود.

هر ۲۹۸ تصویر این نامزد پوششِ بازبینیِ واقعی دارند: تصاویرِ تغییرکرده و تازه دیده شدند و تصویرهای بایت‌به‌بایت یکسان به بازبینیِ ثبت‌شدهٔ پیشین متصل‌اند. در WebGL، ۱۶ قابِ تازه و دو تصویرِ تغییرکردهٔ اطلس در اندازهٔ اصلی باز شدند؛ ۱۵ نمای گذرگاه و هشت لحظهٔ روایت نیز مرور شدند. در SVG، هر ۳۶ تصویر تازه و شش تصویرِ تغییرکرده در مقیاس اصلی دیده شدند. شش قابِ ۳۲۰×۵۶۸، شخصیت و سنگ را بیرون از پنل نگه می‌دارند؛ عنوان و متنِ لحظه، زبان و نمای منتخب با وضعیتِ ثبت‌شده سازگارند. مجموعهٔ تازه ایراد دیگری در کف/سقفِ گذرگاه، پلکان، برچسبِ ارتفاع، اطلس یا روایت نشان نداد. این نتیجه، وجودِ مسئلهٔ سایهٔ دیوارِ فوق را نفی نمی‌کند.

اصلاحِ بعدی فقط ترتیبِ رأس‌های **۱۸۰ مثلثِ دیوارِ تازه** را برمی‌گرداند: ۴۴ وجهِ حیاط و ۱۳۶ وجهِ کنار راه. ۱۶٬۹۶۶ مثلث دیگر بایت‌به‌بایت ثابت‌اند؛ تعداد و مجموعهٔ همهٔ رأس‌ها، مواد، نور، دوربین و حرکت‌ها عوض نمی‌شوند. دو آزمونِ تازه، جهتِ تمامِ وجه‌های واقعی و همان پیکسلِ تصویر را می‌سنجند و حالتِ قبلیِ ورودِ نمونهٔ سایه به داخلِ زمین را بازتولید می‌کنند. این اصلاح در آزمونِ متمرکز موفق است؛ تأییدِ تصویریِ GPU باید با نامزدِ بعد ثبت شود.

اجرای کاملِ این اصلاح در محیط محلی **۲۲۶ آزمون موفق، صفر شکست** در حدود ۳۴٫۹ ثانیه داشت؛ ساختِ تولیدی و بازسازیِ دانشنامه نیز موفق شدند. نورپردازی و جنسِ سطح‌ها در این نامزد تغییر نکرده‌اند. دروازهٔ باقی‌مانده، بازبینیِ تصویریِ جهتِ اصلاح‌شده و سپس انتشارِ همان نسخهٔ آزموده‌شده است.

## انتشار تأییدشدهٔ ۴٫۷ — سابقه

تاریخ ثبت: **۱ دسامبر ۲۰۲۶ / ۱۰ آذر ۱۴۰۵**. این بخش، پیاده‌سازی، آزمون‌ها، بازبینی تصاویر، ادغام و انتشارِ اطلس کامل و اصلاح جغرافیا را ثبت می‌کند. **نسخهٔ ۴٫۷ پس از ۱۹۰ آزمون موفق، اجرای WebGL و SVG، بررسی واقعیِ تصاویر و تأیید مستقلِ فایل‌ها و رابطِ سایت عمومی منتشر شده است.** نتیجه‌های کامل نسخهٔ ۴٫۶ در بخش تاریخیِ بعدی حفظ شده‌اند و شواهد مستقلِ این انتشار در همین بخش آمده‌اند.

## دامنهٔ پیاده‌سازی

اطلس کامل با دکمه و کلید G باز می‌شود و بزرگ‌نمایی، جابه‌جایی با کشیدن و زومِ دو انگشتی دارد. فهرستِ هر ۴۲ مکان، جست‌وجوی فارسی و انگلیسی همراه نام‌های جایگزین و یکسان‌سازی «ی/ي» و «ک/ك»، فیلترِ نوع مکان، لایه‌های آب و راه و ارتفاع و نشانِ موقعیت دوربین پیاده شده‌اند. پنج مسیرِ فصل‌ها، ترتیب و شمارهٔ ایستگاه‌های خود را حفظ می‌کنند. انتخابِ مکان در نقشه یا فهرست ابتدا پیش‌نمایش می‌دهد؛ سفرِ دوربین و بازکردنِ روایت و منابع، دو عمل صریح و مستقل‌اند. پیش‌نمایش به‌تنهایی بازدید یا مطالعه ثبت نمی‌کند.

این گسترش، تعداد محیط‌ها یا محتوای پژوهشی را عوض نمی‌کند: **۴۲ مکان و مرکز مستقل، ۴۰ شخصیت یا گروه، ۱۰ روایت، ۵۶ مدخل منبع در ۵۲ نشانی**؛ **۱۱۱ نمای ناحیه‌ای** و شش صحنهٔ افسانه‌ای با هجده نمای جدا. ۳۵ مقصد و نشانی آن‌ها، ۴۸۰۰ جایگاه جمعیت محیطی، دوازده روانِ رود، نگاشت ۱ تا ۹، مقیاس انسانیِ ۱٫۷ و گسترهٔ ۱۰۶۰ در ۸۷۰ واحد حفظ می‌شوند. نشان اصلی، قلم و آرشیو Village v2 تغییر نکرده‌اند.

## خطاهای بازتولیدشده و آزمون متمرکز

پرتوافکنی روی کفِ واقعیِ چهار ماژولِ محیطی، فرورفتن بخشی از راه در ۱۷ مسیر را بازتولید کرد: ۱۲ ورودیِ فاز پنجم، راه‌های شب، آبِ یاد، دروازه‌های خورشید و دشت‌های سوگ و اتصالِ شمالی. نمونهٔ منویتس تا حدود ۲٫۸۵ واحد و نمونهٔ ایستگاه بین‌راهی ۱٫۸۲ واحد زیر کف قرار می‌گرفت. پس از اصلاحِ ارتفاع، آزمونِ مرکز و دو لبه در تمام عرض راه‌ها، **صفر مسیرِ دارای این خطا** گزارش می‌کند. شکل افقی، عرض و نقطه‌های پیوند و ورودِ هر ۴۰ اتصال ثابت است؛ سه نقطهٔ هم‌خطِ کنترل ارتفاع، چهار مثلث به سطح راه اضافه می‌کنند.

آزمونِ مستقلِ SVG نشان داد شانهٔ راه با ترتیبِ رسمِ صفر، وجهِ زیرِ کف را روی سطحِ قابل مشاهده می‌کشید. در چراگاه منویتس، پرتو به کفِ تراز ۷٫۰۵ می‌رسید ولی پروژکتور شانهٔ راه را روی آن می‌کشید. ترتیب شانه اکنون زیرِ کفِ ناحیه و بالای پستی‌وبلندیِ پایه قرار دارد؛ همان آزمونِ بازتولیدشده پس از اصلاح عبور می‌کند. ابعادِ راه و پل برای رفع این خطا تغییر نکرده‌اند.

مرز آکروسیا از دادهٔ مشترکِ موجود می‌آید؛ مرز دریاچهٔ آورنوس، ساحل تاینارون و آبِ جزایر نیز از هندسهٔ دقیقِ قبلی استخراج و میان مدل و اطلس مشترک شده است. آزمونِ رأس‌های آب، تطابق با مثلث‌های واقعیِ مدل را بررسی می‌کند. شیبِ آورنوس قبلاً از تقریب ۳۲‌رأسی استفاده می‌کرد؛ اکنون همان مرزِ ۴۰‌رأسیِ کفِ واقعی و زبانهٔ ورودیِ آن را مصرف می‌کند. تعداد و ابعادِ رأس‌های آبِ بومی حفظ شده‌اند.

آزمون‌های متمرکزِ راه، ترتیبِ SVG، مرزهای آب، جغرافیا، گسترش فاز پنجم و محیط‌های مرزی و جزایر عبور کرده‌اند. این نتایج به‌تنهایی تأییدِ مرورگر یا انتشار نیستند؛ شواهد اجرای واقعی و سایت عمومی در بخش‌های بعد آمده‌اند. آزمون کاملِ نامزد نسخه، **۱۹۰ آزمون موفق و صفر شکست** داشت. ساخت تولیدی با `npm run build` و بازسازیِ دانشنامه نیز موفق بود؛ ۴۲ مکان، ۴۰ شخصیت یا گروه، ۱۰ روایت، ۵۶ منبع و هفت دفتر پژوهش حفظ شده‌اند.

## بررسی مرورگر و یافته‌های تکمیلی

نامزد نخست `4d02c4609c06e968b723088032eb4381c0aa08f0` پس از ثبت نماهای محیط، در هر دو مرورگر خطای خروج فوکوس از انتهای کنترل‌های اطلس داشت. چرخهٔ صریح Tab و Shift+Tab اصلاح شد. نامزد `b4140cc87f0310ba07b37b58834043451d1eff7d` در [بررسی کد 46602370457](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46602370457) و هر دو اجرای [مرورگر 46602370570](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46602370570) موفق بود: ۹۷ تصویر محیط و پنج تصویر اطلس در هر رندر، همراه با آزمون فوکوس، جست‌وجو، فیلترها، انتخاب نشانه‌های نزدیک، مسیر، لایه‌ها، زوم و جابه‌جایی، جدایی وضعیت سفر و مطالعه و چهار اندازهٔ کوتاه یا باریکِ نمایشگر.

بازبینی واقعیِ تصاویر، پیش از انتشار چند ایراد تکمیلی را آشکار کرد. جهت همهٔ ۱۶٬۶۸۸ مثلثِ شیب و ۳٬۸۱۸ مثلث از ۳٬۸۲۲ مثلث راه رو به پایین بود؛ جهت سطح‌های باز اصلاح شد و مجموعهٔ رئوس، تعداد مثلث‌ها و وجه‌های عمودی ثابت ماند. پرتوافکنیِ قاب‌های اورفئوس و سیزیف تأیید کرد سطح راه‌راهِ دیده‌شده همان mesh اصلاح‌شدهٔ زمین است؛ تصاویرِ نامزد `9f253e2` کاهشِ روشنِ خطوط پررنگِ همین شیب‌ها را تأیید کردند؛ خطوط ریزِ کفِ بومیِ بندر، باغ و لته همچنان باقی بودند و جداگانه بررسی شدند.

در SVG، کف محوطهٔ تیرسیاس روی پله می‌افتاد. پشتِ کاملاً مدفونِ دو پله کوتاه و ترتیب کف و پله اصلاح شد؛ سطح‌های بیرونی و تعداد مثلث‌ها حفظ شدند. آزمونِ هر سه نما در سه اندازه، از ۴۴۶ نمونهٔ اشتباه در ۱۲۱۵ نمونه به صفر رسید. در تاینارون نیز وجه پشتیِ سقف بسته و سطح پنهانِ تیر و سرستون روی شیب سقف رسم می‌شدند. حذف وجه پشتی در SVG و ترتیب محلیِ همین تکیه‌گاه‌ها، آزمونِ سقف و لبهٔ تیر را عبور داد؛ هندسه و رنگ‌ها ثابت‌اند.

برچسب‌های نمای کلی نیز با اندازهٔ واقعیِ متن و آیکون بررسی می‌شوند؛ برچسبِ انتخاب‌شده و ۹ مقصدِ اصلی اولویت دارند، برچسب‌های متداخل نمایش داده نمی‌شوند و همهٔ ۴۲ مقصد در اطلس باقی می‌مانند. کف صحنه‌های بارگاه و پرسفونه نیز با لایه‌های جداگانهٔ SVG اصلاح شد؛ گروه‌بندیِ هندسه ترتیب این لایه‌ها را حفظ می‌کند. فقط پایینِ مدفونِ سکوی بارگاه، دو پایهٔ تخت و دو پلهٔ پایینی کوتاه شده است؛ سطح بیرونی و ۹۶۹۴ مثلث باقی‌اند. آزمونِ هر سه نما در سه اندازه، همراه ۱۸۳۶ نمونه از معماریِ جلوییِ کاخ، دیگر نمونهٔ نادرست ندارد. همین آزمون پیش از اصلاح، ۸۶۲ نمونهٔ نادرست در پرسفونه و ۱۲۴۷ نمونه در بارگاه داشت. نامزد `9f253e217c2528fd1f0815bbb8bd663832692902` در [بررسی کد 46607673511](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46607673511) با ۱۸۵ آزمون و ساخت موفق و در هر دو اجرای [مرورگر 46607673538](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46607673538) موفق بود: **۱۰۱ تصویر محیط و پنج تصویر اطلس، در مجموع ۱۰۶ تصویر برای هر رندر**. بازبینی واقعیِ این تصاویر، رفع خطاهای پله و سقف و کفِ دو روایت، پیوستگیِ راه‌ها و خواناییِ اطلس را تأیید کرد. همان بازبینی، خطوط ریزِ سایه و پوشیده‌شدنِ پیکرهٔ پرسفونه در دو قابِ دسکتاپ را آشکار کرد؛ بنابراین این نامزد منتشر نشد.

## اصلاح‌های تکمیلیِ سایه، قاب‌بندی و لمس

مدل مستقلِ shadow pass، ماده و هندسهٔ بومیِ بندر، باغ آسکالافوس و لته و روش واقعیِ پنج نمونهٔ Vogel با مقایسهٔ چهار texel را مصرف می‌کند. نرمالِ این سه کف رو به بالا بود، ولی نمونه‌های فیلتر روی خودِ سطح، سایهٔ اشتباه می‌ساختند. تنظیمِ `world-shadow.js` اندازهٔ فیلتر و bias را از ابعاد دوربین نور محاسبه می‌کند: برای وضوح ۲۰۴۸، radius برابر ۰٫۵ و bias برابر ۰٫۰۰۰۲−؛ برای ۱۰۲۴، radius برابر ۰٫۲۵ و bias برابر ۰٫۰۰۰۴۵−؛ normalBias در هر دو ۰٫۱۲ است. نمونه‌برداری مستقل از ۱۳۲ نقطه در وضوح ۲۰۴۸ و ۱۳۳ نقطه در ۱۰۲۴، هیچ نمونهٔ باقی‌مانده از این سایهٔ اشتباه نداشت. آزمون جداگانه، سایهٔ واقعیِ کارگر بندر را در فاصلهٔ ۰٫۱۵ تا ۱ واحد پشت پاها حفظ‌شده یافت. هندسه، جهت نور، وضوحِ تخصیص‌یافته و سایه‌اندازی اجسام عوض نشده‌اند. ثابتِ حذف‌شدهٔ PCFSoft نیز با PCF جایگزین شد؛ نسخهٔ نصب‌شده قبلاً همین تبدیل را خودکار انجام می‌داد. این شواهد محاسباتی، جای تصویر واقعیِ اجرای تازه را نمی‌گیرند.

در دو قابِ «زمینِ بی‌رویش» و «راهِ بازگشت»، محدودهٔ حرکتِ کامل پرسفونه و زمینهٔ باغ یا گذرگاه با اندازهٔ واقعیِ پنل‌ها قاب‌بندی می‌شود. جهتِ نگاه، مدل و حرکت همان‌اند؛ فاصله و جابه‌جایی تصویر به فضای آزاد رابط واکنش نشان می‌دهند. خواندن ابعاد فقط هنگام ورود، تغییر زبان یا اندازهٔ صفحه انجام می‌شود. فراخوانیِ پس از رسمِ کارت، از خطای استفاده از اندازهٔ کارتِ قبلی یا هنوز پنهان جلوگیری می‌کند و زمانِ انیمیشن را از نو آغاز نمی‌کند. آزمون، پوشیدگیِ دو قاب دسکتاپ و بریدگیِ قاب بازگشت در عرض ۳۲۰ را پیش از اصلاح بازتولید می‌کند؛ سپس حرکت کاملِ پیکره و محراب واقعی، پنل راستِ فارسی و چپِ انگلیسی، اندازه‌های ۱۲۸۰×۸۰۰، ۳۹۰×۸۴۴ و ۳۲۰×۵۶۸ و دید از میان معماریِ باقی‌ماندهٔ کاخ را بررسی می‌کند. آزمون ترتیبِ کف SVG نیز با همین دوربین‌های جدید عبور کرده است.

اجرای مرورگرِ تازه چهار تصویرِ دیگر از همین دو قاب، در انگلیسی و در اندازهٔ ۳۲۰×۵۶۸ فارسی، ثبت می‌کند؛ مجموع هر رندر **۱۰۵ تصویر صحنه و پنج تصویر اطلس، یعنی ۱۱۰ تصویر** است. شش رکوردِ ابعادِ واقعیِ کنترل‌ها و کارتِ داستان همراه تصاویر ذخیره می‌شوند. آزمونِ لمس نیز از ورودیِ دو انگشتیِ واقعیِ Chromium استفاده می‌کند و بزرگ‌نمایی در دو جهت، رهاکردنِ یک انگشت و ادامهٔ جابه‌جایی با انگشتِ باقی‌مانده، بدون سفر یا تغییر ذخیره‌سازی را می‌سنجد. این ورودی در هر دو مرورگرِ نامزد `75edc4fa` موفق بود؛ آزمون روی مرورگر، ادعای سنجشِ گوشی فیزیکی ندارد.

## تأیید سایه و قاب‌ها و اصلاح چیدمان انگلیسی

نامزد `75edc4fa3ddd6bd646b27a31659865f3d4abab29` در [بررسی کد 46612039980](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46612039980) با **۱۹۰ آزمون و ساخت موفق** و در هر دو اجرای [مرورگر 46612039939](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46612039939) با **۱۱۰ تصویر برای هر رندر** موفق بود. هر ۲۵ فایلِ بستهٔ تولیدیِ CI با ساخت محلی تطابق بایتی داشت. ورودیِ دو انگشتی، بزرگ‌نمایی در دو جهت و ادامهٔ جابه‌جایی پس از رهاکردنِ یک انگشت، همراه جداییِ دوربین و ذخیره‌سازی در هر دو اجرا عبور کردند.

مقایسهٔ واقعیِ بیست جفت تصویر WebGL، حذف خطوطِ کف در هر نه نمای بندر، باغ و لته را تأیید کرد؛ سایهٔ تماسِ کارگر، پیکره‌های لته، پایهٔ جغد، سنگ‌ها و ستون‌ها باقی ماند. نوارهای باقی‌ماندهٔ بخش اصلی زمین در اورفئوس و سیزیف نیز حذف شدند و راه و آبِ محیط‌های حفظ‌شده تغییر نامطلوبی نداشت. قاب‌های فارسی و انگلیسی پرسفونه، پیکره و محراب را بیرون از پنل داستان و منوی پایین نشان دادند.

دو تصویر انگلیسی، تداخل دیگری در خودِ رابط نشان دادند: پنل اطلس در راست روی کنترل‌های ثابتِ دوربین می‌افتاد. ابعاد واقعی، هم‌پوشانیِ ۲۲۶×۳۲٫۵ پیکسل را در هر دو قاب ثبت کردند. جای کنترل‌ها اکنون در سندِ انگلیسی به چپ منتقل می‌شود؛ ترتیبِ داخلیِ دکمه‌ها و چیدمانِ فارسی ثابت‌اند. آزمون مرورگر از همان مستطیل‌های واقعی برای جلوگیری از هم‌پوشانیِ پنل اطلس، ابزار دوربین و کارت روایت استفاده می‌کند. بازپخشِ گزارشِ قبل، دقیقاً همان دو مورد را رد کرد و چهار حالت دیگر را سالم یافت. اجرای نهاییِ `78e71899` و بازبینی واقعیِ تصاویر، جداییِ کنترل‌ها و خواناییِ هر دو قاب را در هر دو رندر تأیید کردند.

## تأیید نامزد نهایی و ادغام منبع

نامزد نهایی `78e718992df21de19bb64d65d61f51f447a5960f` با درخت `55724f26c70cb4968cb787f8359a9bd1da49ddab` آزموده شد. تغییر اجراییِ آن نسبت به `75edc4fa` فقط قاعدهٔ CSS برای جای کنترل‌های انگلیسی بود؛ آزمونِ هم‌پوشانی، نمونهٔ ابعاد انگلیسی و مستندات نیز همراه آن به‌روز شدند. هندسه، منطق دوربین و تنظیمِ سایهٔ تأییدشده تغییر نکردند.

| بررسی نهایی | اجرای ثبت‌شده | نتیجهٔ مشاهده‌شده |
|---|---|---|
| آزمون و ساخت نامزد | [46613988935 / job 142526160208](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46613988935/job/142526160208) | ۱۹۰ آزمون موفق، صفر شکست؛ ساخت تولیدی و دانشنامه موفق |
| WebGL دسکتاپ | [46613989207 / job 142526160649](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46613989207/job/142526160649) | ۱۰۵ تصویر صحنه و پنج تصویر اطلس؛ همهٔ کنترل‌های مرورگر موفق |
| SVG موبایل | [46613989207 / job 142526159899](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46613989207/job/142526159899) | ۱۰۵ تصویر صحنه و پنج تصویر اطلس؛ همهٔ کنترل‌های مرورگر موفق |
| آزمون منبع پس از ادغام | [46615612598 / job 142531784857](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46615612598/job/142531784857) | همان ۱۹۰ آزمون و ساخت تولیدی موفق؛ ۲۵ فایل تولیدی با نامزد تطابق بایتی دارند |

هر رندر **۱۱۰ تصویر** و دو رندر در مجموع **۲۲۰ تصویر** ثبت کردند. این تعدادِ تصویر، شامل حالت‌های زبان و اندازهٔ صفحه و پنج تصویر اطلس است؛ با شمارِ ۱۱۱ نمای ناحیه‌ای و هجده نمای افسانه‌ایِ قابل انتخاب یکی نیست. گزارش‌های هر دو رندر، ۴۲ لنگر، ۴۵ نمای فاز پنجم، ۲۷ نمای فاز چهارم، شش افسانه، بازیابیِ ادامهٔ فصل پس از بارگذاری دوباره و کنترل‌های اطلس را موفق ثبت کرده‌اند. ورودیِ دو انگشتیِ واقعیِ Chromium، زوم در هر دو جهت و ادامهٔ جابه‌جایی پس از رهاکردنِ یک انگشت را بدون سفر یا تغییر ذخیره‌سازی عبور داد؛ این نتیجه، آزمونِ مرورگر است و سنجشِ گوشی فیزیکی نیست.

هر شش رکوردِ ابعادِ واقعیِ رابط در هر رندر، آزمون جداییِ اطلس، ابزار دوربین و کارت روایت را عبور دادند. در دو تصویرِ انگلیسیِ دسکتاپ، کنترل‌ها در بازهٔ افقیِ ۳۰٫۷۲ تا ۲۸۰٫۷۲ و عمودیِ ۱۱۱ تا ۱۵۵٫۵ پیکسل قرار دارند؛ اطلس از X برابر ۱۰۲۳٫۲۸ و کارت روایت از Y برابر ۳۳۲٫۶۳ آغاز می‌شود. بازبینیِ دو قابِ پرسفونه در فارسی و انگلیسی و عرضِ ۳۲۰، پیکرهٔ کامل، انار و محراب را بیرون از پنل‌ها نشان داد. نماهای آغازین، کفِ بارگاه و پرسفونه و پله‌های تیرسیاس نیز صحیح باقی ماندند. تصاویر نهایی، خواناییِ اطلس و راه‌ها و آب‌ها، رفعِ خطوط ناخواستهٔ سایه و حفظِ سایهٔ تماس را تأیید کردند.

کد از [درخواست ادغام ۵](https://github.com/iAlirezaaa/HadesRealm/pull/5) به منبع `7c12161b31009faf20b0d0b72ae34ec0904be781` ادغام شد. درختِ این شناسه دقیقاً همان درختِ آزموده‌شدهٔ `55724f26c70cb4968cb787f8359a9bd1da49ddab` است. هش ZIPهای دریافت‌شده با digest ثبت‌شدهٔ هر artifact تطبیق داده شد؛ بازکردنِ دو بستهٔ تولیدیِ نامزد و منبع ادغام‌شده نیز برابریِ بایتیِ تمام ۲۵ فایل را تأیید کرد.

| بستهٔ ثبت‌شده | شناسهٔ artifact | SHA-256 فایل ZIP |
|---|---|---|
| خروجی تولیدیِ نامزد `78e71899` | `15469767059` | `e9df91abe097884ab43bb5803a608c71d06229bac01d724a2a6182116fe36eec` |
| تصاویر و گزارش WebGL نهایی | `15469543267` | `12c351ebac77fe58bc0e29d708a4e92a335531158793cd0f216208a02fc4fe06` |
| تصاویر و گزارش SVG نهایی | `15470786610` | `c5b99861228e60fb79503917ed214a38b68e168f38a9eb7f88610c83eb615963` |
| خروجی تولیدیِ منبع ادغام‌شده `7c12161` | `15470371588` | `b6af5fc993a1b33c23f1ebe89e3e4ad3de84eaf6cf209bb8da6b2741eefb40f3` |

## انتشار از اشاره‌گر دقیق `realm`

پیش از انتشار، مبنای تازهٔ مخزنِ ناشر `d93e0da1ec9bab28857b041735a6bb9b5b3ff855` خوانده شد. تغییرِ `07cf3a70caa9dfd281ab12f5d4186ec4b137ad4b` فقط گیت‌لینکِ `realm` را به منبعِ ادغام‌شدهٔ `7c12161b31009faf20b0d0b72ae34ec0904be781` جابه‌جا کرد؛ کارهای هم‌زمانِ پرتفولیو حفظ شدند. اجرای ساختِ ایستا، خروجی را واقعاً و بدون force منتشر کرد و فرزندِ تولیدشدهٔ `26e9969940893bd56b951585f25565ba74728460` را ساخت. اشاره‌گر `realm` در این فرزند نیز همان منبعِ دقیق باقی ماند.

| دروازهٔ ناشر | اجرای ثبت‌شده | نتیجه و زمان‌بندی |
|---|---|---|
| ساخت ایستا و انتشار خروجی تولیدشده | [46616507443 / job 142534883840](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46616507443/job/142534883840) | ۱۹۰ آزمون Realm و ۱۹ آزمون Garden موفق؛ push واقعیِ بدون force به فرزند `26e99699` |
| ساخت و استقرار پرتفولیو | [46616507489](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46616507489) | ساخت `142534884141` و استقرار `142535588949` موفق |
| Pages نهاییِ فرزند تولیدشده | [46616815412](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46616815412) | ساخت `142535961218`، استقرار `142536101916` و گزارش `142536101803` موفق |
| Backgrounds، تطابق میزبانی‌شده | [46617022536 / job 142536680642](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46617022536/job/142536680642) | ۷۰ مسیر موفق؛ بررسیِ صریح پس از فرزند `26e99699` |
| Quiet Spaces، اجرای میزبانی‌شده | [46617022404 / job 142536680332](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46617022404/job/142536680332) | ۴۲ مسیر موفق؛ بررسیِ صریح پس از فرزند `26e99699` |
| Contrast Studio، اجرای میزبانی‌شده | [46616833694 / job 142536017442](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46616833694/job/142536017442) | ۱۸ مسیر موفق در اجرای وابسته به `26e99699`؛ پیش از پایان Pages نهایی |
| Blog Garden، اجرای میزبانی‌شده | [46616761501 / job 142535768045](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46616761501/job/142535768045) | ۱۴۲ مسیر موفق روی شناسهٔ pin یعنی `07cf3a70`، پس از اجرای پرتفولیو طبق قرارداد `workflow_run` |

موفقیت Garden و Contrast با همین زمان‌بندی ثبت می‌شود؛ آن دو به‌عنوان بررسیِ پس از پایانِ Pages نهایی معرفی نمی‌شوند. دروازهٔ نهاییِ Pages برای این انتشار، اجرای `46616815412` روی فرزندِ تولیدشده است، نه اجرای پیشینِ `46616503915` روی commit تغییرِ گیت‌لینک. بررسی مستقلِ HadesRealm در بخش بعد، پس از تکمیلِ Pages نهایی انجام شد.

## بررسی مستقلِ فایل‌ها و رابطِ سایت عمومی

پس از استقرار نهایی، [نشانی عمومی HadesRealm](https://ialirezaaa.github.io/HadesRealm/) با بستهٔ تولیدیِ منبع `7c12161b31009faf20b0d0b72ae34ec0904be781` تطبیق داده شد. **تمام ۲۵ فایلِ تولیدی به‌همراه نشانی ورودی، در ۲۶ پاسخ HTTP 200، از نظر بایت، SHA-256 و نوع محتوای لازم موفق بودند.** گزارش `hadesrealm-47-live-verification.json` برای کل بررسی و هر پاسخ، `passed: true` ثبت کرده است. این دامنه شامل بسته‌های اجراییِ دارای هش، دانشنامه، فایل‌های Village، نشان اصلی و قلم است.

| داراییِ اصلی در فایل‌های منتشرشده | SHA-256 تأییدشده |
|---|---|
| `archive/HadesRealm-Village-v2-backup.zip` | `dafee541cec07b30029c7a85af74452c3935135e390f4a0f812d82578f0b2dd6` |
| `hades-mark.png` | `8d3d0e1ac89660f8a1ed7e135d878dc6f223590f91dd7f9a7ad8dba47f00f164` |
| `mikhak.woff2` | `18e507e1ae85db40fac1ae651655ebdf5b7ec990835328bdede753ce6654007a` |

خودِ سایت عمومی نیز در مرورگر به‌صورت تعاملی بررسی شد. اطلس کامل، هر ۴۲ مکان را نشان داد. جست‌وجوی عبارت انگلیسیِ `Psyche` یک نتیجهٔ فارسی آورد؛ انتخابِ نتیجه پیش‌نمایش را باز کرد و دکمهٔ سفر، دوربین و نشانِ مسیرِ بالای صحنه را به همان مکان برد. پس از بازکردن دوبارهٔ اطلس و پاک‌کردنِ جست‌وجو، فهرست به ۴۲ مکان برگشت. زوم از ۱۰۰٪ به ۱۴۰٪ رفت و با Fit دوباره به ۱۰۰٪ رسید. تصویرِ واقعیِ پایانی، اطلس خوانا در عرض دسکتاپ، فهرست کامل، پیش‌نمایشِ مکان و نشانِ موقعیت فعلی را تأیید کرد. این مشاهدهٔ زنده، جدا از آزمون‌ها و ۲۲۰ تصویرِ ثبت‌شدهٔ CI است.

## دروازه‌های تأیید نسخهٔ ۴٫۷

| بررسی | وضعیت فعلی |
|---|---|
| بازتولید و رفعِ فرورفتنِ ۱۷ راه در کف | آزمون متمرکز عبور کرده؛ صفر مورد باقی‌مانده در دامنهٔ نمونه‌برداری |
| ترتیبِ شانهٔ راه در SVG و تطابق مرز آب و کف آورنوس | آزمون‌های هندسه و پروژکتور عبور کرده‌اند |
| آزمون کامل مخزن و ساخت تولیدیِ نامزد نهایی | **۱۹۰ آزمون موفق؛ ساخت تولیدی و بازسازی دانشنامه موفق** |
| اجرای واقعی WebGL و SVG، کنترل‌های اطلس و کارکرد موبایل | **موفق؛ ۱۱۰ تصویر برای هر رندر، ورودیِ دو انگشتی و شش کنترلِ هم‌پوشانیِ رابط در هر رندر** |
| بازبینی تصاویرِ اطلس، راه‌های اصلاح‌شده و آب‌ها | **تأیید شده؛ همراه سایه، کف‌های SVG و قاب‌های فارسی، انگلیسی و ۳۲۰ پیکسلیِ پرسفونه** |
| ادغام کد و به‌روزرسانیِ اشاره‌گر دقیق `realm` | **کامل؛ منبع `7c12161` با درختِ آزموده‌شده؛ pin و فرزندِ ناشر هر دو به همین منبع اشاره دارند** |
| انتشار و تطابق فایل‌ها و اجرای نشانی عمومی | **موفق؛ Pages نهایی، تطابق ۲۵ فایل و ورودی در ۲۶ پاسخ HTTP 200، و بررسی تعاملیِ سایت عمومی** |

بررسی نهاییِ مرورگر، بزرگ‌نمایی و کشیدن و زومِ دو انگشتی، کیبورد و G، جست‌وجو و دسته‌ها، همهٔ ۴۲ مقصد، پنج مسیرِ مرتب، لایه‌ها و نشانِ دوربین را پوشش داد. جداییِ پیش‌نمایش از سفر و بازکردن پرونده تأیید شد. تصاویرِ راه‌های اصلاح‌شده، به‌ویژه منویتس، ایستگاه بین‌راهی، تیرسیاس و آورنوس، شب و اتصال شمالی نیز با هندسهٔ آزموده‌شده مقایسه و تأیید شدند.

این به‌روزرسانیِ پایانی فقط مستندات را تکمیل می‌کند؛ نسخهٔ اجراییِ منتشرشده و اشاره‌گر `realm` روی منبع `7c12161b31009faf20b0d0b72ae34ec0904be781` ثابت می‌مانند.

---

# Version 4.6 verification

Review: 1 December 2026 (Asia/Tehran). This is the complete fifteen-entry remaining-location programme. Release gates and the reviewed source are recorded separately from implementation counts. Previous-version records remain below.

## Implemented scope and local validation

The requested fifteen entries in NEXT-LOCATIONS are implemented as actual independent environments. The map has 42 anchors and the catalogue has 42 region records; charon-dock reuses its previous stable ID and gains an independent harbour. The original ferry, 27 earlier anchors and 1–9 shortcut ordering remain unchanged. All 45 new regional views have bilingual names, tradition labels and passage-linked sources. The complete regional-view set has 111 views, separate from the retained six myth tableaux and eighteen myth views.

The authored country expands to 1060 × 870 units without rescaling the 1.7-unit reference soul, earlier architecture or population. The fifteen stage floors, their terrain aprons and eighteen road connections share exact data. Independent one-unit sampling found no unsupported road-deck edge, unsupported apron perimeter or floor overlapping a retained river ribbon after correcting the Psyche/Tiresias routes and moving the Styx tail east of the palace halls. Taenarum water remains as open as the prior release and the Blessed Islands remain offshore.

The two new environment modules contain 69,865 triangles: 34,616 royal/daily-life and 35,249 story-location triangles. Their 17 motion roots use the host clock; pause and deterministic repeated-time behavior are checked in both WebGL and SVG variants. The 4,800 environmental placements and twelve close river shades are unchanged. The new local residents and named figure representations are separate counts, not unique simulated lives. Waterline and seated-contact regressions corrected a floating harbour boat and Pirithous above his chair.

Local validation: 159 tests passed, zero failures; production build and codex generation passed. The generated codex has 42 regions, 40 characters/groups, ten stories, 56 passage-source records, 52 source URLs and seven complete research papers. All 35 outbound destination IDs/URLs and original brand/archive assets remain preserved.

The managed preview was occupied by another project, so it was not replaced. The expanded browser CI runs WebGL desktop and SVG mobile as separate jobs, visiting every anchor, all 45 new views, all 27 phase-four views and the six retained myths. It also exercises map layers, Persian/English atlas search and phase-five bookmark restoration after reload. Runtime screenshots and reports are attached to the PR workflow artifacts; source completion is not itself a deployment claim. The completed source merge, exact realm gitlink publication and independent live verification are recorded below.

## Integrated browser review

The first candidate, `5136705bb1b2d074325c7e8540fbef468d9f2565`, passed source validation run `46523633028` and real-renderer run `46523632981`. Both renderer jobs reported 97 rendered views, 42 anchors, search, map layers, bookmark restoration, paused state and no horizontal overflow. The artifact capture sizes are 1280 × 800 for WebGL and 390 × 844 for SVG. SwiftShader is a real WebGL renderer; these checks are not a hardware GPU frame-rate measurement.

Actual image review still blocked that candidate: the old northern/eastern cavern envelope obstructed new districts in WebGL, and the Seats overview camera sat behind the retained palace. The backdrop now follows the expanded bounds without rescaling its individual rocks or the original palace. The Seats overview approaches from the high west. Regressions cover the actual global backdrop across all 45 new views in three viewport sizes and the real retained palace/Elysium around the Seats. These findings demonstrate why rendering completion and isolated model tests do not establish visual correctness.

SVG image review also found hidden box undersides painting dark diagonals across paving and the waystation basin, plus the Seats court painting over its furniture. Closed-solid culling now removes those underside faces without changing the solid shapes; open walls, veils, hull strips and water planes retain their required sides. The raised court draws before its furniture. A cushion overlap fully inside the backrest was removed without changing the chair exterior. Pirithous’s knees and feet now clear the cushion, with both soles supported by the chair base within 0.001 scene units; his actor root and pelvis contact remain fixed. The three binding meshes share his existing motion root so the SVG figure cannot overpaint them. The story module retains 35,249 triangles (25,913 static and 9,336 moving), 84 static meshes, 344 moving meshes and eight motion roots. Memory roads use normal depth sorting so a nearby plinth cannot paint over physically visible foreground paving. Regressions compare the final projected face colour and normal with physical ray hits, rather than accepting a shared batched-mesh ID. Triangle totals remain unchanged; the additional cached material groups preserve resource ownership and disposal. The corrected candidate `b90323c327303224ba8df9d61ff241d7dcd9e431` passed source run `46527296959` and both real-renderer jobs in run `46527296931`: 97 captures per renderer again. Actual image review confirmed all 45 new views in desktop WebGL and mobile SVG, the retained phase-four views, critical earlier river/pit/island environments and the six myth opening frames. The formerly obstructed views are clear, SVG surface tops are clean, and the complete Seats scene is visible. One remaining localized waystation paving seam was coplanar overlap; its east–west course is now 0.02 scene units above the north–south course, with unchanged geometry counts. A physical crossing regression reproduced the shared-plane defect and verifies the separated planes in both renderer variants. The final candidate, `24f8b02df41c7270d77d78d3c5bc488a12751bd6`, passed [source validation run 46529117514](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46529117514) with all 159 tests and the production build, and both renderer jobs in [browser run 46529117490](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46529117490). Each renderer again produced 97 captures. All three final waystation views were visually reviewed in both WebGL desktop and SVG mobile after the seam correction.

## Completed source merge and publication

The final candidate was merged through [PR 4](https://github.com/iAlirezaaa/HadesRealm/pull/4) as source commit `c2c70504aa6a4b418ca04397c3eb7e5c2379de38`. Its tree, `26b5e824adad37ccac3da6a6d8c921cbef350175`, exactly matches the tested candidate tree. [Source-main validation run 46530434309](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46530434309) also succeeded.

Publisher preflight was refreshed after concurrent portfolio work. The current base was `7811a3d211b9497322204e64341581b5d4001ecb`, including the intervening OneByOne publication. The non-force, expected-head update created publisher commit `bb692f940c2a6554db3e4bb402333c2d9c61ade6`; its root-tree comparison confirmed that only the `realm` gitlink changed, to the exact merged source commit above. Concurrent portfolio content was preserved. The publisher's existing workflows generated child commit `b9aae6dc86bb111237465ebe9159486eacf63f28`, with parent `bb692f940c2a6554db3e4bb402333c2d9c61ade6` and root tree `39f4ccb9176309d7bc7f68aaf50456e3ba6c9d59`. Its `realm` gitlink was independently read back and still points to `c2c70504aa6a4b418ca04397c3eb7e5c2379de38`.

| Publisher gate | Run | Observed result |
| --- | --- | --- |
| Static build and generated branch publication | [46530512467](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46530512467) | Success |
| Portfolio build and Pages deployment | [46530512464](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46530512464) | Build and deploy succeeded |
| Pages deployment of generated head `b9aae6d` | [46530765569](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46530765569) | Success |
| Blog Garden live verification | [46530693409](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46530693409) | Success |
| HADES Contrast Studio hosted QA | [46530776664](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46530776664) | Success |
| HADES backgrounds hosted source parity at `b9aae6d` | [46530867178](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46530867178) | Hosted-parity job succeeded |
| HADES Quiet Spaces hosted QA at `b9aae6d` | [46530867022](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/46530867022) | Live HTTPS job succeeded |

The completed static-job log explicitly records checkout of the merged `realm` commit, 159 passing Realm tests, the 42-region codex build and nineteen passing Garden integration tests. Its executed output confirms the direct `bb692f9` to `b9aae6d` push: “Published generated Pages root without force.” No stale-output skip or concurrent-source rebase occurred. The backgrounds workflow intentionally skipped its ZIP-reproducibility job on the deployment-status event; the actual hosted-parity job passed. Intermediate skipped deployment-status runs were followed by the successful final hosted checks above.

## Independent live-file and browser verification

After deployment, the release helper checked [the public HadesRealm site](https://ialirezaaa.github.io/HadesRealm/) against the frozen production build for source `c2c70504aa6a4b418ca04397c3eb7e5c2379de38`. All 25 distribution files plus the public entry route passed: 26 HTTP responses returned 200, their bytes matched the supplied build exactly, and MIME checks passed for the applicable file types. The live catalogue contains 42 regions, 40 characters/groups, ten stories and 56 source records. The local evidence report, `/tmp/hadesrealm-new-live-verification.json`, records `passed: true`, the 25-file manifest and every live response. This result includes the hashed runtime bundles, codex, archived Village files, original mark and font.

The preserved asset SHA-256 values were unchanged in the deployed bytes:

| Asset | SHA-256 |
| --- | --- |
| `archive/HadesRealm-Village-v2-backup.zip` | `dafee541cec07b30029c7a85af74452c3935135e390f4a0f812d82578f0b2dd6` |
| `hades-mark.png` | `8d3d0e1ac89660f8a1ed7e135d878dc6f223590f91dd7f9a7ad8dba47f00f164` |
| `mikhak.woff2` | `18e507e1ae85db40fac1ae651655ebdf5b7ec990835328bdede753ce6654007a` |

The public page was then reloaded in the available cloud browser. The review observed the 42-location heading and 42 map controls, entered the English query `Psyche` and obtained one result, then clicked travel and reached the first Psyche route view with its tower and stairs. The optional chapter showed stop 3/15, with Waystation as the previous place and Orpheus as the next place. The Persian source/tradition text remained correct. The live tab was marked as the review deliverable. This cloud browser rendered SVG; the observation does not claim hardware GPU performance. The earlier CI review separately exercised WebGL through SwiftShader.

This final follow-up changes only the verification record. It does not change the deployed runtime pin `c2c70504aa6a4b418ca04397c3eb7e5c2379de38` or any of the 25 frozen production files. Historical verification sections below remain unchanged.

---

# Version 4.5 verification

Local review: 30 November 2026 (Asia/Tehran). Version 4.4 was released and verified before this work continued into the defined fourth-phase scope. This record distinguishes implemented geography, observed browser behavior and release checks. The historical 4.4 and 4.3 records remain below.

## Scope, research and preservation

The fourth phase adds detailed environments for the house of Night, the Gates of the Sun and Dreams, Mnemosyne, Lethe, Acherousia, Taenarum, Oceanus, Avernus and the Mourning Fields. Each has three named views, giving 27 new regional compositions and 66 regional views overall. The six existing myth tableaux and their eighteen shots remain a separate set.

There are 27 detailed main environments and 27 independent camera anchors. Charon's dock shares the Acheron environment, so the research catalogue has 28 region entries. The catalogue now includes 39 character/group records, ten research stories and 54 source records across 50 URLs. Six research papers include the new Persian guide to memory and boundaries. These counts describe the authored scope, not every ancient underworld tradition or ten staged myth scenes.

Hesiodic, Homeric, philosophical, initiatory and Roman witnesses retain visible distinctions. The Gates of the Sun in Odyssey 24 are distinguished from the horn and ivory gates of Odyssey 19. Gold-tablet directions are not treated as one uniform instruction. The Republic 621a distinction between the Plain of Lethe and river Ameles is qualified by the wording at 621c. Avernus and the Mourning Fields remain Roman settings. Passage references and the difference between evidence and visual interpretation remain in the source cards and research guide.

All nineteen earlier place centers, the original 1–9 shortcuts, all 35 destination IDs and URLs, 4,800 deterministic population placements and twelve close river shades are retained. The population records were compared directly with the 4.4 baseline. New regional residents and named figures are additional authored figures, not additions to the 4,800 count. The original Village archive and brand assets remain subject to the immutable hashes in `PROVENANCE.md`.

## Geography, framing and repairs

Horizontal bounds now span 845 by 605 scene units, compared with 585 by 393 in 4.4: about 2.22 times the horizontal bounding area. These are project coordinates. Existing figures and buildings were not uniformly enlarged. New outer districts, nine approach paths and expanded distant architecture provide space while retaining the original centers. The full-world fog range follows the expanded envelope; regional and myth atmosphere settings retain their earlier behavior.

- Night's close view now frames sleeping Hypnos and standing Thanatos together. The dream-gate detail faces the solar gate and uses a lighter veil. Both corrected views were reviewed on desktop and at 390 × 844 and 320 × 568.
- Acherousia's shallow basin and country share one exact forty-vertex opening. The surrounding land no longer covers the water physically, and the atlas uses the same opening.
- Mnemosyne's pools have open rims and walls instead of filled stone caps that could paint triangular wedges across the water in SVG. Regression sampling covers 444 projected interior water points.
- Avernus's lake layer sits above its host country and below its own regional ground. Its action view has tighter portrait bounds so Aeneas, the Sibyl and the golden branch remain readable on narrow screens without changing the desktop pose.
- Oceanus has tiled, coplanar water with a fading outer edge, avoiding overlapping broad planes. It remains an independent open-water environment without an invented opposing bank.
- The Taenarum approach wall is divided at its sea level. Both pieces preserve the exact original slope, keeping the exposed dry coast visible while placing the submerged wall behind the sea in SVG.
- The new northern country walls initially painted a broad diagonal across the retained Blessed Islands sea in SVG. Their full height is now split at Oceanus's lower water level, -1.5, preserving the original slope and exposed coast. The submerged section renders before the retained waters. Dense checks cover 272 physically visible island-water points in three viewport sizes. A small preexisting submerged cliff skirt belongs to the original island rendering and remains unchanged.
- Acheron's dark brown water was compared with the published 4.4 scene and confirmed as its retained palette, not evidence of a new wall obstruction. Focused checks use its actual river mesh and camera; the final combined-water validation is recorded below.

The memory module contains 10,292 triangles, with 7,070 static and 3,222 moving triangles, 54 static meshes, 178 moving meshes and twelve motion roots. The boundary module contains 15,876 triangles, with 12,784 static and 3,092 moving triangles, 51 static meshes, 124 moving meshes and nine motion roots. These are scene geometry counts, not measured GPU performance. Both modules use the existing shared clock and disposal lifecycle.

## Navigation and browser review

The available browser uses SVG fallback and has no WebGL 2 support. Native WebGL appearance, GPU frame rate and GPU memory have **not** been measured here. Automated geometry and lifecycle checks exercise both renderer branches.

- Reviewed all 27 fourth-phase views at 1363 × 936 and 390 × 844. Rechecked corrected water, Night, dream-gate and Avernus compositions after their changes, including the affected close views at 320 × 568.
- Reviewed the retained main environments on desktop and portrait layouts, including the pit, Titan prison, fiery river, punishment sites, Elysium, grove, local rivers, entrance, gate, judgement court and palace. The final retained-water recheck is a separate release gate.
- Reviewed the first composition of each of the six retained myth tableaux on desktop and at 390 × 844. Exiting Sisyphus, Tantalus and Ixion returned to the slope, pool and punishment promenade respectively in both layouts. Automated framing coverage includes all eighteen myth shots.
- Reviewed full-world framing on desktop, 390 × 844 and 320 × 568. The 320px document and scroll width were both 320px. The whole-world overview fits the expanded geography; detailed regional compositions serve the closer reading task.
- Traversed the nine-stop memory chapter with previous/next navigation and direct itinerary selection. English itinerary travel remained usable at 320 × 568. Changing language preserved the selected view.
- Reloaded from the third Avernus view and resumed the memory chapter at the exact same view, **The descent opening / دهانهٔ فرود**. Other chapter bookmarks and the two existing saved items remained separate. Camera travel did not increment the opened-place count; opening the source card did.
- Fixed an initial-loading race: explicit travel and view selection now queue until the scene connects. The last requested place/view wins, overview cancels the pending destination, and bookmark writes still follow the normal view-change event. Browser review selected Night and its third view while the loading screen was visible and confirmed arrival at the requested Sleep and Death composition after readiness.
- Source cards retained tradition labels, primary passage links and readable Persian research. The page metadata and initial progress text were updated for the expanded world.
- In the Oceanus view, SVG motion-path data changed during playback and stayed unchanged across observations after pause. No active scene alert or non-extension browser console error remained in that review. Reduced-motion and hidden-page handling retain the shared lifecycle and automated coverage; this is not an operating-system or real-device certification.

## Final gates and publication

`npm test` passed all 119 tests with zero failures. `npm run build` passed and regenerated the six-paper codex with the catalogue totals above. The final water regression composes the actual retained modules, original banks and mainland, new countries, architecture and both phase-four modules. It covers all three island views in three viewport sizes plus grove, Styx, Cocytus, unburied-shore and Acheron samples.

The final Oceanus overlap was its submerged eastern shore face, not its actors or cameras. Splitting its six-edge shore at world heights -0.6 and -1.5 adds 24 triangles and two static batches. Exposed shore remains at SVG order -3.3; the intermediate wall is -7.025, Oceanus water is -7.05, and the deep shore/northern walls are -7.1, behind the retained island sea at -7. The exact failing 390px island-water sample now passes, as do physical and SVG checks of Oceanus overview/detail water. All three corrected island views were rechecked on desktop and at 390 × 844. Acheron retains the released palette and geometry.

The final Oceanus overview was also rechecked on desktop and at 390 × 844, followed by the island overview at 320 × 568. No non-extension browser console error remained after that final check. The immutable Village ZIP, original mark and Mikhak font match their recorded SHA-256 hashes. The responsive review harness remains excluded from source control and release output.

Publisher preflight against base `f2a6a4ace603a7be412cbed16a74a812878945ec` passed the production build, lint, postbuild, garden verification (123 Persian pages, 51 graph nodes, 169 edges and 6,289 resource references), discovery verification (five categories, 21 topic routes and ten article rows), all nineteen blog/publishing tests, site validation, all 466 Hades checks, four brand renderers and 54 library checks. Lint reported nineteen preexisting warnings in unrelated publisher files.

Eight incidental renderer outputs were restored to their baseline bytes. A final build, postbuild, site validation and all 466 Hades checks passed again against the restored sources. All 2,666 unrelated tracked files match the reviewed publisher base. The two Realm mirrors and the final built publisher Realm match all 25 frozen production files by SHA-256. The candidate publisher delta is limited to 22 paths: the Realm gitlink, existing README paragraph and required mirror changes. Concurrent work is preserved with a fresh-head check before publication.

Publication uses the independent source first, followed by its exact gitlink in the portfolio, scoped Realm mirrors, expected-head updates, CI checks and live-file verification. The final source follow-up changes only this verification record; the tested runtime and frozen build remain the same. A local test or commit alone is not a public-deployment claim.

---

# Version 4.4 verification

Local review: 30 November 2026 (Asia/Tehran). This release completes the defined third-phase scope and extends its spatial and chapter navigation. It does not claim that every researched region or story is already staged. The prior 4.3 record is retained below.

## Source, research and preserved content

- `npm test`: all 87 tests passed. Coverage includes source references, destination identity, game state, migration, population, myth scenes, regional views, native/fallback geometry, camera framing, picking, chapter bookmarks, authored flights, shared-clock motion and disposal.
- `npm run build` passed and regenerated the codex: 28 regions, 36 character/group records, ten stories and 51 source records across 47 URLs, plus five research papers.
- Eighteen main places have detailed environments. Charon's dock shares Acheron and is not another detailed main place. Nineteen independent camera anchors retain the original thirteen and the original 1–9 shortcuts.
- The eight phase-three environments are Tartarus, the Titan prison, Phlegethon, the punishment promenade, Sisyphus's slope, Tantalus's pool, Elysium and the Islands of the Blessed. Their 24 regional views join the 15 earlier regional views, for 39 total.
- Six myth tableaux and eighteen myth shots remain a separate set. The ten research stories are not described as ten staged scenes. Phase four's nine researched locations remain planned.
- All 35 original destination IDs and URLs are unchanged. Sources, journeys, links and collections remain accessible without completing a chapter.
- All 4,800 deterministic environmental figures and twelve close river shades remain. Named divine figures and additional blessed residents are separate authored figures.
- The original Village v2 ZIP, Hades mark and Mikhak font retain the hashes in `PROVENANCE.md`.

## Space, geometry and cameras

World bounds span 585 by 393 units, with a vertical range from -70 to 112. These are project coordinates, not historical measurements. Tartarus descends 72 units from the main ground to the pit floor; the prison court is at -62.8. The 130 stair treads now form a continuous descent to that court. Regression checks cover both sides of adjacent treads and the final court join.

The islands are three separate landforms with real water between them. Native island tops and atlas outlines share `ISLAND_LANDFORMS`; geometry checks sample all 48 coastline edges. Their depiction does not complete the independently researched Oceanus entry.

Long journeys rise above the inhabited landscape, cross, and approach the destination. Entering or leaving the pit uses a vertical approach; nearby compositions retain shorter direct moves. These are authored camera paths, not general collision simulation. Tests cover every phase-three transition, finite sampling, exact arrival, immutable inputs and the prison-to-surface path. Flight timing resets after hidden-page pauses. Pause and reduced-motion preferences retain immediate camera changes.

The close Titan composition exposed an SVG painter-order problem: a distant mainland side face obscured the captives despite clear physical rays. The desktop camera is now `[139, -28, 24]`, looking at `[139, -51, -17]`. Portrait fitting uses upper-body bounds and offset `[0, 1.1, 1]`, keeping heads and torsos above the guide and clear of the gate cap. Regression tests include actual gate and distant terrain geometry in Three.js `Projector`, alongside physical raycasts, at 1363 × 936, 16:9, 390 × 844 and 320 × 568. Other prison views are unchanged.

New modules use the existing clock and disposal lifecycle without independent animation loops. Automated geometry and lifecycle checks exercise both WebGL and SVG branches; they do not measure GPU performance.

## Browser review

The available browser has no WebGL 2 support and uses SVG fallback. Native WebGL appearance, GPU frame rate and GPU memory have **not** been measured here.

- Reviewed all 24 phase-three compositions on desktop and at 390 × 844, including the corrected Titan close view. The pit, prison, fiery river, punishment sites, Elysium and offshore islands remain visually distinct.
- Regressed all ten retained environments on desktop and portrait layouts: threshold, Acheron, Cerberus gate, judgement, Asphodel, palace, Persephone's grove, Styx, Cocytus and unburied shore.
- Reviewed the six existing myth tableaux in both layouts. Verified Sisyphus, Tantalus and Ixion exit to the slope, pool and punishment promenade respectively.
- Checked named views, previous-place travel, direct itinerary selection and living-myth entry. At 320 × 568 the itinerary remains operable by scrolling, captions yield space, and document width and scroll width are both 320px.
- The guide occupies the lower portrait area and scrolls internally. Different-place travel resets its scroll to the heading; same-place view and language changes preserve scroll position.
- Switched the third Sisyphus view to English, reloaded, and resumed the chapter. It restored **Almost there**, the exact third view. The opened-place count stayed 4/19 through camera navigation; opening a source card subsequently advanced the visit count as expected.
- Chapters have separate bookmarks. Tests cover invalid IDs, corrupt JSON, cross-tab changes, quota/read failures and memory-only operation. Language redraws do not overwrite another tab's newer bookmark.
- Source cards retain passage locators and variant explanations. Existing saved items persisted and the collection panel opened. Automated tests additionally cover state and journey semantics.
- With motion enabled, the prison-to-Phlegethon journey reached the intended view and cleared its busy state. SVG path data changed during playback and stayed exactly unchanged across observations after pause.
- No active scene error or non-extension browser console error remained in final review. Immediate screenshots can precede composition after SVG DOM updates; final framing checks used rendered follow-up observations.

Reduced-motion handling and hidden-page timing were reviewed in lifecycle code and tests. This is not a separate operating-system preference or real-device performance certification.

## Publisher checks

The prepared publisher passed production build, lint, postbuild/routes, garden verification (115 Persian pages and 5,593 resource/anchor references), discovery, all 19 blog/publishing tests, site/podcast/bilingual metadata/sitemap validation, all 466 Hades checks, four brand renderers and 54 library source/pixel-file checks.

Lint reported eight existing warnings in unrelated blog, podcast and brand files. Eight incidental renderer outputs were restored from original Git blobs. The initial full preflight preserved 2,604 unrelated tracked files. Two later upstream branding commits were then incorporated, including the bilingual exhibition table tent; all 2,606 unrelated tracked files remain byte-identical to that updated base. Build, postbuild, site validation and all 466 Hades checks passed again after the fast-forward.

Both Realm publication mirrors and the publisher's built Realm contain the same 25 files as the source production build, matching byte-for-byte. The temporary responsive review harness is excluded from source control and release output. Publisher changes are limited to Realm mirrors, its source gitlink and the existing README description.

## Publication follow-through

The release sequence published the independent source first, then pinned its exact commit in the portfolio. Non-force, expected-head updates protected concurrent work. Source CI, portfolio deployment and live files were checked separately from the local preparation.

The initial local preparation stopped before publication. After the user's continuation request, version 4.4 was released on 30 November 2026 (Asia/Tehran): source commit `a16c01147a9704014386b9ba82811048e78e051f`, source tree `7a5bc7a7c3f8168527c1535e068dc517f7a11d56`, and portfolio release commit `fa6280aed6948983b0670548d0279e08edf4d3e7`. The generated publisher child was `0bc3547bddfad58abd5d4501f68ae5919443898d`.

Source CI run `46319634218`, portfolio run `46319774062`, static publication run `46319773967`, Pages run `46319773202` and live-blog run `46319865896` all succeeded. All 25 public Realm files matched the approved build by SHA-256, including the entry page, hashed JavaScript/CSS, codex, original mark, font and immutable Village ZIP. The reviewed public URL was https://ialirezaaa.github.io/HadesRealm/.

See [ROADMAP.fa.md](ROADMAP.fa.md), [WORLD-SCALE.fa.md](WORLD-SCALE.fa.md) and [PROVENANCE.md](PROVENANCE.md) for scope, spatial design, ownership and archive hashes.

---

# Version 4.3 verification (previous release)

Local review: 29 November 2026. This release completes the defined second phase with five detailed environments and an optional chapter connecting them to the existing palace. Release status describes the roadmap scope, not completion of every researched region.

## Source, research and preserved content

- `npm test`: all 54 tests passed. The suite covers source references, original destination identity, game state and migration, population, myth scenes, regional views, new landscape/water geometry, shared-clock motion and resource disposal.
- `npm run build` passed and regenerated the public codex. The catalogue contains 28 regions, 36 character/group records, 10 stories, 50 source records and 46 distinct source URLs. Four research papers include the new Persian guide to shades, the grove and waters.
- There are 13 independent camera places: the original nine in their original order, plus the Persephone grove, Styx, Cocytus and unburied shore. Ten places have detailed environments; Charon's dock shares Acheron. Phase 1 and phase 2 are ready in this release scope, phase 3 is partial, and phase 4 remains planned.
- The five new environments provide 15 regional views, separate from the six existing myth tableaux and their 18 selectable views. Full Tartarus, Elysium and the house of Night retain their coming-soon status.
- All 35 original destination IDs and URLs remain unchanged. The original 1–9 regional keyboard mapping is retained. The chapter does not gate destinations, sources, journeys or saved collections.
- The 4,800 deterministic environmental figures and 12 detailed river shades remain intact. Named figures and close shades in the new modules are additional authored figures, separate from that environmental count.
- The original Village v2 ZIP, Hades mark and Mikhak font retain the hashes in `PROVENANCE.md`.

## Geometry and motion

The new landscape module has 17,498 triangles, 20 static batches and eight motion roots. The water/shore module has 7,048 triangles, including 4,696 static triangles, with 20 static meshes and five motion roots. These are geometry counts, not a GPU-performance claim.

Both modules use the existing scene clock and dispose their own resources. They introduce no independent animation loop or timers. Pause, reduced-motion preferences and hidden-page pausing retain the existing lifecycle. Browser review confirmed that moving SVG path data changes during playback and remains exactly unchanged while paused.

The memorial road retains all 24 stelae, moved east to open the grove's water/tree sightlines. Five western necropolis façades that occupied the grove/Cocytus corridor were removed; four western and nine eastern façades remain. Geometry raycasts checked eight grove, nine Cocytus and twelve shore subject sightlines against the relevant architecture, landscape and population. All 330 arrival-shore figures remain; 213 centre points are inside the authored shore overview's direct 16:9 frustum.

WebGL retains two instanced environmental crowd meshes. SVG retains all 4,800 environmental placements, with 48 animated silhouettes and 4,752 static placements. These are authored visual placements, not independent autonomous characters.

## Browser review

The available review browser has no WebGL 2 support and displays the scene through the SVG fallback. Native Three.js geometry, lifecycle and both renderer branches are exercised by Node tests. GPU frame rate, memory usage and native WebGL appearance have **not** been measured in this browser.

- Reviewed Asphodel, the independent Homeric grove, Styx, Cocytus and unburied shore on desktop and at 390 × 844. Each offers an overview, character/environment view and detail view, with captions and sources.
- Reviewed the retained threshold, Acheron crossing, Cerberus gate, judgement court and palace on desktop and portrait layouts.
- Reviewed the six existing myth tableaux on desktop and portrait layouts. The new grove initially obscured Orpheus's portrait approach; its camera now approaches from the open meadow. The desktop camera and other myth scenes retain their existing composition.
- Cocytus's portrait approach now looks above the grove, keeping the ravine and shades visible. Hermes's portrait fit uses tighter subject bounds. Relocated legacy stelae no longer cover the grove's willow/water view.
- At 320 × 568 and 390 × 844 there is no horizontal document overflow. The compact atlas title clears the camera controls. On short screens the guide stays below the reserved subject area, its long caption is hidden, and view/source/continue controls retain at least 44px height. Full text remains accessible through sources.
- The atlas collapses after mobile travel and chapter entry. The optional sequence runs from Asphodel through the grove, Cocytus, Styx and unburied shore to the palace, where the guide closes. Direct travel remains available.
- Persian and English labels, layout and selected regional view were checked. Language changes preserve the view and caption. Home selects the first view; regional keyboard controls retain focus without panning the scene.
- The shore source card explains Elpenor and distinguishes the Greek burial episode from the Roman waiting tradition. Its oar memorial is explicitly an authored reminder of a burial on Circe's island, not a claim that the original monument stood in Hades.
- Existing saved destinations and opened-place progress persisted. Camera travel remains distinct from opening a lore card; that event does not pretend to measure learning.
- No active scene-error fallback remained after integration. A temporary missing-region development error was corrected before the final build and review.

Actual review captures: [Styx desktop](media/realm-4.3-styx-desktop.jpg) and [Iris mobile](media/realm-4.3-iris-mobile.jpg). These show the SVG path in the available browser, not simulated WebGL screenshots.

## Publisher checks and release procedure

The prepared publisher passed its full local gates: build, lint, route generation, garden verification, discovery verification, 19 blog/publishing tests, site validation, 466 Hades asset/link checks, four existing brand renderers and 54 library file checks. Lint reports four pre-existing warnings. Incidental changes from renderer checks to unrelated tracked brand files were restored to their original bytes.

After the final camera correction, source tests and build passed again. Both Realm publication directories and the publisher's built Realm contain the same 25 files as the source build and match byte-for-byte. The final publisher build, postbuild, site validation and all 466 Hades checks passed. A before/after comparison confirmed 2,519 unrelated tracked publisher files unchanged, including 1,782 brand files. The temporary responsive review harness is excluded from source and all release outputs.

Publication uses the independent source commit first, followed by an exact `realm` submodule pin and both mirrored build directories in the portfolio. Expected-head ref updates protect concurrent work. Source CI, publisher CI, public release files and the original archive are verified separately after publication; a successful local build or commit alone is not evidence of a complete public deployment.

See [WORLD-SCALE.fa.md](WORLD-SCALE.fa.md) for the Persian design/rendering record, [ROADMAP.fa.md](ROADMAP.fa.md) for remaining work, and [PROVENANCE.md](PROVENANCE.md) for archive and brand hashes.


## Geography continuity correction (candidate)

Replaces the internal mainland seams with two shared outlines, preserving the Tartarus and Acherusian holes. Extends the Acheron to western open water and an eastern fissure, and adds authored upstream/downstream reaches for the Cocytus, Styx, Phlegethon and Ameles. Keeps the independent offshore islands, Avernus and the ferry. Regional slopes, interstitial relief and continuous connector ribbons share coordinates with the atlas. The hydrology layout is a design interpretation; it is not a claim that all the ancient sources describe this exact network.

New automated tests cover the joined country, river banks, endpoint levels, continuous strip geometry and relief. Browser inspection of the new native terrain and SVG fallback remains required before calling it visually verified. No new browser or CI results are claimed in this entry.

The first candidate passed the repository workflow (run 46328028345: npm test and npm run build); the follow-up connects the exact road junctions, maps the local channel sections and supports the raised headwater basins. It requires its own CI run.


## Geography and atlas refinement

The previous geography release passed the source workflow (125 tests) and all three portfolio publishing workflows. The next revision moves the mainland bridge landing to the eastern bank of Cocytus, uses a raised span without piers in the channel, retains the actual elliptical hill profiles, animates the full Acheron and new tributary reaches with the shared clock, and adds a true-scale interactive map with optional water, road and relief layers. Reference elevations are scene design units, not historical heights. Added tests cover the bridge join, true-scale projection, mound radii and arc-length current sampling. This entry does not assert a new visual inspection or successful deployment.


## Art-directed regional detail pass

Adds site-specific native geometry for all 27 retained environments without moving their camera anchors, changing the water network or adding to the resident counts. New geometry is batched per cluster and material; decorative choices are not ancient-source claims. The new-location list is recorded separately in `NEXT-LOCATIONS.fa.md`. CI and actual browser checks are required; this entry does not assert their results.


## ۲ دسامبر ۲۰۲۶ — بررسی نامزد ترکیبی ۴٫۹ (منتشر نشده)

معیارهای REL-03 در [فهرست ارتقا](UPGRADE-BACKLOG.fa.md) ثبت شده‌اند. PRهای #10، #11، #12 و #14 آزمون‌های مستقل موفق دارند؛ [شواهد #10](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46831810824) شامل هر دو رندر، بررسی ساختار و منشأ فایل‌هاست. نتیجهٔ آزمون ترکیبی هنوز نامعلوم است. PR #13 و QA-04 و بازبینی تصویر مستقل پسوخه باز می‌مانند. اجرای محلی git با خطای DNS متوقف شد؛ موفقیت CI جداگانه جای اجرای ترکیبی یا بازبینی بصری نیست. شاخهٔ اصلی و pin عمومی تغییر نکرده‌اند.


### REL-03 — شاهد مرحلهٔ اول و ادغام VIS-07

در ۲ دسامبر ۲۰۲۶، head `79121eb64100fe7a2eb0b20fae40351cac58a052` از PR #15 در checkout آزمایشی `9eeda34` با [۲۷۱ آزمون و build موفق](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46840065741)، [۲۰۵ تصویر هر رندر و evidence موفق](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46840065826) و [تشخیص مستقل دوربین موفق](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46840065783) بررسی شد. این موفقیت به معنای رفع مشکل عملکرد یا بازبینی بصری نیست. PR #13 نیز پس از اجرای مجدد SVG [هر دو رندر موفق](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46817365994) دارد. سه فایل فنی قاب‌بندی PR #13 به‌صورت بدون تعارض با همان blobها و حفظ والد Git به نامزد ترکیبی افزوده شدند. آزمون‌های قبلی جای آزمون نامزد جدید را نمی‌گیرند. انتشار همچنان متوقف است.

### ۲ دسامبر ۲۰۲۶ — شکست‌های زیرساختی نامزد ۴٫۹ (هنوز منتشر نشده)

- PR #16، run 46860282016: دو job رندر موفق، بررسی تعداد ۲۰۵/۲۰۵ تصویر و ده داستان و شش کنترل برای هر رندر موفق، اما بررسی provenance شکست خورد (WebGL attempt 1 و SVG attempt 2). نتیجهٔ کلی شکست است.
- PR #17، run 46870569943: WebGL موفق، SVG در build با خطای native module lightningcss پیش از رندر شکست خورد؛ job evidence اجرا نشد. [native/build مستقل](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46870569824) موفق است.
- REL-03-CI: جداسازی artifactها با شمارهٔ تلاش، نصب پاک محدود و probe واقعی minifier در نامزد تازه. نتیجهٔ مرورگر و انتشار این اصلاح هنوز تأیید نشده. QA-04 و بازبینی بصری باز می‌مانند.


### ۲ دسامبر ۲۰۲۶ — شواهد PR #23 و QA-04-E

[۲۹۹ تست و build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46924042659) و [دو ماتریس ۲۰۵ تصویری و provenance](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46924042498) موفق؛ checkout `6dc7b308c4e4d168fc71970084cdb8be397bd684`، tree `3ebf99aba517d3ecb3491f9995d4799352d012ae` و تلاش ۱. فاصلهٔ دو checkpoint قفل مجدد و پایان assertion در SVG حدود ۳۱۸ ثانیه است؛ بازبینی بصری کامل و پایداری دستگاه واقعی هنوز تأیید نشده. سه آزمون مستقل QA-04-E با Raycaster شبیه‌سازی‌شده در Node موفق است؛ آزمون واقعی Three.js، build و مرورگر نامزد تازه هنوز اجرا نشده‌اند. انتشار انجام نشده است.


## شواهد رفع مانع fixture SVG — ۳ دسامبر ۲۰۲۶

نامزد PR #26 در head `2adcead60092aa863fdbb9a7adf5163e4dac8c4f`: [native](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46950740154) ۳۰۹ موفق، یک شکست (Ixion SVG: `projectionElement.cloneNode is not a function`)، build این workflow اجرا نشد؛ [مرورگر و evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46950740134) موفق. اصلاح صرفاً fixture آزمون و دو آزمون مستقل تازه است؛ نتیجهٔ محلی ۲/۲ با Node 22.16.0 و همان blob موتور. آزمون کامل و رندر head جدید هنوز تأیید نشده‌اند. انتشار انجام نشد.


## ۳ دسامبر ۲۰۲۶ — تأیید CI اصلاح fixture و جداسازی سطوح برشی

head دقیق PR #26 برابر `a1b1387dc984f7de2d10834b4ea49bdbb0fd4dc4`: [native/build 46961809347](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46961809347) در گزارش واقعی ۳۱۲ آزمون موفق، صفر شکست و build موفق؛ [مرورگر/evidence 46961809319](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46961809319) هر دو ماتریس ۲۰۵ تصویر و ۲۰۶ فایل معتبر برای هر رندر، تلاش ۱، checkout `25643b9c61a2695ef0122244ee599ab130d11057` و tree `22a60ff7657cb7c38a687c028a6447e102b2a8f0`. فاصلهٔ relock-damping تا camera-assertions-passed در SVG حدود ۲۵۲ ثانیه است؛ عملکرد دستگاه واقعی و منشأ کرش قبلی همچنان بازند. PR #8 در head `1232b8c` هنوز باز و رندر آن لغوشده، PR #9 در head `f702f801` باز و جداست. main `b596b77b17c442c6b2dbaf22c11c38b569cb628f` و gitlink عمومی `7c12161b31009faf20b0d0b72ae34ec0904be781` مستقیماً خوانده شدند؛ نسخهٔ main برابر 4.7.0 است.

در `passage-environments.js` سطح بالای جان‌پناه نزدیک در ارتفاع ۰٫۸۵ با عرض ۰٫۴۵، همان فضای پایهٔ دیوارهٔ بالاییِ بازسازی‌شده را اشغال می‌کرد؛ لبه‌های رنگی برش نیز در حالت داخل مرئی می‌ماندند. این سطح و لبه‌ها فقط برای نمایش برش لازم‌اند. سطح بالای جان‌پناه به mesh مجزا با همان مختصات/ماده منتقل شده و هر دو نوع سطح فقط در حالت section مرئی‌اند؛ دیواره، سقف، کف، مسیر، چهار تونل و پلکان تارتاروس حفظ می‌شوند. دو آزمون جدیدِ native برای WebGL/SVG، تعداد مثلث‌های سطح، خروج از مجموعهٔ مش‌های مرئی در داخل، بازگشت در برش و حفظ دیواره/طاق را می‌سنجند. این اصلاح، علت نوار عمودی VIS-09 را اثبات نمی‌کند؛ تصویر همان دوربین و اندازه و آزمون ترتیب ترسیم هنوز لازم است. DNS محلی GitHub در این اجرا ناموفق است؛ آزمون کامل اصلاح تازه و build و رندر آن هنوز اجرا نشده‌اند.

انتشار انجام نشده است. نتیجهٔ نامزد پیشین به اصلاح تازه تعمیم داده نمی‌شود.


### GEO-04-CUT-F — اصلاح قرارداد آزمون اتصال پس از تفکیک سطح (۳ دسامبر ۲۰۲۶)

**اولویت:** P0 / مانع انتشار · **وابستگی:** GEO-04-CUT، GEO-04-T، QA-01، REL-03 · **وضعیت:** اصلاح آزمون ثبت‌شدنی؛ CI و تصویر نهایی باز.

head `43eaca2b1204b18e27dc7f36b23a061d98d1640d` در [native 46973118617](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46973118617) با ۳۱۲ موفق و ۲ شکست (هر دو رندر، آزمون اتصال مقاطع، تاینارون: 4890 در برابر 5868 رأس) متوقف شد؛ build این workflow اجرا نشد. [مرورگر 46973118883](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46973118883) هر دو job ساخت/رندر و دروازه evidence موفق‌اند. این شکست با جداسازی ۶ رأس سقف جان‌پناه در هر مقطع سازگار است: ۱۶۳ مقطع × ۳۰ = ۴۸۹۰ و ۱۶۳ × ۶ = ۹۷۸؛ جمع ۵۸۶۸. آزمون قبلی هنوز فرض می‌کرد هر ۳۶ رأس در یک mesh باقی می‌مانند. قرارداد تعداد کل حفظ و تعداد دقیق هر mesh و اتصال رأس‌های داخلی/بیرونی و سقف هر دو سمت در دو قطعه مجاور جداگانه بررسی می‌شود؛ تحمل 8e-5، شمار ۸۶۷ اتصال و شرط پیچ‌ها بدون تغییر. کد تولید، هندسه، بودجه و دو آزمون تغییر حالت دست‌نخورده‌اند.

**معیار پذیرش:** تمام آزمون‌های قبلی و تقویت‌شده روی هندسه واقعی Three.js در هر دو رندر، build و شواهد کامل همان head؛ سپس بازبینی تصویر VIS-09. اجرای محلی کامل به علت DNS GitHub و نبود وابستگی Three.js ممکن نیست؛ آزمون native این اصلاح هنوز تأیید نشده. main و pin عمومی و PR #9 و صوت بدون تغییر؛ انتشار انجام نشده است.


### ۳ دسامبر ۲۰۲۶ — GEO-04-RIB / P0: خوانایی و تکیه‌گاه طاق‌های داخل تونل

head قبلی PR #27 برابر `df6403af69673da2fc700b8245cc4bfcc34c3c39` است. [native/build 46984114729](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46984114729) در log واقعی ۳۱۴ آزمون، صفر شکست و build موفق؛ [browser/evidence 46984114716](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46984114716) دو مجموعهٔ ۲۰۵ تصویر و ۲۰۶ فایل معتبر برای هر رندر، checkout `a88f4670e52e72e1e356070e7e030a62f3018a6c`، tree `0dd11fb5ecda008a869331faf7e0fcc70be4f76a`، تلاش ۱. دو ZIP واقعی با digest ثبت‌شدهٔ GitHub تطبیق داده شدند؛ پنج نمای walk از هر رندر بازبینی شدند. نوارهای روشن عمودی هنوز در SVG تاینارون و آورنوس دیده می‌شوند؛ WebGL دسکتاپ و SVG موبایل ابعاد/قاب متفاوت دارند، پس مقایسه اثبات قطعی منشأ نوار نیست.

نقص هندسی مستقل و مشخص: تابع arch مرکز پایهٔ طاق را در نیم‌عرض مسیر +۰٫۴۵ (۳٫۲۵) می‌گذاشت، اما ضخامت پایه ۰٫۶۴×۰٫۶۵ است؛ بیشتر پایه پشت دیوارهٔ داخلی در نیم‌عرض ۲٫۸ مدفون می‌شود و در زاویه‌های مورب فقط لبهٔ بسیار باریک ممکن است دیده شود. اکنون مرکز پایه و خط میانی قطعات قوس روی پروفیل داخلی موجود (نیم‌عرض ۲٫۸) قرار می‌گیرد؛ پایه حدود ۰٫۳۲ تا ۰٫۴۵۶ واحد در داخل دیده می‌شود. تعداد قطعات، مصالح، کف، طاق پوشاننده، مسیر، نقاط ورود و خروج، دوربین و پلکان تارتاروس تغییر نمی‌کنند. دو رگرسیون جدید از raycast واقعی روی مش‌های batched پایه در دو سمت و در ایستگاه‌های چهار تونل استفاده می‌کنند. اجرای محلی Three.js و build به علت DNS و نبود وابستگی ممکن نبود؛ CI و بازبینی تازه لازم است. این اصلاح هنوز رفع VIS-09 یا QA-04 را اثبات نمی‌کند.

main در `b596b77b17c442c6b2dbaf22c11c38b569cb628f` و gitlink عمومی realm در `7c12161b31009faf20b0d0b72ae34ec0904be781` باقی‌اند. PR #8 و #9، محتوا و صوت تغییر نکرده‌اند.

### ۳ دسامبر ۲۰۲۶ — GEO-04-RIB و نامزد اتصال چراغ

head `d1e150a9948814a5d9cfb7739efe2aa7457b2249` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46993665596) طبق log job 143867129023 با ۳۱۶ آزمون و صفر شکست و ساخت موفق بود؛ [رندر و evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/46993665550) هر دو موتور و ۲۰۵ capture برای هر رندر و اعتبارسنجی شواهد موفق دارد. checkout مرورگر `260aa8daa9a1d31cf8d8dd0d9c2f35c4ca379bc8` بود. زمان relock-damping تا camera-assertions-passed در SVG حدود ۲۵۳ ثانیه؛ این نتیجه FPS یا اثبات رفع کرش نیست. تصاویر تازه در این نوبت دانلود نشده‌اند؛ مرور تصویر قبلی PR #27 همچنان نشان‌دهندهٔ VIS-09 است. در اصلاح بعدی GEO-04-LAMP، پایهٔ چراغ به دیوارهٔ واقعی وصل و دو آزمون native افزوده شد؛ آزمون و رندر اصلاح تازه هنوز اجرا نشده‌اند. هیچ دروازه یا assertion ضعیف نشده است. نسخهٔ main 4.7.0 و pin عمومی `7c12161b31009faf20b0d0b72ae34ec0904be781` ثابت‌اند.


### ۳ دسامبر ۲۰۲۶ — کنترل نامزدهای هندسه و جهان زنده
PR #27 head `6124b3d8fa034fb9afea9f44995e39b3bf385cb6`: [native/build 47001968032](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47001968032) و [WebGL/SVG/evidence 47001968005](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47001968005) موفق. PR #28 head `829c453473ce51521816b93204d1a6c8f00ec401`: [native/build 47041575895](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47041575895) log job 144030951433: ۳۲۵ آزمون، ۳۲۵ موفق، صفر شکست، build موفق؛ [مرورگر/evidence 47041575925](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47041575925) هر سه job موفق. خطای fixture پیشین دیگر بازتولید نشده؛ این نتیجه پذیرش بصری همهٔ قاب‌ها یا آزمون چندزمانهٔ قایق یا انتشار نیست. main 4.7.0 و pin عمومی `7c12161b31009faf20b0d0b72ae34ec0904be781` مستقیماً خوانده شدند. PR #8 همچنان رندر لغوشده دارد و #9 جداست. اصلاح تازه GEO-04-CERBERUS نیازمند CI جدید است؛ هیچ آستانهٔ قبلی تغییر نکرده است.


### LIVE-01-QA — رفع ناسازگاری آزمون جهان زنده (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 برای شاخهٔ مستقل جهان زنده؛ **وابستگی:** LIVE-01، QA-01، REL-03، GEO-04-LAMP. **وضعیت:** اصلاح قرارداد fixture و پوشش دانشنامه؛ CI تازه باز، انتشار ممنوع تا پذیرش.

PR #27، head `6124b3d8fa034fb9afea9f44995e39b3bf385cb6`: [native/build 47001968032](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47001968032) طبق log واقعی ۳۱۸ آزمون موفق و صفر شکست؛ [WebGL/SVG/evidence 47001968005](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47001968005) هر سه job موفق. این نتیجه به معنی بسته‌شدن VIS-09 یا اثبات رفع کرش دستگاه واقعی نیست. PR #28، head `8c10bec876df020541105dda6ca1e25bd5e6933f`: [native 47003866663](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47003866663) ۳۲۳ آزمون، ۳۱۶ موفق، ۷ شکست؛ ۶ شکست ReferenceError برای livingStamp در چهار fixture که فقط بدنهٔ سازندهٔ واقعی را بدون مقدمهٔ ساعت اجرا می‌کنند؛ یک شکست قرارداد شمار ۴۱ شخصیت در مقابل ۴۲. build همین workflow اجرا نشد؛ [رندر/evidence 47003866747](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47003866747) هر دو رندر و evidence موفق بودند. چهار fixture زمان قطعی UTC 00:01:40 می‌گیرند؛ نه mock هندسه، نه حذف موجودات و نه تغییر آستانه یا assertion. این زمان در پنجرهٔ حضور هر سه روح رؤیا است. آزمون پوشش اکنون ۴۲ شخصیت/گروه را می‌خواهد و دقیقاً حفظ ۴۱ شناسهٔ قبلی، مدخل Oneiroi و پیوند دو منبع و زیستگاه را الزام می‌کند. مقایسهٔ JSON در دو head نشان داد هیچ شخصیت قبلی حذف یا تغییر نکرده؛ فقط یک مدخل و inhabitants در dream-gates اضافه شده است. ۴۲ مکان، ۵۶ منبع، ۱۰ داستان حفظ شده‌اند.

**معیار پذیرش:** تمام شش رگرسیون هندسه/دید بدون تضعیف و آزمون جدید شناسه/پیوند موفق؛ native/build کامل و WebGL/SVG/evidence روی head تازه؛ بررسی بصری VIS-09 در شاخهٔ انتشار جداگانه. DNS محلی github.com ناموفق و Three.js نصب نیست؛ آزمون native اصلاح تازه در این نوبت محلی اجرا نشده. main `b596b77b17c442c6b2dbaf22c11c38b569cb628f` نسخهٔ 4.7.0 و pin عمومی `7c12161b31009faf20b0d0b72ae34ec0904be781` مستقیماً تأیید شدند. هیچ تغییری در main، PR #27، #9 یا صوت اعمال نشده است.


### LIVE-01-FRAME — ساعت مستقل در fixture و مسیر واقعی فریم (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 برای شاخه جهان زنده · **وابستگی:** LIVE-01-QA، QA-01، REL-03 · **وضعیت:** اصلاح ثبت‌شدنی؛ CI تازه و پذیرش تصویر باز.

head `a85862281688d632c4d01e4bbfc0bacdf5a3e81f` از PR #28: [native 47025948699](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47025948699) طبق log job 143978771991، ۳۲۴ آزمون، ۳۲۲ موفق و ۲ شکست؛ build همان workflow اجرا نشد. [مرورگر/evidence 47025948691](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47025948691) موفق. دو شکست به ترتیب ۱۲ و ۶ برخورد دید بدن پسوخه با صندوق در sleep/awakening ثبت کردند. fixture فقط آرایهٔ animations را فراخوانی می‌کرد؛ از LIVE-01 به بعد این آرایه فقط ساعت محیط را اجرا می‌کند و دیگر myths.update را ندارد. پس replay در زمان صفر می‌ماند و probeها زمان ادعایی را نمی‌سنجند. این تشخیص علت آزمون نامعتبر است، نه اثبات رفع هر برخورد هندسی. اکنون updateAmbientWorld و updateWorldFrame همان ترتیب قبلی تولید را در نقطهٔ مشترک نگه می‌دارند و fixtureهای cosmic و world-sightlines همان dispatcher تولید را با UTC قطعی و زمان نسبی مستقل اجرا می‌کنند؛ fixture تاینارون نیز مسیر واقعی ساعت محیط را استفاده می‌کند. آزمون مستقل پسوخه جهش یک روز UTC با زمان داستان ثابت، پیشروی داستان، تغییر پیکره و replay را الزام می‌کند. هیچ probe، آستانه، شمار حداقل یا تعریف دید تغییر نکرده؛ هندسه و روایت دست‌نخورده‌اند.

**پذیرش:** native/build و ماتریس کامل هر دو رندر روی همین اصلاح؛ صفر شکست تمام probeهای واقعی و آزمون استقلال ساعت. بررسی تصویری VIS-09 و QA-04 واقعی همچنان لازم است. main نسخه 4.7.0 و pin عمومی `7c12161b31009faf20b0d0b72ae34ec0904be781` بدون تغییر؛ PR #8 head `1232b8c` با رندر لغوشده و PR #27 head `6124b3d` با دو workflow موفق، PR #9 جدا. DNS محلی github.com ناموفق؛ آزمون کامل Three.js محلی انجام نشده است.


### ۳ دسامبر ۲۰۲۶ — LIVE-01-SYNC / P0
**وابستگی:** GEO-04-CERBERUS، LIVE-01-FRAME، QA-01، REL-03. **وضعیت:** نامزد ترکیبی، CI و پذیرش تصویری باز.
PR #27 head `9acf9148b58ae710e163955825108d3c9fff6688`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47049318717) job 144056920967، ۳۲۰ آزمون موفق و صفر شکست، هر دو آزمون تماس چهار پنجه و build موفق. [رندر/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47049318725) هر سه job موفق؛ ۲۰۵ تصویر و ۲۰۶ فایل برای هر موتور، checkout da8287ddbb3ee23792e2e1fc4aed69e7bc94efab، tree 3030a669e52040917c51599de07194c513678b0a، attempt 1. PR #28 head `829c453473ce51521816b93204d1a6c8f00ec401` نیز [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47041575895) و [رندر/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47041575925) موفق است. با تغییر base، PR #28 غیرقابل ادغام شده بود. ادغام دووالدی فقط بخش دقیق اصلاح تکیه‌گاه سربروس، آزمون کامل آن بدون تغییر، و افزوده‌های سه مستند را روی شاخهٔ جهان زنده می‌آورد؛ سایر فایل‌های جهان زنده دست‌نخورده‌اند. معیار پذیرش: اجرای کامل native/build شامل آزمون‌های قبلی هر دو شاخه، دو ماتریس رندر و evidence همان نامزد ترکیبی، بازبینی تصویری سربروس و تونل‌ها و پایداری SVG؛ عدم تضعیف assertion. هنوز نه تست ترکیبی اجرا شده و نه بازبینی تصویر جدید. git ls-remote محلی به دلیل DNS ناموفق، Three.js محلی یافت نشد. main 4.7.0 در b596b77b17c442c6b2dbaf22c11c38b569cb628f و pin عمومی 7c12161b31009faf20b0d0b72ae34ec0904be781؛ PR #8 رندر لغوشده دارد. انتشار، صوت و شاخهٔ هندسی بدون تغییر.


### LIVE-01-MULTIDAY — کنترل قطعی زمان جهان (۳ دسامبر ۲۰۲۶)
**اولویت:** P1 · **وابستگی:** LIVE-01، LIVE-01-SYNC، QA-04 · **وضعیت:** چهار تست متمرکز Node موفق؛ CI نامزد تازه و آزمون واقعی مرورگر باز.
PR #28 head `a2e38134be3229861465ba5a915869150c8e47b2` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47065375626) ۳۲۷ آزمون موفق و صفر شکست؛ [دو رندر/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47065375620) ۲۰۵ تصویر و ۲۰۶ فایل در هر موتور، tree `88b7312a900983bb020b74f085a92b4ab64157da` و attempt 1. خطای fixture قدیمی رفع شده است.
در `tests/living-clock-multiday.test.mjs` نمونه‌های UTC تحویل مالک (۲۰،۴۵،۹۰،۱۱۵،۱۴۵ ثانیه)، ۱۴۴۰ چرخهٔ قایق با مرز موقعیت/جهت/پارو در سه روز ۲ تا ۴ دسامبر، ۱۰۸۰ پنجرهٔ رؤیا برای هر سه موجود (۳۲۴۰ نمونهٔ پنجره-موجود)، و توقف/ادامه پس از نیمه‌شب آزموده شدند. چهار تست روی Node 22.16.0 با blob واقعی `4d08c03139a438c3be9e047737055047b1e73700` و فایل تست blob `702a351496999b93f100d156119d904a77f7682f` موفق. هیچ کد تولید یا assertion پیشین تغییر نکرده است.
**پذیرش باقی‌مانده:** آزمون واقعی چند زمان در هر دو renderer، ثابت بودن فاز UTC حین seek داستان، تماس قایق با مسیر/آب، resume تب پنهان و reduced-motion، بودجه DOM/مثلث/حافظه. این چهار تست فقط منطق ساعت را تأیید می‌کنند نه هندسه یا رندر. git ls-remote محلی به دلیل DNS ناموفق؛ Three.js محلی در دسترس نیست. نسخهٔ عمومی 4.9.0 در commit `9acf9148` و [استقرار موفق](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/47070097803) ثابت است. جهان زنده و PR #9 جدا؛ صوت و Gemini بدون تغییر.


### LIVE-01-WATERLINE / LIVE-01-BROWSER — ۳ دسامبر ۲۰۲۶
**اولویت:** P0 تماس قایق با آب؛ P1 کنترل ساعت در رندر واقعی · **وابستگی:** LIVE-01-MULTIDAY، QA-04، GEO-04 · **وضعیت:** اصلاح و آزمون‌های جدید نامزد؛ اجرای CI و تصویر باز.
head پیشین PR #28 `508cdb64865ea73c7a3df5cacf688890d1b8bb09` با [native/build 47074350019](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47074350019) و [رندر/evidence 47074349997](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47074349997) موفق است. بررسی منبع: hull اکسترودشده ۰٫۳۸ واحد از y محلی صفر شروع می‌شود؛ ریشهٔ قبلی ۰٫۱۴ بالاتر از سطح آب با bob ±۰٫۰۵۵ قرار می‌گیرد و بنابراین امکان شکاف فیزیکی زیر بدنه وجود دارد. ریشه اکنون با آبخور ۰٫۱۰ زیر سطح آب قرار می‌گیرد؛ مختصات افقی، مدل، ریتم، مسیر، اسکله‌ها، جمعیت و داستان دست‌نخورده‌اند. دو رگرسیون جدید با هندسهٔ واقعی batched، پنج زمان تحویل مالک و نمونه‌های نیم‌ثانیه‌ای سه روز، تماس بدنه، خروج بالای بدنه از آب، فاصلهٔ ساحل و بازتولید منفی ارتفاع قدیم را می‌سنجند. آزمون مرورگری مستقل در هر دو renderer، با ساعت کنترل‌شده و API واقعی صحنه، پنج تصویر فاز قایق، تبدیل واقعی ریشه، seek پسوخه، reduced-motion، visibilitychange مصنوعی، بازگشت به UTC، شمار مسیرهای SVG/مثلث و شمارنده‌های CDP را ثبت می‌کند؛ جایگزین ماتریس کامل یا آزمون تب/گوشی واقعی نیست.
**معیار پذیرش:** همهٔ native/build و ماتریس کامل، دو job تشخیصی، بازبینی تصاویر و آزمون دستگاه واقعی؛ هیچ assertion قبلی ضعیف نشده. اجرای محلی به علت DNS و نبود Three.js ناموفق است؛ تست‌های تازه هنوز تأیید نشده‌اند. main در `cd01883f2528ea9209eff2561064db9318be3eb1`، نسخهٔ عمومی 4.9.0 در pin `9acf9148b58ae710e163955825108d3c9fff6688` حفظ شده. جهان زنده، صوت و PR #9 خارج از انتشار.


### LIVE-01-WATERLINE-F — اصلاح جمع‌کنندهٔ فاصله از ساحل (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** LIVE-01-WATERLINE، LIVE-01-BROWSER · **وضعیت:** اصلاح fixture؛ CI تازه باز.
head `a0d36ad069d1989c9b040945896f402cd6b93bae` در [native 47085131478](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47085131478) ۳۳۱ موفق از ۳۳۳ و دو شکست در WebGL/SVG (job 144179028752) دارد؛ ساخت این workflow تأیید نشده. مقدار اولیه maxBank=0 و Math.max باعث می‌شود حتی اگر تمام فاصله‌های علامت‌دار منفی و داخل رود باشند، نتیجه هرگز منفی نشود. اصلاح فقط مقدار آغاز را به -Infinity می‌برد و متناهی بودن هر سه اندازه و وجود رأس را الزام می‌کند؛ شرط سخت maxBank<0 و همهٔ نمونه‌های زمانی، اندازه‌گیری رأس، کنترل منفی ارتفاع قدیمی و سایر assertionها بدون تغییرند. چهار حالت محاسباتی مستقل Node (منفی، تماس صفر، خروج مثبت، آرایه تهی) موفق؛ اجرای Three.js محلی به علت DNS و نبود وابستگی ممکن نیست. این خطای آزمون علت شکست اولیه است، نه اثبات نبود برخورد واقعی پس از اصلاح.
[تشخیص مرورگر 47085131807](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47085131807) هر دو job Chromium 159 موفق: هر پنج فاز قایق، seek پسوخه بدون تغییر UTC متوقف، visibilitychange مصنوعی و بازگشت در ۴ دسامبر؛ زمان روایت فقط از ۱۵ به ۱۵٫۱۵ ثانیه در SVG و ۱۵٫۰۴۹۹ در WebGL رسید. [ماتریس کامل 47085131167](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47085131167) هر سه job موفق. دو ZIP تشخیص با SHA-256 اعلام‌شدهٔ GitHub مطابق‌اند (15708910220 و 15708442284)؛ ۱۴ تصویر بررسی شد. قایق در قاب کلی کوچک و تاریک است؛ این قاب‌ها برای تأیید دقیق آبخور کافی نیستند. نسخهٔ عمومی 4.9.0 در pin `9acf9148b58ae710e163955825108d3c9fff6688`، [Pages build/deploy](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/47070097803) موفق؛ شاخهٔ اصلی، pin، صوت و PR #9 تغییر نمی‌کنند.
**معیار پذیرش:** اجرای کامل آزمون هندسه و native/build همان head تازه، سپس مرورگر؛ هیچ assertion یا مهلتی تضعیف نشود. اگر فاصلهٔ واقعی مثبت باشد اصلاح مسیر/هندسه جداگانه لازم است.

### LIVE-01-SVG-PERF — هزینهٔ رندر و خوانایی قایق
**اولویت:** P1 · **وابستگی:** LIVE-01-BROWSER، QA-04 · **وضعیت:** اندازه‌گیری واقعی CI؛ بررسی باز.
در پنج نمونهٔ SVG با ۴۵۲۳۴ path، زمان گزارش‌شدهٔ رندر ۳۲۷ تا ۳۸۶ میلی‌ثانیه و JS heap حدود ۱۳۲ تا ۱۷۵ MB بود؛ پس از resume حدود ۲۰۲ MB و ۶۷۶۷۸۷ LayoutObjects. WebGL در همان نمونه‌ها ۷ تا ۲۲ ms بود. این شمارنده‌ها و نمونه‌ها اثبات نشت یا FPS دستگاه واقعی نیستند. معیار پذیرش: قاب نزدیک معتبر قایق و اسکله برای هر فاز در هر دو رندر، نمونه‌گیری تکراری با کنترل GC و شمار path/DOM و زمان رندر در چند چرخه و دستگاه واقعی؛ بدون کاهش وضوح یا حذف assertion. VIS-09 باز می‌ماند.


### LIVE-01-SVG-ATTR — کاهش تخصیص‌های موقت در آینهٔ SVG (۳ دسامبر ۲۰۲۶)
**اولویت:** P1 · **وابستگی:** LIVE-01-SVG-PERF، QA-04، QA-04-DOM · **وضعیت:** اصلاح محدود نامزد؛ CI و سنجش عملکرد باز.
head `0c368e928c8e7b188be4e76431dd3edf81254cb2` در [native/build 47094414424](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47094414424) طبق log job 144211453229 با ۳۳۳ آزمون موفق، صفر شکست و ساخت موفق؛ [ماتریس و evidence 47094414426](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47094414426) و [تشخیص دو موتور 47094414454](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47094414454) موفق‌اند. تشخیص SVG پنج نمونه با ۴۵۲۳۴ path، ۳۲۱ تا ۳۶۵ ms، heap پیش از GC از ۱۴۲۹۸۹۶۹۲ به ۲۱۰۲۴۸۲۰۰ بایت، و پس از resume ۲۳۱۶۷۱۵۲۴ بایت ثبت کرد. این اعداد اثبات نشت نیستند.
در مسیر معمول syncSvgPaths قبلاً برای هر path حفظ‌شده Array.from از attributes ساخته می‌شد. اکنون NamedNodeMap از انتها به ابتدا خوانده می‌شود تا حذف چند attribute متوالی هیچ موردی را جا نیندازد؛ حلقهٔ ورودی نیز با index و همان قواعد namespace خوانده می‌شود. ترتیب نقاشی، هویت DOM، geometry، منطق fallback و شمارندهٔ mutation تغییر نکرده‌اند. دو آزمون Node 22 روی تابع استخراج‌شده (فهرست زندهٔ attribute و ۴۵۲۳۴ path) موفق شدند؛ آزمون کامل Three.js محلی به دلیل DNS GitHub ممکن نیست. تشخیص مرورگری قبلی حفظ شده و نمونهٔ heap/DOM پس از GC صریح در شروع، هر فاز و resume افزوده شد؛ مقایسهٔ سرعت باید با لحاظ اثر GC انجام شود.
**پذیرش:** native/build کامل، دو ماتریس و evidence و تشخیص هر دو موتور همان head، عدم افزایش mutation و حفظ تمام تصاویر/رفتارها؛ بررسی heap پس از GC و تکرار چند چرخه، سنجش دستگاه واقعی و قاب نزدیک قایق باز است. هیچ آستانهٔ هندسی یا assertion مرورگری ضعیف نشد. main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` خوانده شدند؛ جهان زنده منتشر نشد. VIS-09 و صوت بدون تغییر.


### LIVE-01-SVG-REPLAY — مقایسهٔ حافظه در نمای ثابت و قاب نزدیک قایق (۳ دسامبر ۲۰۲۶)
**اولویت:** P1 · **وابستگی:** LIVE-01-SVG-ATTR، LIVE-01-SVG-PERF، LIVE-01-BROWSER، QA-04 · **وضعیت:** ابزار تشخیصی تازه؛ اجرای CI و بازبینی تصویری باز.
head دقیق پیشین `cef1c36f7086c40761d8b266e7316aa9db7a21ee`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47104281193) طبق log 144245801213، ۳۳۵ موفق، صفر شکست و ساخت موفق؛ [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47104281269) و [تشخیص هر دو موتور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47104281141) موفق. SVG در پنج نمونه ۴۵۲۳۴ path و ۳۳۷ تا ۳۷۶ ms داشت. heap پس از GC از baseline 115343088 به 116352644 بایت در آخرین فاز همان نما رسید (حدود ۰٫۹٪)؛ پس از seek و resume در نمای دیگر 121367732 بایت. LayoutObjects پس از GC در پنج فاز 47585 تا 47755؛ مقایسه با run بدون GC برای اثبات بهبود سرعت یا نبود نشت کافی نیست.
اکنون تشخیص مرورگر علاوه بر تمام assertionهای قبلی، ۱۵ نمونه در دو روز دیگر و بازپخش روز اول با نمای ثابت، ثبت heap/DOM قبل و بعد از GC، تطابق دقیق transform با پنج نمونهٔ اصلی و پنج تصویر نزدیک قایق را با کنترل عمومی zoom/pan ثبت می‌کند. قاب نزدیک از heading واقعی دوربین و مختصات ریشهٔ قایق محاسبه می‌شود؛ هیچ تغییر در هندسه، موتور، زمان یا انتشار ایجاد نشده است. دو آزمون مستقل برنامهٔ نمونه‌برداری و تبدیل pan اضافه شده‌اند. **پذیرش:** اجرای هر دو موتور و ماتریس کامل، تطابق پنج بازپخش، خوانایی واقعی آبخور/اسکله/پارو در تصاویر نزدیک، بررسی retained heap/DOM در نمای یکسان و تست دستگاه واقعی؛ هیچ assertion یا مهلتی کاهش/افزایش نیافته. DNS محلی GitHub ناموفق؛ اجرای مرورگری جدید تأیید نشده. main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` حفظ شدند؛ صوت و Gemini و PR #9 خارج از تغییر.


### LIVE-01-CAMERA-NOTICE — اعلام آخرین مختصات دوربین در حالت توقف (۳ دسامبر ۲۰۲۶)
**اولویت:** P1 · **وابستگی:** LIVE-01-SVG-REPLAY، CAM-01، QA-04 · **وضعیت:** اصلاح نامزد؛ CI تازه باز.
head `57145e73326d87dfbcca95b7fe0b2a9fef729d8d`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47115018911) و [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47115018856) موفق؛ [تشخیص زمان‌محور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47115018866) SVG موفق و WebGL در دومین قاب نزدیک با assertion `camera targets boat in world space` شکست خورد. هر دو گزارش ۱۵ نمونهٔ چندروزه و بازپخش را ثبت کرده‌اند. دو ZIP واقعی (15727115526 و 15726160348) با digest اعلام‌شده تطبیق داده شدند؛ هشت تصویر نزدیک/شکست بررسی شد. در نماهای اسکله بخش‌هایی از قایق پشت سکوی چوبی و معماری پنهان و آب تیره است؛ دید کامل آبخور پذیرفته نشده. heap پس از GC در SVG از 121291508 به 121483000 بایت در ۱۵ نمونهٔ نمای ثابت رسید، اما DOM از 72808 به 77545 node رسید و زمان رندر 336–635ms بود. نبود نشت یا بهبود FPS اثبات نشده.
بازبینی منبع یک نقص قطعی مستقل نشان داد: clearFocusForPan پیش از جابه‌جایی callback می‌دهد؛ فریم نهایی سریع WebGL ممکن است در مهلت throttle 85ms قرار گیرد و پس از توقف فریم دیگری برای ارسال مختصات جدید وجود نداشته باشد. اکنون فریم نهایی در حالت توقف و بدون پرواز دوربین، اعلان pending را قبل از aria-busy=false بدون throttle منتشر می‌کند؛ حرکت پیوسته همچنان محدود است. بازتولید سادهٔ محلی زمان‌بندی دو حالت موفق؛ دو تست رگرسیون روی کد واقعی نوشته شد. این علت محتمل شکست WebGL است، نه اثبات رفع آن؛ assertion، tolerance، timeout، مسیر قایق، هندسه و ساعت تغییر نکرده‌اند. **پذیرش:** native/build و ماتریس کامل و هر دو job تشخیص، همان شرط فاصلهٔ کمتر از ۰٫۵، پنج قاب نزدیک و بررسی دید واقعی اسکله، بدون تضعیف تست. برای پوشیدگی اسکله پس از تأیید، زاویهٔ مستقل خوانا و بررسی برخورد اسکله لازم است (LIVE-01-DOCK-VIEW / P1؛ وابسته به LIVE-01-CAMERA-NOTICE). DNS محلی GitHub ناموفق؛ اجرای Three.js محلی و رندر جدید انجام نشده. main و pin عمومی 4.9.0 و صوت دست‌نخورده‌اند.


### LIVE-01-DOCK-JOINERY — اتصال نرده و حذف هم‌پوشانی کف اسکله (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** LIVE-01-DOCK-VIEW، LIVE-01-WATERLINE، GEO-04 · **وضعیت:** اصلاح نامزد؛ CI و بازبینی تصویر باز.
head دقیق قبلی `a8abdc6a98010e521d4c509c36a368886020adde`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47125941608) طبق log 144322230122، ۳۳۹/۳۳۹ و صفر شکست و build موفق؛ [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47125941596) و [تشخیص هر دو موتور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47125941615) موفق. دو ZIP با digest GitHub تطبیق و ده قاب نزدیک (پنج برای هر رندر) بازبینی شدند. شرط هدف‌گیری دوربین اکنون عبور می‌کند، اما قایق در دو توقف مبدأ پشت کف اسکله و در مقصد پشت پلکان پنهان است. دو نقص قطعی مستقل در پارامترهای اسکله: عرض طولی تخته ۰٫۷۲ با فاصلهٔ مراکز ۰٫۶۸، هم‌پوشانی هم‌صفحهٔ ۰٫۰۴؛ انتهای بالایی تیرک در ارتفاع deck و زیر نرده در deck+۰٫۷۵، شکاف ۰٫۷۵. عمق تخته به ۰٫۶۶ کاهش یافت (درز ۰٫۰۲)، و بالای ۱۶ تیرک موجود تا مرکز نرده (+۰٫۸۵) بالا رفت، پایین تیرک در −۳ ثابت است. تعداد قطعات، مراکز، مصالح، اسکله، مسیر و ساعت قایق و دوربین ثابت‌اند. دو بررسی JS روی پارامترهای واقعی استخراج‌شده هر دو روی نسخهٔ قبلی شکست و روی اصلاح موفق شدند؛ تست‌های Node نوشته شدند. این بررسی آزمون مثلث یا رندر نیست؛ اجرای محلی Three.js به علت DNS GitHub ناموفق.
**معیار پذیرش:** دو تست تازه، native/build کامل، ماتریس کامل و تشخیص هر دو موتور همان head، بررسی تصویر اتصال نرده و درز کف. بدون کاهش assertion یا تغییر زمان. main و pin عمومی 4.9.0 و صوت بدون تغییر.
**LIVE-01-DOCK-CLEARANCE / P0 (باز، وابسته به LIVE-01-DOCK-JOINERY و LIVE-01-WATERLINE):** نقطهٔ مبدأ X=-101، Z≈63.865 در پهنهٔ پلان عرشهٔ موجود است؛ تصاویر پنهان‌شدن قایق را نشان می‌دهند، اما تقاطع دقیق مش قایق/کارون/پارو با تخته، تیرک و پلکان هنوز اندازه‌گیری نشده. معیار: برخورد واقعی مش‌ها یا تفکیک پوشیدگی از برخورد در تمام زمان‌های سه روز؛ در صورت برخورد اصلاح محدود محل پهلوگیری/مسیر یا پلکان با حفظ اتصال به آب و ساحل و تغییر هماهنگ تست‌ها؛ پنج قاب نزدیک و نمای مستقل خوانا در هر دو موتور. VIS-09 و QA-04 بازند.

 
### LIVE-01-DOCK-CLEARANCE — مسیر کنار اسکله (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** LIVE-01-DOCK-JOINERY، LIVE-01-WATERLINE، LIVE-01-DOCK-VIEW · **وضعیت:** اصلاح نامزد، پذیرش هندسه و رندر باز.
head پیشین `9c7ab4557ffa8cabfbc0858a250740e8d3254e9c`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47137156794) log 144362292973، ۳۴۱ آزمون موفق و صفر شکست و build موفق؛ [ماتریس و evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47137156799) و [تشخیص دو موتور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47137156844) موفق‌اند. از فراخوانی‌های واقعی قطعات دو اسکله (کف، تیرک، نرده، پاگرد و پلکان؛ ۳۲ قطعه در هر طرف)، حدهای X جهان −۹۷٫۴ و −۸۰٫۶ استخراج شدند. مسیر قدیم X=−۱۰۱ و −۷۷ در پلان اسکله بود و جداسازی تضمین نمی‌شد. شعاع محافظه‌کارانهٔ کل قایق از ابعاد قطعات ثابت و شعاع مفصل پارو ۴٫۱۹۰۲ واحد است؛ دو انتهای مسیر به X=−۹۲٫۹ و −۸۵٫۱ کنار سمت داخلی اسکله‌ها منتقل شدند. در مدل پارامتری، فاصلهٔ مثبت حداقل ۰٫۳۰۹۸ واحد از هر دو مجموعه حتی در تمام چرخش‌ها وجود دارد. اختلاف طرف رود، آبخور و زمان‌بندی UTC حفظ شده‌اند. این محاسبهٔ پارامتری اثبات رندر یا برخورد دقیق مثلث‌ها در مسیر قدیم نیست.
دو آزمون native جدید شعاع را از رأس‌های واقعی مش‌های batched بدنه، کارون و پارو استخراج می‌کنند و جدایی هندسی محافظه‌کارانه و ۱۵ نمونهٔ سه‌روزه را می‌سنجند. تشخیص مرورگری شرط مسیر X را با مختصات جدید تطبیق و شرط Z را نیز اضافه می‌کند؛ assertionهای زمان، توقف، دوربین و آبخور بدون تغییر. DNS محلی GitHub و registry npm ناموفق؛ Three.js محلی در دسترس نیست و این تست‌ها اجرا نشده‌اند.
**معیار پذیرش:** جدایی مثبت همهٔ مش‌های قایق و اسکله در هر جهت و زمان، native/build کامل، ماتریس و تشخیص هر دو رندر همان head، بازبینی قاب‌های نزدیک. این اصلاح هنوز ایجاد سطح سوارشدن قابل پیمایش را اثبات نمی‌کند؛ اختلاف ارتفاع پاگردها با آب و طراحی محل سوارشدن (LIVE-01-BOARDING / P0، وابسته به CLEARANCE) باز می‌ماند. VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` خوانده شدند؛ 4.9.0 منتشرشده، صوت و PR #9 بدون تغییر.

 
### LIVE-01-BOARDING-SUPPORT — اتصال سازهٔ کف و پلکان آکرون (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** LIVE-01-DOCK-CLEARANCE، LIVE-01-DOCK-JOINERY، LIVE-01-BOARDING · **وضعیت:** اصلاح نامزد؛ CI و تصویر تازه باز.
head قبلی `49f1bce5109f0f523393beac7e9d348e2268a414`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47148874527) طبق log job 144404428075، ۳۴۳ آزمون موفق، صفر شکست و build موفق؛ [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47148874516) و [تشخیص زمان‌محور هر دو موتور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47148874597) موفق. دو ZIP با SHA-256 ثبت‌شده تطبیق یافتند؛ ده قاب نزدیک بررسی شدند. قایق در پنج فاز هر دو موتور خواناتر و از پلان اسکله جدا است؛ در ۱۱۵ ثانیه روح در تصویر روی قایق می‌افتد (پوشیدگی تصویری، نه اثبات برخورد). آب هنوز بسیار تیره است.
نقص قطعی پارامتری: تردهای ۰٫۱۸ ارتفاع با اختلاف قائم ۰٫۳۵، شکاف ۰٫۱۷ دارند؛ تیر طولی زیر تخته‌ها و اتصال پلکان به آن نبود. در هر اسکله دو تیر طولی و دو تیر شیبدار چوبی اضافه شد؛ مجموع هشت قطعه. ترد، نرده، پایه، مختصات قایق، ساعت و مصالح موجود حفظ شدند. شاهد نقطهٔ مشترک مثبت برای هر تخته/تیر، تیر/پایه، تیر/شمشیری و هر ترد در آزمون افزوده بررسی می‌شود. اجرای متمرکز همان استخراج و سه تابع بررسی با harness JavaScript موفق، کنترل منفی منبع قبلی شکست مورد انتظار؛ حدود X از −۹۷٫۴/−۸۰٫۶ تغییر نکرد و شمار ۳۲ به ۳۶ قطعه در هر اسکله افزایش یافت؛ assertion تعداد در تست جدایی با حفظ تمام حدود و نمونه‌های قبلی هماهنگ شد. این محاسبهٔ پارامتری است نه آزمون کامل Three.js یا رندر اصلاح جدید.
**معیار پذیرش:** native/build کامل، ماتریس و تشخیص هر دو موتور همان head و بازبینی قبل/بعد تکیه‌گاه‌ها؛ حفظ جدایی قایق از تمام سازه‌ها، بدون تضعیف assertion. LIVE-01-BOARDING هنوز باز است: اختلاف ارتفاع و فاصلهٔ سوارشدن، اتصال پایه‌ها به بستر و امکان عبور از ساحل به قایق باید مستقل بررسی شوند. LIVE-01-DOCK-VIEW / P1: بررسی پوشیدگی روح در فاز برگشت و کنتراست آب، بدون حذف روح یا تغییر زمان بر اساس یک تصویر. VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` خوانده شدند؛ [Pages](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/47070097803) build/deploy موفق. جهان زنده در PR #28 و صوت و Gemini مستقل و بدون انتشار.


### LIVE-01-SHORE-THRESHOLD / GEO-04-PORTICO — آستانهٔ ساحلی و تکیه‌گاه ستون‌های آکرون (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** LIVE-01-BOARDING-SUPPORT، LIVE-01-DOCK-CLEARANCE، GEO-04 · **وضعیت:** اصلاح نامزد، CI و بازبینی تصویر تازه باز.
head پیشین `9ee42aceea09c54f5793ae7a7253ac2ce2b410be`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47160120453) طبق log job 144444954085، ۳۴۴ آزمون موفق، صفر شکست و build موفق؛ [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47160120155) و [تشخیص هر دو موتور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47160120135) موفق. دو ZIP واقعی با digest GitHub تطبیق یافتند و ده قاب نزدیک بررسی شدند. در فاز برگشت هم‌پوشانی تصویری روح و قایق و آب تیره هنوز دیده می‌شود؛ مسیر دسترسی به قایق تأیید نشده.
دو نقص مستقل: اختلاف تراز زمین هر ساحل (۰٫۶ / ۳٫۴) با روی پاگرد (۰٫۹۴۵ / ۳٫۷۴۵) برابر ۰٫۳۴۵ است؛ آستانهٔ سنگی روی ساحل آن را به دو ارتفاع ۰٫۱۷ و ۰٫۱۷۵ تقسیم می‌کند، ۰٫۱ واحد با پاگرد هم‌پوشانی سازه‌ای و ۰٫۱۳ واحد نفوذ در زمین دارد؛ عرض کمتر از پاگرد و در محدودهٔ X قبلی است. پایهٔ هر یک از ۹ ستون رواق ۰٫۰۵۵ واحد بالای کف بود؛ مرکز پایه ۰٫۰۷ پایین و طول ستون ۰٫۰۷ زیاد شد، تراز سرستون حفظ می‌شود و ۰٫۰۱۵ هم‌پوشانی با کف دارد. ۹ قطعهٔ سقف ۳٫۲۵ پهنا با فاصلهٔ مراکز ۳٫۲ داشتند (۰٫۰۵ هم‌پوشانی هم‌صفحه)، اکنون یک تیر پیوسته با همان حدهای بیرونی ۲۸٫۸۵. مصالح، مختصات قایق، ساعت، دوربین و روایت‌ها ثابت‌اند. بررسی پارامتری مستقیم فراخوانی‌های واقعی با harness JS موفق و کنترل منفی نبود آستانه شکست خورد؛ آزمون‌های افزوده شامل چندضلعی واقعی ساحل و تماس ستون/کف/تیر است. Three.js محلی در دسترس نیست (DNS GitHub ناموفق).
**پذیرش:** دو آزمون جدید، تمام native/build، دو ماتریس و تشخیص هر دو موتور همان head و تصویر تازه؛ شمار قطعات اسکله از ۳۶ به ۳۷ در هر سمت افزایش یافته، تمام کران‌ها و آزمون‌های جدایی قایق حفظ شوند. این کار سوارشدن از پلکان به بدنه یا رفع پوشیدگی روح را اثبات نمی‌کند؛ LIVE-01-BOARDING، LIVE-01-DOCK-VIEW، VIS-09 و QA-04 بازند. main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم خوانده شد؛ [استقرار 4.9](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/47070097803) موفق. صوت و Gemini و PR #9 بدون تغییر؛ شاخهٔ جهان زنده منتشر نمی‌شود.


### GEO-04-JUDGEMENT-THRONES — اتصال سازه‌ای سه تخت داوری (۳ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ CI و تصویر تازه باز.
head پیشین `5c56c85eab304697058e38fea8372ce6835bc48d`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47171833226) طبق log job 144486971181، ۳۴۶ آزمون موفق، صفر شکست و build موفق؛ [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47171833042) و [تشخیص هر دو موتور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47171833044) موفق. PR #8 ادغام‌شده، #9 باز و مستقل، main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم خوانده شدند.
در دادگاه سه داور، در مختصات محلی، فاصلهٔ زیر نشیمن تا سکوی آن ۰٫۳۸، زیر جای پا ۰٫۲۵۵، زیر پشتی ۰٫۰۸ و زیر دسته‌ها ۰٫۰۴ است. دو پایهٔ سنگی داخلی به هر تخت اضافه شد؛ پشتی و دسته‌ها بدون تغییر ارتفاع بالایی به اندازهٔ لازم پایین امتداد داده شدند. همهٔ قطعات قبلی، کف، ارتفاع نشیمن، جای پا، پیکره‌ها، دوربین، ساعت و مواد حفظ شدند؛ ۶ جعبهٔ جدید در مجموع. دو تابع آزمون جدید روی فراخوانی‌های واقعی منبع در harness JavaScript مستقل موفق شدند و هر دو روی منبع قبلی شکست مورد انتظار داشتند. آزمون کامل Node/Three.js، build و رندر اصلاح تازه هنوز اجرا نشده‌اند؛ این بررسی تماس پارامتری است نه برخورد مثلث یا تصویر. 
**پذیرش:** دو رگرسیون جدید و native/build و ماتریس کامل و تشخیص هر دو موتور همان head؛ بازبینی هر سه نمای دادگاه و حفظ خوانایی سه داور و HUD. در ادامه بررسی مستقل هم‌پوشانی تیرهای رواق دادگاه (GEO-04-JUDGEMENT-LINTELS / P0؛ معیار حذف هم‌پوشانی هم‌صفحه با حفظ تماس ستون‌ها و خط معماری)، LIVE-01-BOARDING و VIS-09 و QA-04 باز. شاخهٔ جهان زنده پیش‌نویس، بدون انتشار؛ صوت و Gemini تغییر نکردند.


### GEO-04-JUDGEMENT-LINTELS — پیوستگی تیرهای رواق دادگاه (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-JUDGEMENT-THRONES، GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ CI و تصویر تازه باز.
head پیشین PR #28 برابر `e576ee4f900efc37ddc33ed54f7ac301592cf14e`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47183300195) طبق log job 144528203771، ۳۴۸ آزمون موفق، صفر شکست و build موفق؛ [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47183299973) و [تشخیص زمان‌محور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47183300057) موفق. PR #8 ادغام‌شده؛ #9 باز و مستقل. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی realm `9acf9148b58ae710e163955825108d3c9fff6688` از API خوانده شدند.
۱۷ قطعهٔ تیر بیرونی دادگاه به دلیل اختلاف عرض/فاصله در طول رواق (۰٫۱ در طرفین و ۰٫۰۵ در عقب) و در دو گوشه هم‌پوشانی حجمی و هم‌صفحه داشتند. سه تیر پیوسته جایگزین شدند؛ تراز، ماده، امتداد عقب و انتهای جلویی، همهٔ ۱۷ ستون و سرستون، تخت‌ها و مسیر حفظ شدند. انتهای عقب تیرهای طرفین ۰٫۵ واحد کوتاه شد تا در z=-6.35 به تیر عقب برسند. اتصال گوشه در سطح مشترک و بدون هم‌پوشانی حجمی است. دو بررسی پارامتری با اجرای فراخوانی‌های واقعی منبع و تابع column در harness JavaScript موفق؛ کنترل منفی هندسهٔ پیشین به دلیل تداخل شکست خورد. این نتیجه آزمون واقعی Three.js یا رندر نیست؛ تصویر تازه در این نوبت بازبینی نشده.
**پذیرش:** اجرای دو آزمون جدید و native/build کامل و ماتریس هر دو موتور و تشخیص زمان‌محور همان head، تصویر قبل/بعد در سه نمای دادگاه و بررسی نبود درز مرئی یا تغییر خوانایی. GEO-04-JUDGEMENT-BENCHES / P0: بررسی مستقل هم‌پوشانی ردیف‌های سکوی جانبی و تماس کف با حفظ مسیر و ارتفاع؛ LIVE-01-BOARDING، VIS-09 و QA-04 باز. جهان زنده مستقل و منتشرنشده؛ صوت و Gemini بدون تغییر.


### GEO-04-JUDGEMENT-BENCHES — سکوهای جانبی دادگاه (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-JUDGEMENT-LINTELS، GEO-04 · **وضعیت:** اصلاح نامزد؛ پذیرش تصویری و CI تازه باز.
head پیشین `da212cf41f52d65312dad79c91f9d3ca08b19791`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47193700206) طبق log واقعی ۳۵۰ آزمون موفق، صفر شکست و build موفق؛ [ماتریس رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47193700254) و [تشخیص زمان‌محور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47193700267) موفق.
سه جعبهٔ هر سمت با عرض ۲٫۳ و گام ۰٫۷، شش تقاطع حجمی در مجموع داشتند؛ وجه‌های انتهایی هم‌صفحه بودند. حجم پلکانی به سه نوار مجاور با عرض ۰٫۷، ۰٫۷، ۲٫۳ تقسیم شد؛ مرز بیرونی، سه ارتفاع ۰٫۲۵/۰٫۴۸/۰٫۷۱، تراز پایه، مصالح و شش قطعه حفظ شدند. دو آزمون متمرکز روی فراخوانی‌های واقعی منبع در harness JavaScript موفق شدند؛ کنترل منفی منبع قدیمی آزمون عدم تداخل را شکست داد و آزمون پروفیل را گذراند. ۱۰۰۰ نمونهٔ پروفیل بدون اختلاف. آزمون Node کامل و رندر در این نوبت اجرا نشده؛ تماس با ستون‌ها/کف بیرون از مجموعهٔ سکو و وجه‌های داخلی مجاور مستقل‌اند.
**پذیرش:** دو رگرسیون، native/build و دو ماتریس و تشخیص هر دو موتور همان head، بازبینی سه نمای دادگاه برای درز، z-fighting و خوانایی. GEO-04-JUDGEMENT-FLOOR-CONTACT / P0 (باز، وابسته به BENCHES): تفکیک اتصال عمدی سکو به کف و ستون از سطح هم‌صفحهٔ ناخواسته با مش واقعی؛ حفظ عرض مسیر. LIVE-01-BOARDING، VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم خوانده شدند؛ جهان زنده در PR #28 پیش‌نویس و بدون انتشار، صوت و Gemini بدون تغییر.


### GEO-04-JUDGEMENT-FLOOR-CONTACT — اتصال نشانگرهای مسیر و کف دادگاه (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-JUDGEMENT-BENCHES، GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ native کامل و تصویر تازه باز.
head قبلی `f26c54edba24f103ad9be065c15ab3247c216ad9`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47205485230) طبق log job 144608354634، ۳۵۲ آزمون موفق، صفر شکست و build موفق؛ [ماتریس رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47205485811) و [تشخیص زمان‌محور](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47205485118) موفق. سه نشانگر مسیر در z=4.2 خارج از پله‌ها بودند و کف آن‌ها ۰٫۰۴۵ واحد محلی بالاتر از سطح اصلی y=0 قرار داشت. با حفظ سقف ۰٫۱۱۵، عرض، طول و جای آن‌ها، پایه تا −۰٫۰۱ امتداد یافت؛ ارتفاع جهان ۳٫۴ و مقیاس ۳٫۵ است. مسیر و ستون‌ها و نیمکت‌ها عوض نشدند. آزمون‌های متمرکز از فراخوانی واقعی steps/column/region در harness JavaScript: دو موفق؛ کنترل منفی نشانگر قدیمی شکست مورد انتظار و آزمون تکیه‌گاه موفق. سومین آزمون با هندسهٔ واقعی Three.js و شکل mainland، ۲۷ raycast روی footprint سه نشانگر را می‌سنجد؛ هنوز اجرا نشده (DNS GitHub محلی ناموفق، Three.js نصب نیست). تداخل عمدی پایهٔ ستون با سکو و اتصال کف پله‌ها با حجم نیمکت‌ها حذف نشده‌اند؛ این آزمون به معنای تأیید تمام سطوح یا z-fighting نیست.
**معیار پذیرش:** سه آزمون تازه، native/build، دو ماتریس و تشخیص هر دو رندر همان head، بازبینی سه نمای دادگاه، بررسی تماس و عدم پوشیدگی مسیر با مش واقعی. LIVE-01-BOARDING، VIS-09، QA-04 و بررسی سطوح مشترک دادگاه باز می‌مانند. main `cd01883f2528ea9209eff2561064db9318be3eb1`، gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` و استقرار Pages 47070097803 موفق مستقیم خوانده شدند؛ صوت/Gemini/PR #9 و انتشار بدون تغییر.


### GEO-04-THRESHOLD-TREADS — تکیه‌گاه پلکان ورودی (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ پذیرش رندر و آزمون native جدید باز.
head قبلی `cf7aebca7ea469b5cf7d72fd0baedd8ea10f25fe` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47215107282) طبق log job 144642444245 با ۳۵۵ آزمون موفق، صفر شکست، از جمله raycast نشانگر دادگاه، و build موفق؛ [ماتریس رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47215107417) و [تشخیص جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47215107456) موفق. پنج پلهٔ ورودی threshold کف معلق در y محلی ۰٫۰۱ تا ۰٫۳۷ داشتند. به جای افزودن مش‌های جدا، همان پنج جعبه تا y=-0.01 امتداد یافتند؛ سطح بالایی ۰٫۱۵ تا ۰٫۵۱، ارتفاع گام ۰٫۰۹، عرض ۳٫۳، طول ۰٫۶۵، رنگ و جایگاه قبلی حفظ شد. دو آزمون پارامتری روی اجرای واقعی قطعهٔ سازنده در JavaScript موفق؛ آزمون اول روی منبع قدیمی شکست مورد انتظار و آزمون دوم موفق. سومین آزمون Three.js با ۴۵ raycast روی شکل سرزمین جنوبی نوشته شد؛ محلی اجرا نشده، DNS GitHub و Three.js در محیط محلی در دسترس نیستند. **معیار پذیرش:** سه آزمون، native/build و هر دو موتور همان head، بازبینی نمای آستانه و اتصال جاده به نخستین پله؛ تماس مشعل‌ها و مسیر کامل از جاده مستقل و باز است. این تغییر ادعای رفع همهٔ موانع آستانه یا z-fighting ندارد. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم خوانده شدند؛ PR #28 پیش‌نویس و مستقل باقی می‌ماند. صوت/Gemini و PR #9 بدون تغییر.


### GEO-04-THRESHOLD-TORCH-BASES — تکیه‌گاه مشعل‌های ورودی (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-THRESHOLD-TREADS، GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ CI و تصویر تازه باز.
head دقیق قبلی `89f8cd228753b90a237f0643c547151a2f4cc76e`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47226537002) طبق log job 144682202441 با ۳۵۸ آزمون موفق، صفر شکست، از جمله ۴۵ raycast پلکان؛ build موفق. [ماتریس WebGL/SVG/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47226536978) و [تشخیص جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47226536925) موفق. ساقهٔ دو مشعل threshold از y=0.1 شروع می‌شود و کف زمین y=0 محلی است. دو پایهٔ سنگی ۰٫۵۶×۰٫۱۳×۰٫۵۶ با کف −۰٫۰۱ و سقف ۰٫۱۲ و هم‌پوشانی سازه‌ای ۰٫۰۲ با ساقه اضافه شدند؛ بدنه، شعله، فاز، جایگاه و عرض مسیر پلکان ثابت. دو آزمون متمرکز با اجرای قطعهٔ واقعی سازنده و تابع torch در JavaScript موفق؛ روی منبع قبلی آزمون تماس شکست مورد انتظار و آزمون حرکت موفق. آزمون سوم ۱۸ raycast هندسهٔ Three.js نوشته شده، اما محلی اجرا نشده (DNS GitHub ناموفق و Three.js نصب نیست). 
**معیار پذیرش:** سه آزمون تازه، native/build، ماتریس کامل و تشخیص هر دو موتور همان head؛ بازبینی تصویر مشعل‌ها و حفظ خوانایی مسیر، بدون تغییر سایر مناطق. اتصال راه موجود به نخستین پله و کف قطعات راه (GEO-04-THRESHOLD-ROAD / P0، وابسته به TREADS) هنوز باز؛ LIVE-01-BOARDING، VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم خوانده شدند؛ [استقرار 4.9](https://github.com/iAlirezaaa/iAlirezaaa.github.io/actions/runs/47070097803) موفق. شاخهٔ جهان زنده مستقل و منتشرنشده؛ صوت/Gemini و PR #9 بدون تغییر.

### GEO-04-THRESHOLD-ROAD — اتصال راه به پلکان (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-THRESHOLD-TREADS، GEO-04-THRESHOLD-TORCH-BASES، QA-01 · **وضعیت:** اصلاح نامزد، native و رندر تازه باز.
head پیشین `1232e0df97cc2918dbbdb36e21ad2d49ed0e40c5` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47235063524) طبق log job 144711864236: ۳۶۱ موفق، صفر شکست و build موفق؛ [ماتریس](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47235063508) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47235063511) موفق. راه قدیمی از جعبه‌های افقی ۰٫۱۰ ضخامت و ۳٫۴ طول در y=0.68 ساخته می‌شد؛ کف ۰٫۶۳ بالاتر از سرزمین ۰٫۶ و سطح‌های هم‌پوشان داشت. اکنون دو سطح پیوسته با ۲۲ مثلث، عرض ۷٫۴، دامنهٔ پایین‌تر از کف ۰٫۵۹، اتصال دقیق به لبهٔ اولین/آخرین پله در z=115.2375/103.8625 و y=1.125/2.385، و حفظ نقاط راه 117/91/77 و مادهٔ pale دارند. سطح میان پله‌ها حذف شد تا پلکان مالک مسیر باشد. شیب عقب تصمیم هنری برای حفظ اتصال موجود است؛ عبور واقعی از دروازه و برخورد سنگ‌ها هنوز تأیید نشده. کنترل مستقیم تابع واقعی JavaScript: ۲۲ مثلث، شش سطح رو به بالا، چهار لبهٔ داخلی مشترک، تماس دو لبه و عدم پوشش پلکان موفق. دو آزمون پارامتری و یک آزمون native با ۲۴ نمونهٔ raycast نوشته شد؛ DNS GitHub محلی ناموفق، native و build تازه اجرا نشده‌اند.
**معیار پذیرش:** سه آزمون و native/build و دو رندر و تشخیص همان head؛ تصویر از جلو و پشت و بررسی شیب، سنگ‌ها، محل اتصال راه‌های ساحلی و خوانایی دروازه. LIVE-01-BOARDING، VIS-09 و QA-04 همچنان باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیماً خوانده شدند؛ شاخهٔ جهان زنده و صوت/Gemini و PR #9 خارج از انتشار.

 
### GEO-04-AVENUE-PILLAR-CONTACT — ستون‌های مسیر تشییع (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ native و بازبینی تصویری تازه باز.
head قبلی `b5eb793c95f463266e340a074da3a6e634d44adc` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47242223858) طبق log job 144735708822: ۳۶۴ آزمون موفق، صفر شکست و build موفق، از جمله سه رگرسیون راه آستانه؛ [ماتریس و evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47242223842) هر دو رندر ۲۰۵ تصویر و ۲۰۶ فایل معتبر (checkout ad38bd56، tree 255fb07e)، [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47242223872) هر دو job موفق. تصویرها در این چرخه شخصاً بازبینی نشدند. در ۲۸ ستون مسیر، ۱۸ سرستون فاصلهٔ ۰٫۱۲۵ یا ۰٫۲۵ از ساقه و هر ۲۸ پایه فاصلهٔ ۰٫۰۱ از زمین داشتند. پایه تا ۳٫۳۹ امتداد داده شد؛ کف ساقه ۳٫۷ و سقف آن ۰٫۰۱ داخل سرستون است. ارتفاع سرستون، عرض، رنگ، تعداد مش‌ها، مسیر و تمام جایگاه‌ها ثابت‌اند. دو بررسی مستقیم سازنده با JavaScript موفق؛ کنترل منفی منبع قبلی شکست مورد انتظار و آزمون حفظ فرم موفق. سومین آزمون با ۲۵۲ raycast بر footprint پایه‌ها و زمین واقعی mainland نوشته شد؛ Three.js محلی نصب نیست و git ls-remote به علت DNS ناموفق بود.
**معیار پذیرش:** سه رگرسیون و native/build و دو رندر و تشخیص همان head؛ بازبینی تصویر ستون‌ها و بررسی عدم تداخل با مسیر و دیگر معماری. بررسی برخورد راه آستانه با صخره‌ها/دروازه، LIVE-01-BOARDING، VIS-09 و QA-04 همچنان باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و استقرار Pages 47070097803 (build/deploy موفق) خوانده شدند؛ خواندن مستقیم gitlink با fetch_file ممکن نبود. هیچ تغییر انتشار، صوت، Gemini یا PR #9 انجام نشد.


### GEO-04-MAINLAND-ROAD-DECKS — کف پیوستهٔ چهار راه اصلی (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04، GEO-04-AVENUE-PILLAR-CONTACT، QA-01 · **وضعیت:** اصلاح نامزد؛ native و بازبینی تصویری تازه باز.
head پیشین `ae968cef6431c5fe12007f937506411a71c7782f` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47250523506)، log job 144764845114: ۳۶۷ آزمون، صفر شکست و build موفق، شامل raycast ستون‌ها؛ [ماتریس/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47250523655) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47250523525) هر سه و هر دو job به‌ترتیب موفق‌اند. تصاویر در این نوبت شخصاً بازبینی نشدند. چهار راه غیرخط‌چین mainland از جعبه‌های ۳٫۴ واحدی در نمونه‌های اسپلاین ساخته می‌شدند؛ کف ۳٫۴۳ روی سرزمین ۳٫۴ فاصله داشت و سطوح هم‌ارتفاع امکان تداخل داشتند. اکنون چهار deck پیوسته با دو دیواره و دو انتهای بسته، کف ۳٫۳۹ و رویهٔ ۳٫۵۳، همان عرض/ماده/اسپلاین و با احتساب نقطهٔ انتهایی ساخته می‌شوند. مسیرهای خط‌چین عمدی و پلکان‌ها بدون تغییرند. دو آزمون مستقیم روی کد واقعی با منحنی ساده و fixture بدون Three.js موفق و کنترل منفی منبع قبلی ناموفق؛ آزمون سوم با منحنی واقعی و raycast زمین و رویه در هر مقطع نوشته شده اما محلی اجرا نشده (DNS GitHub ناموفق). این اصلاح تماس هندسی مسیر با سایر راه‌ها، تداخل در تقاطع‌ها، عبور واقعی از معماری و کیفیت رندر را اثبات نمی‌کند.
**معیار پذیرش:** سه آزمون و native/build و دو رندر و تشخیص همان head؛ بازبینی دید مسیرهای چهارگانه و بررسی تداخل با مسیرهای مجاور، خصوصاً اتصال راه نخست به اسکله/دروازه. LIVE-01-BOARDING، VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم از GitHub خوانده شدند. شاخهٔ مستقل جهان زنده؛ بدون تغییر انتشار، صوت، Gemini و PR #9.


### GEO-04-CERBERUS-COLONNADE — اتصال رواق‌های جانبی دروازهٔ سربروس (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-CERBERUS، GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ CI و تصویر جدید باز.
head قبلی `28607457b2b4c143e853d97f728b6a846983623a`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47258754963) طبق log job 144792656400، ۳۷۰ آزمون موفق، صفر شکست و build موفق؛ [ماتریس](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47258755032) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47258754944) موفق. در رواق‌های جانبی سربروس، ۱۰ تیر و ۱۰ پایه با عرض ۱٫۸۵ و گام ۱٫۸، در مجموع ۱۶ جفت هم‌پوشان داشتند. چهار قطعهٔ پیوسته جایگزین شدند؛ ۱۰ ستون و سقف تیرها و رویهٔ پایه و حدود بیرونی ثابت‌اند. کف پایه از ۰٫۰۰۵ به −۰٫۰۱ محلی منتقل شد. اجرای مستقیم قطعهٔ واقعی سازنده در JavaScript: تداخل ۱۶ به صفر در مجموعهٔ تیرها و پایه‌ها، هر ۱۰ ستون متصل به دو نوار، حفظ حدود و ارتفاع و مختصات؛ کنترل منفی منبع قبلی نقص را بازتولید کرد. دو آزمون رگرسیون پارامتری نوشته شدند؛ اجرای کامل native و تصویر تازه هنوز تأیید نشده (DNS GitHub محلی ناموفق، Three.js موجود نیست). تماس با جرزهای کناری و زمین واقعی و دید از دوربین هنوز نیازمند بررسی است؛ نفوذ سازه‌ای ستون در پایه حفظ شده است.
**معیار پذیرش:** native/build و دو ماتریس رندر و تشخیص جهان زنده همان head؛ بازبینی نمای دروازه، اتصال جرزها و تکیه‌گاه واقعی، عدم پوشش مسیر. LIVE-01-BOARDING، VIS-09، QA-04 و تقاطع راه‌های اصلی باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` از API خوانده شدند؛ شاخهٔ جهان زنده پیش‌نویس و منتشرنشده، صوت/Gemini و PR #9 بدون تغییر.


### GEO-04-CERBERUS-PEDESTALS — تکیه‌گاه جرزهای داخلی و مشعل‌های دروازه (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-CERBERUS-COLONNADE، GEO-04-CERBERUS، QA-01 · **وضعیت:** اصلاح نامزد؛ native و تصویر تازه باز.
head پیشین `764d1bc82604163d98805097b3b00f1575ec2910`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47265376946)، log job 144814586312: ۳۷۲ آزمون موفق، صفر شکست و build موفق. [رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47265376902) و [تشخیص جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47265376883) موفق؛ بازبینی شخصی تصاویر انجام نشد. پایهٔ دو جرز داخلی تاریک از y=0.2 به -0.01 محلی امتداد یافت، سقف 2.6 و سرپوش و عرض گذر ثابت. پای دو مشعل از لبهٔ سکوی بالا ۰٫۰۶ بیرون بود؛ z از 2.2 به 2.1 منتقل شد و حاشیهٔ مثبت ۰٫۰۴، ارتفاع، شعله و فازها حفظ شدند. دو رگرسیون پارامتری با اجرای منبع واقعی در JS موفق و هر دو در منبع قبلی شکست مورد انتظار؛ ۱۸ raycast تازه برای footprint دو جرز نوشته شده، اجرا نشده (DNS GitHub و Three.js محلی در دسترس نیست). معیار پذیرش: سه تست، native/build، هر دو رندر و تشخیص همان head؛ بازبینی نمای دروازه، تداخل با رواق/جاده و تکیه‌گاه جرزها. اتصال کامل مسیر سوارشدن، تقاطع راه‌ها، VIS-09 و QA-04 بازند. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` از GitHub خوانده شدند؛ نسخهٔ عمومی، صوت، Gemini و PR #9 بدون تغییر.


### GEO-04-CERBERUS-DENTILS — اتصال و تقارن تزئینات پیشانی (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-CERBERUS-PEDESTALS، GEO-04-CERBERUS-COLONNADE، QA-01 · **وضعیت:** نامزد اصلاح؛ CI و تصویر باز.
head پیشین `f0934c62eaf0fc74782ab05e1d3a3ae4211d2b63` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47273135028) طبق log job 144840342224: ۳۷۵ آزمون، صفر شکست و build موفق؛ [رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47273135060) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47273135188) موفق. پیشانی تیر مرکزی در z=1.75 پایان می‌یابد، پشت قطعات تزئینی z=1.76 بود. انتقال مرکز از 1.80 به 1.78، نفوذ 0.01 و برجستگی نمایان 0.07 ایجاد می‌کند. اجرای واقعی حلقهٔ قدیم فقط ۹ قطعه ساخت (خطای تجمع ممیز شناور)، حلقهٔ صحیح با شاخص صحیح ۱۰ قطعهٔ متقارن می‌سازد؛ ابعاد، ارتفاع و گام حفظ شدند. دو بررسی مستقیم سازنده در JS موفق و هر دو کنترل منفی شکست مورد انتظار؛ آزمون native شامل ۳۰ raycast نوشته شده و اجرا نشده (DNS GitHub ناموفق و Three.js محلی نصب نیست). **پذیرش:** سه رگرسیون، native/build و هر دو موتور همان head، بازبینی قاب نزدیک دروازه.
یافتهٔ مستقل GEO-04-CERBERUS-END-JOINT (P0، وابسته به COLONNADE): رواق تا x=14.325 ادامه دارد و جرز انتهایی از x=13.4 شروع می‌شود؛ برخورد احتمالی با ستون انتهایی و هم‌پوشانی 0.925 تیر/پایه نیازمند طراحی و آزمون مستقل است، نه ادعای رفع. پذیرش: حفظ شکل و مسیر، حذف هم‌پوشانی ناخواسته، کنترل تکیه‌گاه و رندر. LIVE-01-BOARDING، VIS-09، QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیماً خوانده شدند؛ صوت/Gemini و PR #9 و انتشار تغییر نکرده‌اند.


### GEO-04-CERBERUS-END-JOINT — اتصال انتهای رواق به جرز (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-CERBERUS-COLONNADE، QA-01 · **وضعیت:** نامزد اصلاح؛ CI و تصویر باز.
head پیشین `7f5b566b8746a17827a674339ae607ad2a3cbb98` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47280609766)، log job 144865009194: ۳۷۸ آزمون، صفر شکست و build موفق؛ [WebGL/SVG و evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47280609755) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47280609758) موفق. تصاویر شخصاً بازبینی نشدند. تیر و پایه تا x=14.325 و جرز از x=13.4، هم‌پوشانی 0.925 در هر اتصال؛ مرکز آخرین ستون دقیقاً روی وجه جرز بود. هر دو نوار تا 13.4 کوتاه شدند و پنج ستون هر طرف با فاصلهٔ منظم 1.65 (قبلاً 1.8) از 6.2 تا 12.8 قرار گرفتند؛ فاصلهٔ کامل سرستون انتهایی از جرز 0.166، ارتفاع تیرها و تعداد ستون‌ها و حدود کلی جرزها ثابت. پایهٔ جرز تا -0.01 امتداد یافت و ارتفاع بالای آن 6.3 حفظ شد. سه آزمون پارامتری اجرای مستقیم منبع در JS موفق و هر سه روی منبع پیشین شکست مورد انتظار؛ دو آزمون قبلی با قرارداد جدید به‌روزرسانی شدند و دو آزمون تازه (یکی شامل ۱۸ raycast واقعی زمین) اضافه شد. Three.js و build و رندر تازه محلی اجرا نشده‌اند: git ls-remote به علت DNS GitHub شکست خورد. **معیار پذیرش:** تمام native/build، دو ماتریس رندر و تشخیص جهان زنده همان head؛ بازبینی تصویر اتصال و عدم تداخل با مسیر. LIVE-01-BOARDING، تقاطع جاده‌ها، VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1`؛ commit انتشار ناشر `43359182c39270a4a49002f066a3e704217c5c01` pin `9acf9148b58ae710e163955825108d3c9fff6688` را ثبت کرده و مقایسه با main ناشر `f764d2b17632a62b53bf1f7b0e8dc36345a22a9b` (۳۰ commit بعد، ۲۴۹ فایل) تغییر realm نشان نداد. نسخه عمومی و صوت/Gemini و PR #9 دست‌نخورده؛ نامزد منتشر نشده.


### GEO-04-HORIZON-LINTELS — تکیه‌گاه رواق‌های دوردست (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ آزمون کامل و بازبینی تصویری باز.
head پیشین `88d9ca423d9567eca48c912ceeca01885e75a41d`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47288388540)، log job 144890553165: ۳۸۰ آزمون موفق، صفر شکست و build موفق؛ [ماتریس رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47288388305) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47288388234) موفق. تصاویر شخصاً بازبینی نشدند. در دو رواق دوردست، شش ستون کوتاه زیر تیرها بودند (هشت تماس ناقص در فراخوانی‌های تیر، فاصلهٔ سقف سرستون تا زیر تیر ۱٫۰۱۵)، و چهار هم‌پوشانی ۰٫۱ واحدی در تیرهای هم‌صفحه وجود داشت. شش ستون از ۵٫۱ به ۶٫۲ رسیدند؛ دو ستون منفرد کوتاه و همهٔ ۱۴ مختصات، شعاع، مصالح و ارتفاع تیر حفظ شدند. هشت تیر به چهار تیر ۷٫۵ واحدی تبدیل شدند، با حفظ حدود بیرونی و شکاف ۳٫۶ واحدی عمدی هر رواق؛ اتصال سرستون به زیر تیر ۰٫۰۸۵. دو آزمون پارامتری روی فراخوانی واقعی سازنده موفق؛ هر دو روی منبع پیشین شکست مورد انتظار. آزمون سوم با ۱۲ زوج raycast روی Three.js نوشته شده، محلی اجرا نشده (git ls-remote به علت DNS ناموفق). **معیار پذیرش:** سه رگرسیون، native/build و هر دو رندر و تشخیص همان head؛ بازبینی تصویر، بررسی زمین واقعی و عدم تداخل با جاده. LIVE-01-BOARDING، تقاطع راه‌ها، VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و مقایسهٔ ناشر `43359182c39270a4a49002f066a3e704217c5c01` تا `f764d2b17632a62b53bf1f7b0e8dc36345a22a9b` (۳۰ commit، ۲۴۹ فایل، بدون تغییر realm) خوانده شد؛ pin عمومی قبلی و صوت/Gemini و PR #9 خارج از تغییر. انتشار انجام نشده.


### LIVE-01-BOARDING-APPROACH — اتصال راه ساحل جنوبی به پاگرد آکرون (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-THRESHOLD-ROAD، LIVE-01-SHORE-THRESHOLD، LIVE-01-BOARDING · **وضعیت:** اصلاح نامزد؛ native و پذیرش تصویری تازه باز.
head قبلی `f13f5e448ee44aca5b0cd65e2a047485eed0b985`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47296252547)، log job 144916424244: ۳۸۳ آزمون موفق، صفر شکست و build موفق؛ [WebGL/SVG و evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47296252523) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47296253085) هر دو موفق. تصاویر شخصاً بازبینی نشدند. راه آستانه در (-110,0.73,77) پیش از آستانهٔ اسکله پایان داشت و مسیر مستقیم به مرکز اسکله از ستون‌های رواق عبور می‌کرد. مسیر انتهایی اکنون ابتدا پشت رواق می‌ماند و سپس با پهنای ۱٫۸ از دهانهٔ میان دو ستون به لبهٔ بیرونی آستانهٔ واقعی با ارتفاع ۰٫۷۷ و z تقریبی ۷۵٫۴۰۱ می‌رسد؛ شکاف با پاگرد حذف و کف در تراز ۰٫۵۹ حفظ می‌شود. دو تست هندسی پیشین با شمار جدید مثلث/لبه (۳۲ مثلث، ۱۰ رویه) و بدون حذف معیارهای اتصال پله‌ها به‌روزرسانی شدند؛ آزمون تازه، فراخوانی واقعی سازندهٔ آکرون را برای تطبیق لبه، ارتفاع، عرض و فاصله از ۹ ستون استخراج می‌کند. هر سه آزمون همگام با اجرای مستقیم منبع و بدنهٔ تست در JS موفق؛ کنترل منفی منبع قبلی در آزمون اتصال اسکله شکست مورد انتظار. Raycast موجود از تمام رویه‌ها اکنون بخش افزوده را نیز پوشش می‌دهد اما محلی اجرا نشده: git ls-remote به علت DNS ناموفق و Three.js نصب نیست؛ Chromium موجود است ولی برنامه و وابستگی‌های آن محلی موجود نیستند.
**معیار پذیرش:** اجرای native/build، ماتریس هر دو موتور و تشخیص جهان زنده روی همین نامزد؛ بازبینی مسیر پشت رواق و تکیه‌گاه واقعی و مسیر جمعیت. این اصلاح ورود به پاگرد جنوبی است نه اثبات سوارشدن به قایق، دسترسی شمالی یا برخورد تمام معماری. LIVE-01-BOARDING، تقاطع راه‌ها، VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1`؛ مقایسهٔ ناشر `43359182c39270a4a49002f066a3e704217c5c01` تا `f764d2b17632a62b53bf1f7b0e8dc36345a22a9b` (۳۰ commit، ۲۴۹ فایل) تغییر gitlink realm نشان نداد؛ pin `9acf9148b58ae710e163955825108d3c9fff6688` از patch انتشار تأیید شد، خواندن مستقیم gitlink ممکن نبود. نسخهٔ عمومی، صوت/Gemini و PR #9 بدون تغییر؛ نامزد منتشر نشده.


 
### GEO-04-CERBERUS-DOOR-TRIM — اتصال نوارهای دروازهٔ چوبی (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-CERBERUS، QA-01 · **وضعیت:** اصلاح نامزد؛ بازبینی تصویر و CI تازه باز.
head پیشین `238576c624ce57f35feacf2e2f5fcffa3a7c604a`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47305721156)، log job 144948083349: ۳۸۴ آزمون، صفر شکست و build موفق؛ [ماتریس رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47305721220) و [تشخیص جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47305721266) موفق. تصاویر شخصاً بررسی نشدند.
در دو لنگهٔ چوبی دروازهٔ سربروس، نوار قائم قرمز با مختصات جهان و بدون چرخش ساخته می‌شد. تبدیل مرکز و نیم‌عرض نوار به دستگاه محلی لنگه نشان می‌دهد در کد قدیم میان نوار و وجه چوب حدود ۰٫۰۷۳ واحد محلی شکاف وجود داشت. هر نوار اکنون از دستگاه محلی لنگه و زاویهٔ همان لنگه ساخته می‌شود: نفوذ ۰٫۰۱، برجستگی ۰٫۰۷، فاصله از انتهای لنگه ۰٫۰۵. ابعاد، موقعیت و زاویهٔ لنگه‌ها، ارتفاع و مصالح نوارها و شمار مش‌ها ثابت‌اند. دو رگرسیون با اجرای مستقیم فراخوانی‌های واقعی سازنده و بدنهٔ آزمون در JS موفق؛ آزمون تماس در منبع قدیم شکست مورد انتظار. این اجرای متمرکز جایگزین native کامل یا رندر نیست؛ git ls-remote محلی به علت DNS ناموفق بود.
**پذیرش:** native/build و هر دو ماتریس و تشخیص جهان زنده برای head جدید، تصویر نزدیک هر دو لنگه و کنترل عدم تداخل مسیر. LIVE-01-BOARDING، دسترسی شمالی، تقاطع راه‌ها، VIS-09 و QA-04 همچنان بازند. main `cd01883f2528ea9209eff2561064db9318be3eb1` و main ناشر `f764d2b17632a62b53bf1f7b0e8dc36345a22a9b` خوانده شدند؛ patch انتشار `43359182c39270a4a49002f066a3e704217c5c01` pin `9acf9148b58ae710e163955825108d3c9fff6688` را نشان می‌دهد؛ مقایسهٔ ۳۰ commit ناشر تغییر gitlink realm نشان نداد، اما دارایی‌های HadesRealm ناشر تغییر کرده‌اند، لذا همسانی محتوای عمومی با pin نیازمند بررسی مستقل است. نامزد منتشر نشده؛ صوت/Gemini و PR #9 دست‌نخورده.


### LIVE-01-BOARDING-NORTH-APPROACH (۴ دسامبر ۲۰۲۶)
پیش‌نیاز: head `06eea4afc86f516502f41cc2cabc4930dda99d5c`، [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47314040962) job 144976385852 با ۳۸۶/۳۸۶ و build موفق، [ماتریس](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47314040970) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47314041082) موفق. برای اصلاح تازه سه بررسی همگام فایل `tests/mainland-road-contacts.test.mjs` با اجرای JS/fixture سبک موفق؛ کنترل منفی روی کد قبلی اتصال شمالی را رد کرد. آزمون native جدید با ۲۸ raycast (به‌علاوهٔ نمونه‌های سه جادهٔ دیگر) نوشته ولی محلی اجرا نشده؛ DNS GitHub ناموفق. تصاویر نامزد جدید و رفتار جمعیت/سوارشدن هنوز بررسی نشده‌اند. معیارهای هندسی در backlog؛ pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` از API تأیید، انتشار تازه انجام نشده.


### GEO-04-TORCH-FLAME-CONTACT — اتصال شعله به کاسه در حرکت (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-THRESHOLD-TORCH-BASES، GEO-04-CERBERUS-PEDESTALS، QA-01 · **وضعیت:** نامزد اصلاح؛ CI و بازبینی تصویر تازه باز.
head قبلی `fb863b6781f076a4606e6a2a38c6f9699aee81ee`: [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47323617781)، log job 145009045634: ۳۸۷ آزمون موفق، صفر شکست و build موفق؛ [ماتریس رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47323617998) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47323617949) موفق. تصاویر شخصاً بررسی نشده‌اند. در سازندهٔ مشترک torch، تغییر مقیاس حول مرکز شعله و چرخش آن شکافی تا حدود ۰٫۰۸۵۴ واحد محلی در نمونه‌های ۰ تا ۵۰ ثانیه ایجاد می‌کرد. مرکز اکنون بر اساس نیم‌ارتفاع و زاویه جابه‌جا می‌شود تا مرکز پایه ۰٫۰۲ زیر لبهٔ کاسه بماند؛ مقیاس و فاز و زاویه و حالت اولیه و هندسه/مصالح/شمار مش ثابت. سه آزمون همگام فایل tests/threshold-torch-contacts.test.mjs با اجرای مستقیم JS و fixture سبک موفق؛ ۲۴۰۲ نمونهٔ زمانی برای دو فاز و کنترل منفی روی کد قدیم (یک شکست مورد انتظار). آزمون واقعی Three.js، مرورگر، عملکرد و تصویر جدید در این اجرا محلی انجام نشده‌اند.
**معیار پذیرش:** حفظ آزمون‌های قبلی، native/build و هر دو renderer و تشخیص جهان زندهٔ همان head؛ بررسی شعله و کاسه در قاب نزدیک آستانه و سربروس در حالت حرکت و توقف و reduced-motion. LIVE-01-BOARDING، تقاطع جاده‌ها، VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و main ناشر `f764d2b17632a62b53bf1f7b0e8dc36345a22a9b` و gitlink عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم از API خوانده شدند؛ تطابق فایل‌های سایت زنده در این اجرا تأیید نشده. هیچ انتشار یا تغییر صوت/Gemini یا PR #9 انجام نشده.


### LIVE-02-PROCESSION-JOINTS — پیوستگی مسیر دسته‌های ارواح (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** LIVE-01، GEO-04، QA-01 · **وضعیت:** اصلاح نامزد؛ CI و بازبینی واقعی حرکت باز.
head پیشین `f5201ff272cb855bd10fb78abb52dd3582bd296d` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47332267269) طبق log job 145038643165 با ۳۸۸ آزمون، صفر شکست و build موفق؛ [WebGL/SVG/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47332267245) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47332267191) موفق. تصاویر شخصاً بررسی نشده‌اند.
در تابع sampleProcession بردار عمود هر قطعه مستقل بود: در ۱۰ رأس داخلی شش مسیر، جابه‌جایی ناگهانی مرکز جانبی با فاصله نمونه‌گیری ۲×۱۰⁻⁷ تا ۲٫۲۱۴۳۳۴ واحد در court-procession و ۰٫۸۷۳۲۰۵ در waiting-shore اندازه‌گیری شد. اکنون مقطع مشترک هر رأس از میانگین دو بردار عمود ساخته و بین مقاطع درون‌یابی می‌شود. میانگین بدون نرمال‌سازی از گسترش عرض در پیچ جلوگیری می‌کند؛ مرکز مسیر، نقاط آغاز/پایان، شمار ۴۸۰۰/۱۶۳۰ و بودجه SVG ثابت‌اند. سه آزمون جدید در JS با اجرای منبع و بدنهٔ آزمون واقعی و assert سبک موفق؛ آزمون پیوستگی روی منبع قبلی شکست مورد انتظار داشت. این بررسی جایگزین native Three.js، آزمون برخورد هندسه یا رندر نیست. جهت بدن در رأس‌ها و برگشت هنوز می‌تواند ناگهانی باشد؛ سوارشدن واقعی، clearance ستون‌ها و اتصال راه‌ها نیز مستقل بازند.
**معیار پذیرش:** پیوستگی دوطرفه هر ۱۰ رأس برای سه lane؛ حفظ مرکز، ارتفاع و محدودهٔ جانبی، تکرارپذیری و ماندن جمعیت روی ساحل در چند زمان؛ native/build و دو renderer/evidence همان head و بازبینی حرکت از نزدیک. VIS-09 و QA-04 باز. main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` مستقیم از GitHub خوانده شدند. انتشار و صوت/Gemini و PR #9 تغییر نکردند.


### LIVE-02-PROCESSION-FACING — گردش پیوستهٔ ارواح (۴ دسامبر ۲۰۲۶)
**اولویت:** P1 · **وابستگی:** LIVE-02-PROCESSION-JOINTS، QA-01 · **وضعیت:** اصلاح نامزد، CI و بازبینی تصویر جدید باز.
نامزد قبلی `db7c9a4dccdc3f183e831a6fbefdccf5e45433ab` در [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47342634913)، log job 145074143414، ۳۹۱ آزمون موفق و صفر شکست و build موفق؛ [WebGL/SVG/evidence](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47342635111) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47342635097) موفق. این نتیجه پذیرش تصویری یا انتشار نیست.
جهت بدن قبلاً در ۱۰ رأس و هنگام برگشت مسیر تغییر ناگهانی می‌کرد (تا π رادیان در بازگشت). زاویه‌های قطعه‌ها اکنون یک‌بار unwrap و در محدودهٔ حداکثر ۱٫۲ واحد از رأس با smoothstep ترکیب می‌شوند؛ گردش انتها در محدودهٔ حداکثر ۰٫۹ واحد و بدون state جدید انجام می‌شود. محدوده‌ها به یک‌چهارم طول قطعات مجاور محدودند. موقعیت، سرعت، فاز، جمعیت و مسیر ثابت‌اند؛ وارونگی سرعت در انتها و برخورد با بناها و سوارشدن هنوز حل نشده‌اند. در اجرای همگام JavaScript از متن واقعی فایل‌ها، سه آزمون قبلی و سه آزمون جدید موفق؛ هر سه آزمون جدید روی کد قدیمی شکست مورد انتظار؛ 3618 نمونهٔ مختصات قدیم/جدید دقیقاً برابر. این اجرا از assert سبک استفاده کرد و native کامل/Three.js/مرورگر نیست. DNS محلی GitHub ناموفق بود.
**معیار پذیرش:** پیوستگی زاویه در ۳۸ مرز رفت/برگشت، جهت درست در میانهٔ قطعات، گردش کران‌دار و کوتاه‌ترین قوس در ±π، تکرارپذیری، حفظ مختصات، native/build و دو رندر و تشخیص جهان زنده برای head جدید، بازبینی حرکت نزدیک. P0 اتصال اسکله به قایق، clearance ستون‌ها و تقاطع‌ها همچنان مقدم‌اند. main `cd01883f2528ea9209eff2561064db9318be3eb1` و pin عمومی `9acf9148b58ae710e163955825108d3c9fff6688` از API مستقیم خوانده شدند؛ تطابق محتوای سایت زنده بررسی نشده. PR #8 ادغام‌شده، #9 مستقل؛ بدون انتشار یا تغییر صوت/Gemini.


### LIVE-02-SACRED-WAY-CLEARANCE — عبور ارواح از میان ستون‌ها (۴ دسامبر ۲۰۲۶)
**اولویت:** P0 · **وابستگی:** GEO-04-AVENUE-PILLAR-CONTACT، LIVE-02-PROCESSION-JOINTS · **وضعیت:** اصلاح نامزد، CI و پذیرش تصویری باز.
در head `44a6aa63364d14e8fbb2a2c5178a86e57b5eef51` سه workflow [native/build](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47353295679)، [رندر](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47353295819) و [جهان زنده](https://github.com/iAlirezaaa/HadesRealm/actions/runs/47353295765) موفق‌اند؛ تصاویر در این نوبت بازبینی نشدند. اجرای مستقیم منبع population-plan و فراخوانی واقعی سازندهٔ ۲۸ پایه در JS نشان داد ۱۶۴۱ از ۴۲۰۲۱ نمونهٔ محدودهٔ lane با حریم ۰٫۴ برخورد می‌کنند؛ ۱۳۶ از ۲۹۷۰ نمونهٔ زمانی ارواح نیز برخورد داشتند. دو نقطهٔ داخلی مسیر sacred-way به z=11 و 5.7 منتقل شدند؛ عرض ۱۰، دو انتها، سرعت ۰٫۶، شمار ۳۳۰ و کل ۴۸۰۰ حفظ شدند. پس از اصلاح در همان نمونه‌ها صفر برخورد؛ کمینهٔ فاصلهٔ آزاد پس از حریم بدنه ۰٫۶۰۴ و ۰٫۶۴۱. دو تست node نوشته شده‌اند؛ این اعداد حاصل اجرای مستقیم منبع در JS هستند، نه اجرای native runner یا رندر. **معیار پذیرش:** دو رگرسیون، native/build و هر دو رندر و تشخیص همان head؛ بازبینی تصویری عبور نزدیک ستون‌ها، اتصال به سنگفرش و سایر موانع. مسیر جدید روی زمین اصلی است ولی تطابق کامل با سنگفرش و سایر موانع هنوز باز. LIVE-01-BOARDING، تقاطع راه‌ها، VIS-09 و QA-04 باز. شاخهٔ main `cd01883f2528ea9209eff2561064db9318be3eb1` و PR #8 ادغام‌شده و #9 پیش‌نویس خوانده شدند؛ خواندن مستقیم gitlink عمومی در این نوبت خطا داد، pin ثبت‌شده قبلی `9acf9148b58ae710e163955825108d3c9fff6688` است. هیچ انتشار یا تغییر صوت/Gemini و PR #9 انجام نشد.
