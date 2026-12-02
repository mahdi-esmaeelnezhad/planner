# Aster — نسخهٔ بومی اندروید

اپ **Kotlin + Jetpack Compose + Room** با همان منطق اپ Next.js، اما دیتا روی **SQLite داخل دستگاه** (`aster.db`) — بدون نیاز به Vercel/اینترنت برای استفادهٔ روزمره.

## اجرا

```bash
export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
cd apps/aster-android
./gradlew :app:assembleDebug
```

APK: `app/build/outputs/apk/debug/app-debug.apk`

## کافه‌بازار

همان `applicationId`: `ir.aster.planner`. برای release:

```bash
./gradlew :app:assembleRelease
```

(keystore جدا از نسخهٔ Capacitor/Web)

## پاریته با وب

| ویژگی | وضعیت |
|--------|--------|
| ورود / ثبت‌نام / مهمان | ✓ |
| تکالیف روز و هفته | ✓ |
| تایمر مطالعه (pause/resume/finish) | ✓ |
| گزارش امروز/هفته | ✓ |
| تاریخچه جلسات | ✓ |
| ثبت دستی جلسه | فاز بعد |
| نمودار کامل گزارش | فاز بعد |
| گرافیک/تصاویر aster | فاز بعد |

پوشهٔ `web/android` (Capacitor) همچنان برای نسخهٔ WebView روی سرور است؛ **این پروژه جایگزین پیشنهادی برای بازار** است.