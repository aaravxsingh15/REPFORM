import { z } from 'zod';
import { db } from '../db/db';
import { uid } from './id';

export const BACKUP_FORMAT = 'repform-backup';
export const BACKUP_VERSION = 1;
const TABLES = ['customExercises', 'exerciseMeta', 'routines', 'folders', 'workouts', 'measurements', 'challenges', 'settings', 'tombstones'] as const;
type TableName = (typeof TABLES)[number];

const num = z.number().finite();
const setSchema = z.object({ id: z.string(), type: z.enum(['warmup', 'normal', 'drop', 'failure', 'backoff']), weight: num.optional(), reps: num.optional(), rpe: num.optional(), rir: num.optional(), duration: num.optional(), distance: num.optional(), done: z.boolean(), completedAt: num.optional() }).passthrough();
const workoutSchema = z.object({
  id: z.string(), name: z.string(), startedAt: num, endedAt: num, durationSec: num, localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  exercises: z.array(z.object({ uid: z.string(), exerciseId: z.string(), name: z.string(), tracking: z.string(), sets: z.array(setSchema) }).passthrough()),
}).passthrough();
const routineSchema = z.object({ id: z.string(), name: z.string(), exercises: z.array(z.object({ uid: z.string(), exerciseId: z.string(), sets: z.array(z.object({ type: z.string() }).passthrough()) }).passthrough()) }).passthrough();
const withId = z.object({ id: z.string() }).passthrough();

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number().int().min(1).max(BACKUP_VERSION),
  exportedAt: z.number(),
  data: z.object({
    customExercises: z.array(withId).default([]),
    exerciseMeta: z.array(withId).default([]),
    routines: z.array(routineSchema).default([]),
    folders: z.array(withId).default([]),
    workouts: z.array(workoutSchema).default([]),
    measurements: z.array(withId).default([]),
    challenges: z.array(withId).default([]),
    settings: z.array(withId).default([]),
    tombstones: z.array(withId).default([]),
  }),
});
export type Backup = z.infer<typeof backupSchema>;

export async function createBackup(): Promise<Backup> {
  const data = {} as Record<TableName, unknown[]>;
  for (const t of TABLES) data[t] = await (db[t] as unknown as { toArray(): Promise<unknown[]> }).toArray();
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: Date.now(), data: data as Backup['data'] };
}

export function validateBackup(text: string): { ok: true; backup: Backup } | { ok: false; error: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: 'File is not valid JSON.' }; }
  const r = backupSchema.safeParse(raw);
  if (!r.success) {
    const issue = r.error.issues[0];
    return { ok: false, error: `Not a valid REPFORM backup: ${issue.path.join('.') || 'root'} — ${issue.message}` };
  }
  return { ok: true, backup: r.data };
}

/** Import a validated backup. A recovery snapshot of current data is stored first. */
export async function restoreBackup(b: Backup, mode: 'replace' | 'merge'): Promise<{ recoveryId: string }> {
  const current = await createBackup();
  const recoveryId = uid();
  await db.recovery.put({ id: recoveryId, createdAt: Date.now(), json: JSON.stringify(current), reason: `before ${mode} import` });
  // keep only the 3 most recent recovery snapshots
  const old = await db.recovery.orderBy('createdAt').reverse().offset(3).primaryKeys();
  await db.recovery.bulkDelete(old);
  await db.transaction('rw', TABLES.map((t) => db[t]), async () => {
    for (const t of TABLES) {
      const table = db[t] as unknown as { clear(): Promise<void>; bulkPut(x: unknown[]): Promise<unknown>; get(id: string): Promise<{ updatedAt?: number } | undefined> };
      const rows = (b.data[t] ?? []) as { id: string; updatedAt?: number }[];
      if (mode === 'replace') { await table.clear(); await table.bulkPut(rows); }
      else {
        const keep: unknown[] = [];
        for (const r of rows) { const cur = await table.get(r.id); if (!cur || (r.updatedAt ?? 0) >= (cur.updatedAt ?? 0)) keep.push(r); }
        await table.bulkPut(keep);
      }
    }
  });
  return { recoveryId };
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function workoutsCsv(): Promise<string> {
  const ws = await db.workouts.orderBy('startedAt').toArray();
  const rows = [['date', 'workout', 'exercise', 'exercise_id', 'set', 'set_type', 'weight_kg', 'reps', 'rpe', 'rir', 'duration_s', 'distance_m', 'workout_duration_s', 'notes']];
  for (const w of ws) for (const e of w.exercises) e.sets.forEach((s, i) => rows.push([w.localDate, w.name, e.name, e.exerciseId, String(i + 1), s.type, s.weight ?? '', s.reps ?? '', s.rpe ?? '', s.rir ?? '', s.duration ?? '', s.distance ?? '', w.durationSec, w.notes ?? ''].map(String)));
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}

export function download(name: string, content: string | Blob, type = 'application/json') {
  const blob = typeof content === 'string' ? new Blob([content], { type }) : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function deleteAllLocalData() {
  await db.transaction('rw', [...TABLES.map((t) => db[t]), db.drafts, db.recovery], async () => {
    for (const t of [...TABLES, 'drafts', 'recovery'] as const) await (db[t] as unknown as { clear(): Promise<void> }).clear();
  });
}
