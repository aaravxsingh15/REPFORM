# Android build & release

Project: `android/` (Capacitor 9, AGP 9.4.1, Gradle 9.9.4, compile/target SDK 36, min SDK 24). Application ID: `com.repform.app`.

## Prerequisites
JDK 21, Android SDK (platform 36, build-tools 36), Node 22.

## Debug APK
```bash
npm ci && npm run build && npx cap sync android
cd android && ./gradlew assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
```

## Release signing (one time)
Create an upload/release key **on your own machine** and back it up in at least two safe places. If you lose it, you cannot update the app outside Play App Signing.
```bash
keytool -genkeypair -v -keystore repform-release.jks -alias repform -keyalg RSA -keysize 4096 -validity 10000
```
Never commit the keystore or passwords (`.gitignore` already blocks `*.jks`, `*.keystore` and `keystore.properties`).

**Local builds:** create `android/keystore.properties`:
```
storeFile=/absolute/path/repform-release.jks
storePassword=…
keyAlias=repform
keyPassword=…
```

**CI builds (GitHub Actions, `.github/workflows/android.yml`):** add the repository secrets `REPFORM_KEYSTORE_BASE64` (`base64 -w0 repform-release.jks`), `REPFORM_KEYSTORE_PASSWORD`, `REPFORM_KEY_ALIAS` and `REPFORM_KEY_PASSWORD`.

## Signed release APK and App Bundle
```bash
cd android
REPFORM_VERSION_NAME=0.1.0 REPFORM_VERSION_CODE=1 ./gradlew assembleRelease bundleRelease
# APK → app/build/outputs/apk/release/app-release.apk
# AAB → app/build/outputs/bundle/release/app-release.aab
```
Versioning: `versionName` comes from `REPFORM_VERSION_NAME` (CI uses package.json), and `versionCode` from `REPFORM_VERSION_CODE` (CI uses the run number). The code must increase with every Play upload.

## CI
Run the workflow manually (Actions → Android build → Run workflow), or push a tag `v0.1.0`. It runs the tests, builds the web app, then the debug APK, plus the signed APK and AAB when secrets are present, and uploads them as artifacts with SHA-256 sums. Tags also create a GitHub Release.

## Icons & splash
Generated from `resources/` with `npx @capacitor/assets generate --android`. Notification icon: `res/drawable/ic_stat_repform.xml`.

## Permissions
`INTERNET` (sync), `POST_NOTIFICATIONS` and `VIBRATE` (rest alerts). The local-notifications plugin adds `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED` and `WAKE_LOCK`. For Play, declare exact-alarm use for the rest timer (a user-initiated timer) or remove that permission if review objects. See the Play checklist.
