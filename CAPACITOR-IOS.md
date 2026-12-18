# iOS (Capacitor) — إعداد (يتطلب macOS + Xcode)

1. `npm i @capacitor/core @capacitor/cli @capacitor/ios`
2. `npx cap init "Rafiq AlMuslim" com.rafiq.almuslim --web-dir .`
3. `npx cap add ios`
4. `npx cap sync ios`
5. `npx cap open ios` → بناء/توقيع في Xcode.

ملاحظة: iOS Safari يدعم PWA (إضافة إلى الشاشة الرئيسية) بدون Capacitor. Capacitor يُستخدم للوصول الأصلي (إشعارات، خلفية).
