# Database

## Local (IndexedDB via Dexie) — `src/db/db.ts`
| Table | Key / indexes | Contents |
| --- | --- | --- |
| `settings` | `id` (`'settings'`) | Profile and preferences (units, theme, goal, equipment, plate inventory…) |
| `customExercises` | `id`, name, updatedAt | User-created exercises (same shape as built-ins) |
| `exerciseMeta` | `id`, favorite | Notes and favorites for any exercise |
| `folders` | `id`, order | Routine folders |
| `routines` | `id`, folderId, order, archived, updatedAt | Routine with embedded `exercises[] → sets[]` targets, supersets/circuits (groupId), progression config |
| `workouts` | `id`, startedAt, localDate, routineId, updatedAt | Completed sessions with exercise snapshots and sets |
| `drafts` | `id` (`'active'`) | Active workout + rest-timer state |
| `measurements` | `id`, localDate, takenAt | Bodyweight, body fat, tape measurements (cm) |
| `challenges` | `id`, type, startedAt | Challenge results |
| `tombstones` | `id` (`table:id`), table, deletedAt | Deletion markers for sync |
| `recovery` (v2) | `id`, createdAt | Snapshot taken before destructive imports (last 3 kept) |

**Conventions**
- IDs: `crypto.randomUUID()`.
- Timestamps: epoch milliseconds (UTC). Each workout also stores `localDate` (YYYY-MM-DD at start, local calendar) and `tzOffsetMin`.
- Weights: stored in **kg**, rounded to 3 decimals on input (4 for lb conversion), using the exact factor 0.45359237. Display rounding: 2 dp (kg) or 1 dp (lb).
- Distances: metres. Durations: seconds.
- Routine exercises are embedded documents, not separate tables. This keeps routine edits atomic and works well with IndexedDB. Workouts embed snapshots for historical integrity.

**Migrations.** Add a new `this.version(n)` block. Never edit existing versions. v1 → v2 (adds `recovery`) is covered by a test that opens a v1 database containing data with the v2 schema and verifies no loss.

## Cloud (Supabase) — `supabase/migrations/0001_init.sql`
One generic table, `sync_records(user_id, table_name, id, data jsonb, updated_at, deleted, server_updated_at)`, with the primary key `(user_id, table_name, id)`.
- **RLS:** enabled and forced. Select, insert, update and delete are allowed only where `user_id = auth.uid()`. The `anon` role has no grants.
- `server_updated_at` is set by trigger, so clients can pull incrementally.
- `delete_my_account()` (security definer) deletes the caller's rows and auth user.
- Isolation test: `supabase/tests/rls_isolation.sql` (run against a local or staging project).

## Sync algorithm (`src/lib/sync.ts`)
1. **Push:** rows whose `updatedAt` is newer than the last push, plus tombstones. Before upserting, the remote `updated_at` is compared, and a newer remote row is never overwritten (counted as a conflict).
2. **Pull:** rows with `server_updated_at` after the last pull cursor, paged 500 at a time. A local row newer than the remote copy wins. Remote deletions delete locally.
3. Triggers: sign-in, coming back online, app becoming visible, and manual "Sync now". Failures retry with exponential backoff (5 s → 5 min).
4. Guest data is uploaded on first sign-in (first push sends everything).

Conflict policy: last-writer-wins per record, by client `updatedAt`. This is documented as a limitation; there is no field-level merge.
