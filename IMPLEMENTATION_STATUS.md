# Implementation status

_Last updated: 2026-12-17 · v0.1.0 · branch `claude/lucid-noether-jswzig`_

## Phase summary
| Phase | Status |
| --- | --- |
| 1. Repo inspection, architecture, init | ✅ Repository was empty; Vite + React 19 + TS strict + Tailwind 4 scaffolded |
| 2. Design system, navigation, DB, exercise library | ✅ Tokens (dark/light), 5-tab nav with central start button, active-workout bar, Dexie schema v2, 300+ exercises |
| 3. Active workout engine, persistence, routines | ✅ Full engine with draft restore, duplicate-finish guard, set types, supersets, timer; routines with folders/archive/reorder/schedule |
| 4. Programs, builder, progression, records, analytics | ✅ 19 programs + custom 1–7 day builder, double progression, PR engine, progress dashboard |
| 5. Challenge, tools, measurements | ✅ |
| 6. Auth, sync, backup, privacy | ✅ Implemented; ⚠️ Supabase not tested live (no credentials) |
| 7. PWA, Capacitor, download page | ✅ PWA + Android project + /download with QR; debug APK built |
| 8. Tests, UI inspection, fixes | ✅ 32 unit + 13 e2e passing; perf measured |
| 9. Docs, artifacts, archive | ✅ Docs written; signed release APK + AAB built and verified |

## Verified artifacts
- `dist/` production web build (`npm run build`)
- **Signed release APK** `public/downloads/repform.apk` (4.2 MB, v0.1.0, versionCode 1, APK Signature Scheme v2 verified with apksigner). Served by the web app at `/downloads/repform.apk`.
- **Signed release AAB** for Google Play (jarsigner verified). Not committed; delivered to the owner.
- Signing certificate SHA-256: `07:19:CA:6B:41:CE:46:53:78:00:A0:C5:AA:1D:D5:B6:CB:0C:3D:6A:74:E8:EA:09:7C:FF:51:18:D1:04:74:10`
- Debug APK and AAB also build locally
- Source ZIP: produced with `git archive` (see the final hand-off message)

## Pending / blocked
- **Keystore custody:** the release key was generated in the build container and handed to the owner. Back it up, and add it as GitHub secrets for CI builds. It is not in the repository.
- **Vercel deployment:** live at https://repform-three.vercel.app (download page: https://repform-three.vercel.app/download). Deployed with the Vercel CLI, not connected to Git, so redeploy with `npx vercel deploy --prod` after changes, or connect the repo in the Vercel dashboard.
- **Supabase:** needs a project URL and anon key, plus running the migration and RLS test.
- **Device testing:** no emulator in this environment.
- **Human review:** programs (qualified coach), legal drafts (lawyer).

## Key technical decisions
- Routine exercises embedded in the routine document (atomic edits); workouts store exercise snapshots.
- Records always recomputed from history (no cached PR table), so edits and deletions recalculate correctly.
- Rest timer = persisted deadline; native notification on Android.
- Sync via one generic RLS-protected `sync_records` table with last-writer-wins and tombstones.
- AGP upgraded to 9.4.1 / Gradle 9.9.4 because Capacitor 9 plugins require AGP 9.

## Failing tests
None.

## Next steps
1. Back up the release keystore and add the GitHub secrets.
2. Open https://repform-three.vercel.app/download on a real Android phone and an iPhone and install from there.
3. Install the APK on a real Android device; verify the timer notification, haptics and back button.
4. Optional: configure Supabase and run the RLS tests.
