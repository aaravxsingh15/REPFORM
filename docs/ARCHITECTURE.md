# Architecture

## Principles
1. **Local first.** Every feature reads and writes IndexedDB. The network is only used for optional sync.
2. **Derived, not accumulated.** Records, analytics, timers and elapsed time are computed from stored facts (sets, timestamps, deadlines), so edits and restores are always consistent.
3. **Pure logic, thin UI.** `src/lib/*` has no React imports and is unit tested.

## Layers
| Layer | Location | Notes |
| --- | --- | --- |
| UI | `src/pages`, `src/components` | Route-level code splitting; charts (Recharts) lazy-loaded. |
| State | `src/store/workout.ts` | Zustand store for the single active workout. Every mutation writes the full draft to IndexedDB through a serialized write queue. |
| Business logic | `src/lib` | `calc` (volume, Epley, plates), `records`, `progression`, `builder`, `analytics`, `backup`, `sync`, `routines`. |
| Persistence | `src/db` | Dexie schema with explicit versions. |
| Content | `src/data` | Exercise table (compact, parsed at startup), programs, legal text. |
| Native | `src/platform/native.ts` | Capacitor haptics, local notifications; web fallbacks (Vibration API, WebAudio). |
| Auth & sync | `src/lib/supabase.ts`, `src/lib/sync.ts` | Client is `null` when unconfigured; the UI hides cloud features. |

## Active workout engine
- Draft stored as one row (`drafts/active`). Restored on launch, so refresh, process death or device restart lose nothing beyond the last keystroke.
- Workout ID is generated at start, and completion runs in a Dexie transaction that adds the workout only if that ID doesn't exist yet, then deletes the draft. Together with an in-memory `finishing` guard, this prevents duplicate completion even on double taps or retries.
- Incomplete sets are dropped on finish and never counted.
- Each workout stores a **snapshot** of exercise name, equipment, tracking type and primary muscles, plus the routine JSON. History survives edits or deletion of routines and custom exercises.

## Rest timer
- Stored as `{ endsAt, durationSec, pausedRemainingMs }` in the draft. Remaining time = `endsAt - now`, recomputed on every render tick and on `visibilitychange`.
- The alarm fires once per deadline. Deadlines that expired more than 60 s ago (app was closed) clear silently.
- Android: a native local notification is scheduled at `endsAt` (if enabled), so it fires while the app is backgrounded. Web: honest fallback; browsers may suspend background tabs.

## Personal records
`computeRecords` replays all workouts in chronological order and keeps the best value per **exercise ID + tracking type**. Because Smith-machine, barbell and dumbbell variants have distinct exercise IDs, they are never combined. Warm-ups are excluded. Assisted exercises use "least assistance" (lower is better). Epley is limited to 1–12 reps, and a single rep returns the actual load. `detectPRs` compares a workout against workouts that started before it. One event per exercise and kind, and a first-ever session is a baseline, not a PR.

## Recommendation engine (`lib/builder.ts`)
Deterministic slot-filling. The split is chosen by day count, and each day is a template of muscle/pattern slots. Candidates are filtered by equipment and exclusions, then scored on preference, history, weekly variety, experience suitability and primary-muscle match. Accessories are trimmed to fit the session length. Output is validated (no duplicates or excluded exercises, no empty days), and conflicts are explained.

## PWA
`vite-plugin-pwa` (Workbox `generateSW`) precaches the app shell. `registerType: 'prompt'` means updates never reload automatically. The user is told their active workout is saved first.
