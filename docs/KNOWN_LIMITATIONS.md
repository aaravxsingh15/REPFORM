# Known limitations (v0.1.0)

1. **No device testing yet.** The Android build compiles, but it has not been run on a phone or emulator.
2. **Keystore custody.** The release key was generated in the build environment and handed to the owner. Every future APK must be signed with this same key, or users must uninstall (losing local data unless backed up).
3. **Background rest alerts on the web.** Browsers (especially iOS Safari) may suspend timers and sound in the background. The timer is always correct when you return. Use the Android app for reliable alerts.
4. **iOS native app not available.** iPhone users use the PWA; a native build needs a Mac and an Apple Developer account.
5. **Local storage can be erased** by clearing browser data, private browsing or uninstalling. The app requests persistent storage and recommends regular backups.
6. **Sync conflict policy is last-writer-wins per record** (by device clock). Simultaneous edits to the same routine on two devices keep only the newest. Large clock skew between devices can misorder edits.
7. **Supabase not exercised live.** The sync logic is tested against an in-memory fake; RLS SQL tests must be run on a real project before enabling cloud sync publicly.
8. **Exercise instructions** for most exercises use movement-pattern cue sets rather than fully bespoke text; key lifts have specific instructions. No images or videos.
9. **Programs and progression guidance** are pending review by a qualified coach. Legal documents are drafts pending legal review.
10. **Programs without per-week periodization.** Templates repeat weekly; there are no deload weeks built in beyond guidance text.
11. **Workout summary image** uses canvas with system fonts; appearance varies slightly by device.
12. **Main bundle is 180 kB gzip** (Supabase client loaded eagerly); could be lazy-loaded for faster first paint.
13. **`SCHEDULE_EXACT_ALARM`** is added by the notifications plugin; it may need justification or removal for Play review.
