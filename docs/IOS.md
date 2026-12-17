# iOS

No native iOS build is included, and none can be produced from Linux.

**Available today:** the PWA. On iPhone, open the site in Safari → Share → Add to Home Screen. It runs standalone and offline. Limitation: iOS web apps cannot schedule rest-timer notifications while suspended, so the timer recalculates when you reopen the app.

**To ship a native iOS app later:**
1. On a Mac with Xcode 16+: `npm i @capacitor/ios && npx cap add ios && npx cap sync ios`.
2. Open `ios/App/App.xcworkspace`, set the bundle ID (`com.repform.app`) and your team, and generate icons (`npx @capacitor/assets generate --ios`).
3. Requires an Apple Developer Program membership ($99/year). Distribute via TestFlight, then App Store review.
4. An iPhone cannot install an app from a direct download link (no APK equivalent). TestFlight or the App Store are the only native channels.
