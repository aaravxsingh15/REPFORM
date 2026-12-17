# REPFORM

A fast, private, offline-first strength training tracker. Free, no ads, no account required.

- **Web / PWA:** React 19 + TypeScript (strict) + Vite + Tailwind CSS 4, installable and fully offline.
- **Android:** Capacitor 9 wrapper (`android/`), with native haptics and rest-timer notifications.
- **Data:** IndexedDB via Dexie (local, versioned schema). Optional Supabase cloud sync with row-level security.

**Live:** https://repform-three.vercel.app · **Download:** https://repform-three.vercel.app/download

## Quick start

Requires Node 22+.

```bash
npm ci
npm run dev          # http://localhost:5173
npm test             # unit/integration tests (Vitest)
npm run build        # production build to dist/
npm run e2e          # Playwright browser tests (builds must exist: run npm run build first)
```

Copy `.env.example` to `.env.local` to configure optional features. With no variables set, the app runs in guest mode with every core feature available.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Optional cloud sync. Use the **anon** key only, never the service-role key. |
| `VITE_PUBLIC_APP_URL` | Production URL encoded in the `/download` QR code. |
| `VITE_APK_URL` | APK location (default `/downloads/repform.apk`). The button is hidden automatically if the file is missing. |
| `VITE_PLAY_STORE_URL` | Shows the Google Play button when set. |
| `VITE_SUPPORT_EMAIL` | Shown on the download page and in legal documents. |

## Documentation

| Topic | File |
| --- | --- |
| Current status, decisions, remaining work | [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) |
| Architecture | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Database & sync | [docs/DATABASE.md](docs/DATABASE.md) |
| Deploy to Vercel | [docs/DEPLOY_VERCEL.md](docs/DEPLOY_VERCEL.md) |
| Android builds & signing | [docs/ANDROID_RELEASE.md](docs/ANDROID_RELEASE.md) |
| iOS notes | [docs/IOS.md](docs/IOS.md) |
| Google Play checklist | [docs/PLAY_CHECKLIST.md](docs/PLAY_CHECKLIST.md) |
| Store listing draft | [docs/STORE_LISTING.md](docs/STORE_LISTING.md) |
| QA report | [docs/QA_REPORT.md](docs/QA_REPORT.md) |
| Known limitations | [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) |
| Content provenance & licensing | [docs/CONTENT_PROVENANCE.md](docs/CONTENT_PROVENANCE.md) |
| Privacy / terms / disclaimer drafts | [docs/LEGAL.md](docs/LEGAL.md) (also shown in-app under Profile) |
| Release notes | [RELEASE_NOTES.md](RELEASE_NOTES.md) |

## Project layout

```
src/
  db/          Dexie schema, types, migrations
  data/        exercise library, programs, legal text, release notes
  lib/         pure business logic: calc, records, progression, builder, analytics, backup, sync
  store/       active-workout engine (Zustand + persisted draft)
  platform/    native integrations (haptics, notifications, audio)
  components/  UI primitives, exercise picker, set inputs, charts
  pages/       screens (route-level, lazy-loaded)
supabase/      SQL migrations, RLS isolation test
android/       Capacitor Android project
e2e/           Playwright journeys
scripts/       icon generation, synthetic data, screenshots/perf
```
