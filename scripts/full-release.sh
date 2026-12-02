#!/usr/bin/env bash
# End-to-end: Turso + Vercel env + Capacitor sync + release APK
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/web"

die() { echo "❌ $*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || die "نصب نیست: $1"; }

export PATH="${HOME}/.turso/bin:${PATH}"
need turso
need vercel
need java
need npm

if ! vercel whoami &>/dev/null; then
  die "اول v login:  cd $WEB && vercel login"
fi

if ! turso auth whoami &>/dev/null; then
  die "اول turso login:  turso auth login"
fi

DB_NAME="${TURSO_DB_NAME:-aster-planner}"
REGION="${TURSO_REGION:-ams}"

if ! turso db show "$DB_NAME" &>/dev/null; then
  echo "→ ساخت دیتابیس Turso: $DB_NAME"
  turso db create "$DB_NAME" --location "$REGION"
fi

DB_URL="$(turso db show "$DB_NAME" --url)"
TOKEN="$(turso db tokens create "$DB_NAME")"

cd "$WEB"
vercel link --yes 2>/dev/null || vercel link

echo "→ تنظیم env روی Vercel"
printf '%s' "$DB_URL" | vercel env add TURSO_DATABASE_URL production --force 2>/dev/null || \
  printf '%s' "$DB_URL" | vercel env add TURSO_DATABASE_URL production
printf '%s' "$TOKEN" | vercel env add TURSO_AUTH_TOKEN production --force 2>/dev/null || \
  printf '%s' "$TOKEN" | vercel env add TURSO_AUTH_TOKEN production

echo "→ دیپلوی production"
vercel --prod --yes

PROD_URL="$(vercel inspect --prod 2>/dev/null | grep -oE 'https://[^ ]+' | head -1)"
if [[ -z "$PROD_URL" ]]; then
  PROD_URL="$(vercel ls 2>/dev/null | awk 'NR==2 {print $2}')"
fi
[[ -n "$PROD_URL" ]] || die "آدرس Vercel پیدا نشد"

echo "→ URL: $PROD_URL"
export CAPACITOR_SERVER_URL="$PROD_URL"
npx cap sync android

export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"

if [[ ! -f android/keystore.properties ]]; then
  echo "→ keystore برای کافه‌بازار لازم است؛ یک بار:"
  echo "  keytool -genkey -v -keystore $WEB/aster-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias aster"
  echo "→ ساخت debug APK"
  npm run android:debug
  echo "✔ APK: $WEB/android/app/build/outputs/apk/debug/app-debug.apk"
else
  npm run android:release
  echo "✔ APK: $WEB/android/app/build/outputs/apk/release/app-release.apk"
fi

echo "✔ تمام. حریم خصوصی: $PROD_URL/privacy"