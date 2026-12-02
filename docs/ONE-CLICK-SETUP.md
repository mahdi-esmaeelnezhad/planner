# راه‌اندازی با حداقل کلیک (برای «همه‌کار خودکار»)

من هرچه در کد/اسکریپت/CI ممکن بود را آماده کردم. **۳ سرویس** فقط با تأیید **خودت** (بدون دادن رمز به چت) وصل می‌شوند:

## یک بار (۵ دقیقه)

در **ترمینال مک** این سه دستور را پشت‌سرهم بزن و در مرورگر فقط **Allow** کن:

```bash
export PATH="$HOME/.turso/bin:$PATH"
turso auth login
cd ~/Desktop/planner/web && vercel login
brew install gh && gh auth login
```

بعد اسکریپت کامل را اجرا کن:

```bash
chmod +x ~/Desktop/planner/scripts/full-release.sh
~/Desktop/planner/scripts/full-release.sh
```

خروجی: آدرس Vercel + مسیر APK + لینک `/privacy`

## یا: GitHub Actions (بدون ترمینال مک)

در [github.com/mahdi-esmaeelnezhad/planner/settings/secrets/actions](https://github.com/mahdi-esmaeelnezhad/planner/settings/secrets/actions) این Secrets را بگذار:

| Secret | از کجا |
|--------|--------|
| `VERCEL_TOKEN` | vercel.com → Account → Tokens |
| `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` | بعد از `vercel link` در `.vercel/project.json` |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | بعد از `turso db create aster-planner` |

سپس: **Actions → Release (Vercel + APK) → Run workflow** → APK از Artifacts.

## کافه‌بازار

ثبت نهایی اپ **فقط** با حساب توسعه‌دهنده‌ات در [پیشخوان](https://pishkhan.cafebazaar.ir) ممکن است (قوانین کافه‌بازار). APK و متن‌ها آماده است: [`CAFE-BAZAAR-UPLOAD.md`](./CAFE-BAZAAR-UPLOAD.md)

**هرگز رمز پیشخوان یا Gmail را در چت نفرست.**