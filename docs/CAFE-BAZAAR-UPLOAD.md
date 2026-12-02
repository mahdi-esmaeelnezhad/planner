# ثبت Aster در کافه‌بازار (پیشخوان)

این سند متن‌ها و مراحل را برای **خودت** در [پیشخوان توسعه‌دهندگان](https://pishkhan.cafebazaar.ir) آماده می‌کند. ورود و تأیید نهایی فقط با اکانت خودت ممکن است.

## قبل از آپلود

| شرط | وضعیت |
|-----|--------|
| سایت روی Vercel (HTTPS) | باید زنده باشد |
| `CAPACITOR_SERVER_URL` همان آدرس Vercel | قبل از `cap sync` |
| APK **release** امضا‌شده | `app-release.apk` |
| حداقل ۲ اسکرین‌شات موبایل (۹:۱۶) | از صفحه لاگین و داشبورد اپ |

## نام و شناسه اپ

- **نام فارسی:** آستر — برنامه‌ریزی مطالعه
- **نام انگلیسی (اختیاری):** Aster
- **Package name:** `ir.aster.planner` (باید با APK یکی باشد)

## دسته‌بندی پیشنهادی

**آموزش** یا **سبک زندگی / بهره‌وری**

## توضیح کوتاه (حداکثر ~۸۰ کاراکتر)

برنامه‌ریزی روزانه، تایمر مطالعه و گزارش هفتگی برای دانش‌آموز.

## توضیح کامل (کپی در پیشخوان)

```
آستر کمکت می‌کند برنامه مطالعه‌ات را بریزی، با تایمر جلسه را ثبت کنی و پیشرفت هفتگی‌ات را ببینی.

• برنامه‌ی روزانه و هفتگی با تکلیف و درس
• تایمر مطالعه (ادامه حتی بعد از بستن اپ)
• ثبت دستی جلسات گذشته
• گزارش روز، هفته و ماه

برای استفاده نیاز به اینترنت و ساخت حساب (موبایل و رمز) داری.
```

## حریم خصوصی

اگر آدرس Vercel تو `https://example.vercel.app` است، در فرم کافه‌بازار بگذار:

`https://example.vercel.app/privacy`

(صفحه حریم خصوصی در همین پروژه اضافه شده است.)

## مراحل در پیشخوان

1. [ورود](https://pishkhan.cafebazaar.ir/account/login) با ایمیل توسعه‌دهنده
2. **برنامه‌ها** → **افزودن برنامه جدید**
3. نوع: **اندروید** → APK را آپلود کن
4. متن‌ها، دسته، سن (معمولاً **۳+** یا **۱۲+**)، اسکرین‌شات
5. لینک حریم خصوصی
6. **ارسال برای بررسی** (چند روز کاری)

## ساخت APK امضا‌شده

```bash
cd web
export CAPACITOR_SERVER_URL="https://آدرس-واقعی-vercel.app"
npx cap sync android

# یک بار: keystore
keytool -genkey -v -keystore aster-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias aster

# web/android/keystore.properties (در گیت نرود)
# storeFile=../aster-release.jks
# storePassword=...
# keyAlias=aster
# keyPassword=...

export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
npm run android:release
```

فایل: `web/android/app/build/outputs/apk/release/app-release.apk`

## اگر اپ را رد کردند

- آیا APK به همان دامنه Vercel وصل است؟ (با `cap sync` بعد از تنظیم URL)
- آیا permission اضافه‌ای ناقص توضیح داده نشده؟ (این اپ فقط **INTERNET** لازم دارد)
- آیکن و اسکرین‌شات واضح و فارسی باشد