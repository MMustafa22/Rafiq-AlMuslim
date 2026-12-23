# اختبارات رفيق المسلم

## اختبار الوقفة الطويلة مع الصوت على صفحة مشتركة

`test-longpause-shared.mjs` يشغّل `quran.html` في Chrome حقيقي (بدون إعادة تحميل الصفحة) ويتأكد من الآتي:

1. تشغيل سورة النساء من الفهرس بصوت فعلي يتقدم.
2. الصوت يمر بآية 175 ثم يكمل بالتشغيل إلى آخر آية 176 على الصفحة المشتركة 106.
3. الصفحة تبقى 106 والسورة النساء أثناء التشغيل.
4. إيقاف مؤقت من زر الإيقاف ثم وقفة طويلة (5 دقائق افتراضيًا: `LONG_PAUSE_MS=300000`).
5. الاستكمال من زر التشغيل، ثم وقفة طويلة أخرى والاستكمال من «استكمال من آخر آية مسموعة».
6. السورة تبقى النساء (4) والصفحة 106، ولا يُطلب ملف صوت سورة المائدة `005.mp3`.
7. ملف مدته المعلنة أطول من الفعلية: سورة الفاتحة `001.mp3` بياناتها الفعلية 3 ثواني والاختبار يعلن مدتها 300 ثانية (بمطابقة `duration` على عنصر الصوت)؛ بعد محاولتين failover على نفس الموضع يجب أن ينتقل تلقائيًا للسورة التالية (البقرة `002.mp3`) بدون دورة لا نهائية.

### التشغيل

```bash
cd tests
npm install
node test-longpause-shared.mjs
```

- يتطلب Chrome مثبتًا. المسار الافتراضي حسب النظام: ويندوز `C:/Program Files/Google/Chrome/Application/chrome.exe`، ماك `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`، لينكس `/usr/bin/google-chrome`، ويمكن تغييره بمتغير البيئة `CHROME_PATH`.
- الصوت مكتوم (`--mute-audio`) والاختبار يخدم WAV صامتًا مكان طلبات الـ mp3، فلا يحتاج إنترنت للصوت.
- متغيرات اختيارية: `RFQ_TEST_PORT` (افتراضي 8899)، `LONG_PAUSE_MS` (افتراضي 300000 = 5 دقائق)، `RFQ_APP_DIR` (افتراضي مجلد `app`).
- الوقفة الطويلة الافتراضية 5 دقائق؛ الاختبار الكامل يستغرق حوالي 10 دقائق ونصف لأن الوقفة تتكرر مرتين.
- الاختبار يرجع كود خروج 0 لو كل الفحوص نجحت.

## اختبار بقاء التحميلات مع التحديث

`test-update-keeps-downloads.mjs` يشغّل `index.html` في Chrome مع service worker حقيقي ويتأكد من الآتي:

1. حفظ ملفات تجريبية في كاشات التحميلات: `quran-mushaf-v1`، `quran-data-v1`، `rafiq-adhkar-quran-v1`، `rafiq-adhkar-quran-voice-v1`، `rafiq-media-lazy-v1`، `rfq-translations-v1`، مع مفاتيح localStorage.
2. عمل تحديث فعلي للـ service worker (إصدار جديد): كاش الواجهة القديم يتشال وكل التحميلات وlocalStorage تفضل موجودة.
3. الصوت المحفوظ (القرآن والأذكار) يتقدّم من الكاش عبر الـ service worker.
4. رسالة `CLEAR_ALL_CACHES` و«إصلاح التطبيق» ما يمسحوش أي تحميل.

### التشغيل

```bash
cd tests
npm install
node test-update-keeps-downloads.mjs
```

نفس متغيرات البيئة: `CHROME_PATH`، `RFQ_TEST_PORT`، `RFQ_APP_DIR`.

## اختبار إشعارات الصلاة بساعة وهمية (بدون Chrome)

`test-notifications-fake-clock.mjs` يحمّل `prayer-window.js` و`sw-rafiq.js` في Node (vm) بساعة وهمية وتخزين وهمي ويتأكد من:

1. نافذة وقت الصلاة (مثال القاهرة 14:59: الظهر مغلق والعصر مفتوح).
2. `postAfter = max(postAzanMinutes, iqamaDelayMinutes + 10)` (إقامة 15 ← تذكير 12:25 وليس 12:15، إقامة 25 ← 12:35، تذكير 30 ← 12:30).
3. زر «صليت ✅» موجود على إشعار التذكير فقط، و`prayed-<YYYYMMDD>-<prayer>` يمنع جدولة/إرسال التذكير.
4. `_checkAndNotify` بدون TimestampTrigger: 12:15 إقامة فقط، 12:26 تذكير، 12:26 مع prayed لا تذكير، 14:59 لا إشعار ظهر.
5. `notificationclick` بزر `prayed` يخزّن `prayed-20261223-dhuhr`.

### التشغيل

```bash
cd tests
node test-notifications-fake-clock.mjs
```

لا يحتاج Chrome ولا إنترنت. متغير اختياري: `RFQ_APP_DIR` (افتراضي مجلد `app`). نفس الاختبار متاح ضمن `npm run test:notifications`.
