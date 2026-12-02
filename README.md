# Planner (Aster)

اپ برنامه‌ریزی و ثبت مطالعه — پوشه‌ی اصلی کد در `web/` است.

## اجرای محلی

```bash
cd web
npm install
npm run dev
```

سپس در مرورگر بروید به `http://localhost:3000`.

## ساختار

- `apps/aster-android/` — اپ **بومی اندروید** (Room + Compose)، دیتابیس روی دستگاه
- `web/` — اپ Next.js (+ پوشه `android/` برای Capacitor/WebView)
- `docs/` — مستندات؛ راهنمای انتشار: [`docs/RELEASE-BAZAAR.md`](docs/RELEASE-BAZAAR.md)
- `design/` — دارایی‌های طراحی

## انتشار (Vercel + کافه‌بازار)

مراحل کامل دیپلوی وب و ساخت APK در [`docs/RELEASE-BAZAAR.md`](docs/RELEASE-BAZAAR.md) است.