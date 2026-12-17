import { db, markDeleted } from '../db/db';
import type { Routine, RoutineExercise, Workout } from '../db/types';
import { PROGRAMS, parseReps, type Program } from '../data/programs';
import { uid } from './id';
import { round } from './units';

export async function nextOrder() { return (await db.routines.count()) + 1; }

export async function createRoutine(name: string, exercises: RoutineExercise[] = [], extra: Partial<Routine> = {}): Promise<Routine> {
  const now = Date.now();
  const r: Routine = { id: uid(), name: name.trim().slice(0, 80) || 'New routine', order: await nextOrder(), archived: false, exercises, createdAt: now, updatedAt: now, ...extra };
  await db.routines.add(r);
  return r;
}

export async function duplicateRoutine(id: string): Promise<Routine | undefined> {
  const r = await db.routines.get(id);
  if (!r) return;
  const copy = structuredClone(r);
  return createRoutine(`${r.name} (copy)`, copy.exercises.map((e) => ({ ...e, uid: uid() })), { folderId: r.folderId, notes: r.notes, days: r.days });
}

export async function deleteRoutine(id: string) {
  await db.transaction('rw', db.routines, db.tombstones, async () => { await db.routines.delete(id); await markDeleted('routines', id); });
}

export function routineFromWorkout(w: Workout): RoutineExercise[] {
  return w.exercises.map((e) => ({
    uid: uid(), exerciseId: e.exerciseId, restSec: e.restSec, notes: e.notes, groupId: e.groupId, groupType: e.groupType,
    sets: e.sets.map((s) => ({ type: s.type, repsLo: s.reps, repsHi: s.reps, weight: s.weight, duration: s.duration, distance: s.distance })),
  }));
}

export function programDayExercises(p: Program, dayIdx: number): RoutineExercise[] {
  return p.days[dayIdx].exercises.map(([exerciseId, sets, reps, rest]) => {
    const r = parseReps(reps);
    const timeBased = r.duration != null;
    return {
      uid: uid(), exerciseId, restSec: rest,
      sets: Array.from({ length: sets }, () => ({ type: 'normal' as const, ...r })),
      progression: !timeBased && r.repsLo != null && r.repsHi != null && r.repsHi > r.repsLo ? { enabled: true, repsLo: r.repsLo, repsHi: r.repsHi, increment: 2.5, sessions: 1 } : undefined,
    };
  });
}

/** Importing creates independent editable copies in a new folder. */
export async function importProgram(p: Program) {
  const now = Date.now();
  const folderId = uid();
  await db.transaction('rw', db.folders, db.routines, async () => {
    await db.folders.add({ id: folderId, name: p.name, order: (await db.folders.count()) + 1, createdAt: now, updatedAt: now });
    let order = (await db.routines.count()) + 1;
    for (let i = 0; i < p.days.length; i++) {
      await db.routines.add({ id: uid(), name: p.days[i].name, folderId, order: order++, archived: false, exercises: programDayExercises(p, i), programId: p.id, notes: p.progression, createdAt: now, updatedAt: now });
    }
  });
  return folderId;
}

export function getProgram(id: string) { return PROGRAMS.find((p) => p.id === id); }

/** Suggest the next routine: the scheduled one for today, else the least recently performed. */
export async function suggestNextRoutine(): Promise<Routine | undefined> {
  const routines = (await db.routines.toArray()).filter((r) => !r.archived && r.exercises.length);
  if (!routines.length) return;
  const today = new Date().getDay();
  const scheduled = routines.find((r) => r.days?.includes(today));
  if (scheduled) return scheduled;
  const ws = await db.workouts.orderBy('startedAt').reverse().limit(100).toArray();
  const last = new Map<string, number>();
  for (const w of ws) if (w.routineId && !last.has(w.routineId)) last.set(w.routineId, w.startedAt);
  if (!last.size) return routines.sort((a, b) => a.order - b.order)[0];
  // continue folder rotation: next routine after the most recent one in the same folder
  const recent = ws.find((w) => w.routineId && routines.some((r) => r.id === w.routineId));
  if (recent) {
    const r = routines.find((x) => x.id === recent.routineId)!;
    const sib = routines.filter((x) => x.folderId === r.folderId).sort((a, b) => a.order - b.order);
    if (sib.length > 1) return sib[(sib.indexOf(r) + 1) % sib.length];
  }
  return routines.sort((a, b) => (last.get(a.id) ?? 0) - (last.get(b.id) ?? 0))[0];
}

export const kgRound = (n: number) => round(n, 2);
