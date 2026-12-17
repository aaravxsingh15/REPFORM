import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { createBackup, restoreBackup, validateBackup } from './backup';
import { useWorkout } from '../store/workout';

const W = (id: string, updatedAt = 1) => ({ id, name: 'W', startedAt: 1, endedAt: 2, durationSec: 1, tzOffsetMin: 0, localDate: '2026-01-01', createdAt: 1, updatedAt, exercises: [] });

beforeEach(async () => { await db.delete(); await db.open(); useWorkout.setState({ draft: null, loaded: true, finishing: false }); });

describe('backup & restore', () => {
  it('round-trips data', async () => {
    await db.workouts.add(W('a'));
    const b = await createBackup();
    await db.workouts.clear();
    const v = validateBackup(JSON.stringify(b));
    expect(v.ok).toBe(true);
    if (v.ok) await restoreBackup(v.backup, 'replace');
    expect(await db.workouts.count()).toBe(1);
    expect(await db.recovery.count()).toBe(1);
  });
  it('rejects invalid imports without touching data', async () => {
    await db.workouts.add(W('a'));
    expect(validateBackup('nope').ok).toBe(false);
    expect(validateBackup(JSON.stringify({ format: 'other' })).ok).toBe(false);
    expect(validateBackup(JSON.stringify({ format: 'repform-backup', version: 1, exportedAt: 1, data: { workouts: [{ id: 1 }] } })).ok).toBe(false);
    expect(validateBackup(JSON.stringify({ format: 'repform-backup', version: 99, exportedAt: 1, data: {} })).ok).toBe(false);
    expect(await db.workouts.count()).toBe(1);
  });
  it('merge keeps the newer record (conflict resolution)', async () => {
    await db.workouts.add({ ...W('a', 10), name: 'local newer' });
    const b = await createBackup();
    b.data.workouts = [{ ...W('a', 5), name: 'older' }, W('b', 1)] as never;
    await restoreBackup(b, 'merge');
    expect((await db.workouts.get('a'))!.name).toBe('local newer');
    expect(await db.workouts.count()).toBe(2);
  });
});

describe('active workout engine', () => {
  it('persists, restores and completes once', async () => {
    const s = useWorkout.getState();
    await s.start({ name: 'Test' });
    const { makeWorkoutExercise } = await import('../store/workout');
    const ex = (await makeWorkoutExercise('bb_bench', [{ type: 'normal', repsLo: 5, repsHi: 5 }, { type: 'normal' }]))!;
    await useWorkout.getState().mutate((d) => { d.workout.exercises.push(ex); d.workout.exercises[0].sets[0].weight = 102.5; });
    const d = useWorkout.getState().draft!;
    await useWorkout.getState().toggleSet(ex.uid, d.workout.exercises[0].sets[0].id);
    // simulate reload
    useWorkout.setState({ draft: null, loaded: false });
    await useWorkout.getState().init();
    const restored = useWorkout.getState().draft!;
    expect(restored.workout.exercises[0].sets[0]).toMatchObject({ done: true, weight: 102.5, reps: 5 });
    expect(restored.timer?.endsAt).toBeGreaterThan(Date.now());
    const [a, b] = await Promise.all([useWorkout.getState().finish(), useWorkout.getState().finish()]);
    expect([a, b].filter(Boolean).length).toBe(1);
    expect(await db.workouts.count()).toBe(1);
    const saved = (await db.workouts.toArray())[0];
    expect(saved.exercises[0].sets.length).toBe(1); // incomplete set dropped
    expect(await db.drafts.count()).toBe(0);
  });
  it('restores timer remaining time from the persisted deadline', async () => {
    const { remainingMs } = await import('../store/workout');
    const now = 1_000_000;
    expect(remainingMs({ endsAt: now + 30_000, durationSec: 60, pausedRemainingMs: null }, now)).toBe(30_000);
    expect(remainingMs({ endsAt: now - 5, durationSec: 60, pausedRemainingMs: null }, now)).toBe(0);
    expect(remainingMs({ endsAt: null, durationSec: 60, pausedRemainingMs: 12_000 }, now)).toBe(12_000);
  });
  it('migrates from schema v1 without data loss', async () => {
    db.close();
    const Dexie = (await import('dexie')).default;
    const name = 'migrate-test';
    await Dexie.delete(name);
    const v1 = new Dexie(name); v1.version(1).stores({ workouts: 'id, startedAt, localDate, routineId, updatedAt', settings: 'id' });
    await v1.table('workouts').add(W('old')); v1.close();
    const { RepformDB } = await import('../db/db');
    const v2 = new RepformDB(name); await v2.open();
    expect(await v2.workouts.count()).toBe(1);
    expect(v2.verno).toBe(2);
    v2.close(); await db.open();
  });
});
