#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/web"

if [[ -z "${CAPACITOR_SERVER_URL:-}" ]]; then
  echo "ERROR: CAPACITOR_SERVER_URL is required (your HTTPS Vercel URL)."
  exit 1
fi

export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$PATH"

cd "$WEB"
npm run build
npx cap sync android

KEYSTORE="$WEB/android/aster-release.jks"
PROPS="$WEB/android/keystore.properties"

if [[ ! -f "$KEYSTORE" ]]; then
  echo "Creating release keystore at $KEYSTORE (you will be prompted)..."
  keytool -genkey -v -keystore "$KEYSTORE" -keyalg RSA -keysize 2048 -validity 10000 -alias aster
  echo "Create $PROPS with storeFile, storePassword, keyAlias, keyPassword"
  exit 0
fi

if [[ ! -f "$PROPS" ]]; then
  echo "Missing $PROPS — see docs/RELEASE-BAZAAR.md"
  exit 1
fi

cd android
./gradlew assembleRelease
echo ""
echo "APK: $WEB/android/app/build/outputs/apk/release/app-release.apk"