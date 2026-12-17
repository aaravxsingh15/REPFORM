# Google Play submission checklist

**Account**
- [ ] Google Play Console developer account ($25 one-time).
- [ ] New **personal** accounts must run a closed test with at least 12 testers for 14 consecutive days before production access.

**Build**
- [ ] Release keystore created and backed up (see ANDROID_RELEASE.md). Enroll in Play App Signing (upload key = your keystore).
- [ ] `versionCode` incremented. Signed **AAB** built (`bundleRelease`).
- [ ] Target SDK 36 (current Play requirement met).
- [ ] Tested on at least one physical Android device or emulator (**not yet done**; see QA report).

**Store listing** (draft in STORE_LISTING.md)
- [ ] App name, short description and full description.
- [ ] 512×512 icon (`public/icon-512.png`) and a 1024×500 feature graphic (to create).
- [ ] Phone screenshots (`public/screenshots/*.png`, 1080×2400-class at 2× DPR; retake on device for best fidelity).
- [ ] Category: Health & Fitness. Contact email. Privacy policy URL (`https://<domain>/legal/privacy`).

**Policy declarations**
- [ ] Data safety form: no data collected when used without an account. With cloud sync: email (account management) and app activity/fitness info (app functionality), encrypted in transit, user-deletable, not shared, not sold.
- [ ] Ads: **No**. Target audience: 18+ (or 13+), not designed for children.
- [ ] Health apps declaration: fitness tracking, not a medical device.
- [ ] Exact alarm permission: justify (user-set rest timer) or remove `SCHEDULE_EXACT_ALARM`.
- [ ] Account deletion: in-app (Account → Delete account). Also provide a web URL describing deletion (`/legal/privacy` section "Your choices").
- [ ] Legal review of the privacy policy and terms drafts.
- [ ] Qualified coach review of the built-in programs.

**Release**
- [ ] Internal testing track → closed testing → production.
- [ ] Set `VITE_PLAY_STORE_URL` and redeploy the web app so `/download` shows the Play button.
