# انتشار Aster روی Vercel و کافه‌بازار

## ۱. دیتابیس Turso (الزامی روی Vercel)

Vercel فایل SQLite محلی را نگه نمی‌دارد. قبل از دیپلوی:

1. در [turso.tech](https://turso.tech) ثبت‌نام کن.
2. دیتابیس بساز: `turso db create aster-planner`
3. آدرس و توکن را بگیر:
   ```bash
   turso db show aster-planner --url
   turso db tokens create aster-planner
   ```

## ۲. دیپلوی روی Vercel

### از داشبورد (ساده‌تر)

> **توجه:** آدرس‌هایی مثل `planner-xxx.vercel.app` فقط **مثال** بودند. تا وقتی دیپلوی نکردی، چنین دامنه‌ای وجود ندارد و Vercel خطای `DEPLOYMENT_NOT_FOUND` می‌دهد.

1. [vercel.com/new](https://vercel.com/new) → Import از GitHub ریپوی `planner`
2. **Root Directory** حتماً `web` باشد (Settings → General بعد از ساخت پروژه هم قابل تغییر است)
3. در Environment Variables (Production):
   - `TURSO_DATABASE_URL` = آدرس `libsql://…`
   - `TURSO_AUTH_TOKEN` = توکن
4. Deploy

### از ترمینال

```bash
cd web
vercel login
vercel link
vercel env add TURSO_DATABASE_URL production
vercel env add TURSO_AUTH_TOKEN production
vercel --prod
```

آدرس نهایی را یادداشت کن (مثلاً `https://planner-xyz.vercel.app`).

## ۳. ساخت APK اندروید

اپ اندروید با **Capacitor** همان سایت Vercel را در WebView باز می‌کند (نیاز به اینترنت).

### پیش‌نیاز

- JDK 17+: `brew install openjdk@17`
- Android SDK (در mac معمولاً با Android Studio نصب است)
- متغیر `ANDROID_HOME` یا `CAPACITOR_ANDROID_STUDIO_PATH`

### اتصال اپ به سرور

قبل از `sync`، آدرس Vercel را بده:

```bash
cd web
export CAPACITOR_SERVER_URL="https://YOUR-APP.vercel.app"
npx cap sync android
```

### APK دیباگ (تست)

```bash
npm run android:debug
```

خروجی: `web/android/app/build/outputs/apk/debug/app-debug.apk`

### APK انتشار (کافه‌بازار)

۱. keystore بساز (یک بار):

```bash
keytool -genkey -v -keystore aster-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias aster
```

۲. فایل `web/android/keystore.properties` (در گیت نیاید):

```properties
storeFile=../aster-release.jks
storePassword=...
keyAlias=aster
keyPassword=...
```

۳. در `web/android/app/build.gradle` بلوک signing برای release اضافه کن (یا از Android Studio → Generate Signed Bundle/APK).

۴.:

```bash
npm run android:release
```

خروجی: `web/android/app/build/outputs/apk/release/app-release.apk`

## ۴. کافه‌بازار

1. [developer.cafebazaar.ir](https://developer.cafebazaar.ir) → اپ جدید
2. APK امضا‌شده را آپلود کن
3. دسته، توضیحات فارسی، اسکرین‌شات (موبایل ۹:۱۶)
4. حریم خصوصی: داده کاربر (حساب، برنامه مطالعه) روی سرور شما ذخیره می‌شود

## نکات

- بعد از هر تغییر UI/API فقط Vercel را deploy کن؛ برای تغییر `appId` یا نام اپ، دوباره `cap sync` و APK بساز.
- کوکی ورود روی HTTPS و WebView کار می‌کند؛ حتماً `CAPACITOR_SERVER_URL` را HTTPS بگذار.