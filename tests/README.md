# اختبارات رفيق المسلم

## اختبار الوقفة الطويلة مع الصوت على صفحة مشتركة

`test-longpause-shared.mjs` يشغّل `quran.html` في Chrome حقيقي (بدون إعادة تحميل الصفحة) ويتأكد من الآتي:

1. تشغيل سورة النساء من الفهرس بصوت فعلي يتقدم.
2. الصوت يمر بآية 175 ثم يكمل بالتشغيل إلى آخر آية 176 على الصفحة المشتركة 106.
3. الصفحة تبقى 106 والسورة النساء أثناء التشغيل.
4. إيقاف مؤقت من زر الإيقاف ثم وقفة طويلة (21 ثانية).
5. الاستكمال من زر التشغيل، ثم وقفة طويلة أخرى والاستكمال من «استكمال من آخر آية مسموعة».
6. السورة تبقى النساء (4) والصفحة 106، ولا يُطلب ملف صوت سورة المائدة `005.mp3`.

### التشغيل

```bash
cd tests
npm install
node test-longpause-shared.mjs
```

- يتطلب Chrome مثبتًا. المسار الافتراضي: `C:/Program Files/Google/Chrome/Application/chrome.exe`، ويمكن تغييره بمتغير البيئة `CHROME_PATH`.
- الصوت مكتوم (`--mute-audio`) والاختبار يخدم WAV صامتًا مكان طلبات الـ mp3، فلا يحتاج إنترنت للصوت.
- متغيرات اختيارية: `RFQ_TEST_PORT` (افتراضي 8899)، `LONG_PAUSE_MS` (افتراضي 21000)، `RFQ_APP_DIR` (افتراضي مجلد `app`).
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
