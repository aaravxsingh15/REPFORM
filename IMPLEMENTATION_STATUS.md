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
| 9. Docs, artifacts, archive | ✅ Docs written; ⚠️ signed release APK pending keystore |

## Verified artifacts
- `dist/` production web build (`npm run build`)
- `android/app/build/outputs/apk/debug/app-debug.apk` (5.7 MB, debug-signed) and debug AAB, built locally
- Source ZIP: produced with `git archive` (see the final hand-off message)

## Pending / blocked
- **Signed release APK/AAB:** needs your release keystore (local `keystore.properties` or GitHub secrets).
- **Vercel deployment:** needs your Vercel account connected to the repo, and `VITE_PUBLIC_APP_URL`.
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
1. Generate the release keystore, build the signed APK, and place it at `public/downloads/repform.apk` (or a GitHub Release).
2. Deploy to Vercel with env vars, then verify `/download` on a phone.
3. Install the APK on a real Android device; verify the timer notification, haptics and back button.
4. Optional: configure Supabase and run the RLS tests.
