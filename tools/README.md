# أدوات الصيانة

## فحوص الإصدار قبل النشر
- `node tools/preflight.mjs [مسار APK]` — يتحقق من: تطابق `version.json` و`files/VERSION` و`AndroidManifest` في آخر `_stage`، و`SW_VERSION`/`VERSION_HASH`، وتوحيد `?v=` لكل ملف (لا تعارض بين الصفحات والسكربتات) وتطابق كل روابط `?v=` في HTML/JS/CSS مع `STATIC_FILES_RAW` حرفيًا وبلا تكرار، وعدم وجود روابط HTML بدون `?v=` لملفات الـ SW تستخدم `?v=`، وعدم وجود كود فحص تحديث ميت (`UPDATE_CHECK_FILES`/`startUpdateChecker`)، وإصدار `rafiq-extras.js`، ثم فحوص APK (package/versionCode/versionName، بصمة الشهادة مقابل `files/KEY-BACKUP.txt`، توقيع v2+v3، `zipalign -c -p 4`)، ووجود APK واحد فقط في `app/`، ونظافة حزمة Cloudflare، وتطابق `files/RELEASE.json` إن وُجد.
- `node tools/bump-version.mjs <versionName> [versionCode]` — يرفع رقم الإصدار مرة واحدة في `version.json` و`files/VERSION` و`AndroidManifest.xml` (مع إعادة تسمية مجلد `_stage`) و`sw-rafiq.js` و`rafiq-extras.js` و`index-part-08.js`، ويضيف تحويل الاسم المرقّم في `app/_redirects`. لا يغيّر أرقام `?v=`؛ إذا عدّلت ملفًا فزد `?v=` في كل مراجعه وفي `STATIC_FILES_RAW`، و`preflight` يفشل تلقائيًا لو لم تتطابق.

- **استضافة APK:** Cloudflare Pages يرفض أي ملف أكبر من 25MiB، لذلك APK لا يُوضع داخل `app/` ولا داخل أي أرشيف؛ يُرفع على GitHub Releases باسم `Rafiq-AlMuslim.apk` (رابط `https://github.com/MMustafa22/Rafiq-AlMuslim/releases/download/v<الإصدار>/Rafiq-AlMuslim.apk`)، و`_redirects` لا يحتوي أي روابط APK — التحميل يجري مباشرة من Releases، و`/download.html` يحوّل 302 إلى `https://github.com/MMustafa22/Rafiq-AlMuslim/releases/latest`. عند إصدار جديد: أنشئ Release وارفع الـ APK، ثم حدّث رابط الإصدار في في `_redirects`، و`preflight` يتحقق من ذلك.
- **استضافة صوت الأذكار:** ملفات الأذكار الموحّد الكبيرة (`sabah.mp3` / `masaa.mp3` / `nomas.mp3`) ليست داخل `app/`؛ هي في مستودع عام منفصل `MMustafa22/Rafiq-AlMuslim-Audio` وتُقرأ من `https://raw.githubusercontent.com/MMustafa22/Rafiq-AlMuslim-Audio/main/audio/merged/<name>.mp3` (تدعم Range وCORS). روابطها في `adhkar-merged.js`، وتُخزَّن أوفلاين عند الطلب من لوحة «📥 الأذكار بدون إنترنت» في كاش `rafiq-adhkar-quran-v1`، والـ SW يخدمها من الكاش (مع Range) عبر `_serveSavedAudio`. عند تغيير ملفات الصوت: ارفعها لنفس المستودع ثم زد `?v=` لـ `adhkar-merged.js` إن تغيّر الجدول.
> ملاحظة: `preflight.mjs` و`bump-version.mjs` يفترضان هيكل المشروع `<root>/app` و`<root>/files` و`<root>/.work/_stage-*` و Android build-tools (لـ `preflight`)؛ لا يعملان من أرشيف GitHub لوحده لأن الأرشيف لا يحتوي `files/` و`.work/`.
- `powershell -File tools/verify-bundles.ps1` — يقارن محتوى الويب في الأرشيفات الثلاثة (cloudflare / full-source / github) مع `assets/www` داخل الـ APK، ويتحقق من بصمة APK داخل أرشيفَي apk وgithub ومن `version.json` و`AndroidManifest`.
- `powershell -File tools/run-release-checks.ps1` — يشغّل الاثنين ثم اختبارات Chrome الحقيقية (`test-longpause-shared.mjs` و`test-update-keeps-downloads.mjs`) تلقائيًا، مع تثبيت `puppeteer-core` إن لزم. استخدم `-SkipChrome` لتخطي اختبارات Chrome.
- `files/RELEASE.json` — يُنشأ مع كل إصدار ويحتوي رقم الإصدار، بصمة APK وحجمه، بصمة الشهادة وصلاحيتها، إصدار الـ service worker، وبصمات الأرشيفات والملفات.

## فحص الروابط (`check-links.mjs`)
يفحص الروابط الخارجية، وخادم كل قارئ، وتوقيتات mp3quran (ويتحقق من جدول `MP3QURAN_READ_ID`)، ومصادر صور المصحف.

```bash
node tools/check-links.mjs                      # فحص كامل (يحتاج إنترنت)
node tools/check-links.mjs --only=archive.org   # مضيف بعينه
node tools/check-links.mjs --max-per-host=60    # عيّنة سريعة
node tools/check-links.mjs --skip-generic       # القرّاء والتوقيتات والصور فقط
```
التقرير في `reports/link-report.md` و`reports/link-report.json`.
كود الخروج: `0` سليم، `1` فيه ميت، `2` لا اتصال كافٍ للحكم.

الفحص الدوري التلقائي: `.github/workflows/link-check.yml` (كل أحد، ويفتح Issue عند وجود روابط ميتة).
بدون GitHub: أضف في cron على أي سيرفر: `0 5 * * 0 cd /path && node tools/check-links.mjs`.

### كيف تتصرف مع النتيجة
- **قارئ لا تعمل ملفاته:** غيّر `server` في مصفوفة `RECITERS` داخل `quran.html` أو أخفِ القارئ.
- **توقيت غير صالح:** صحّح رقمه في `MP3QURAN_READ_ID` داخل `quran-audio-sync.js` (يرجع التطبيق للتقدير تلقائيًا حتى ذلك الحين).
- **رابط archive.org ميت:** ابحث عن نسخة بديلة أو احذف الحلقة من فهرس الخواطر.
