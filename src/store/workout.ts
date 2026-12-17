import { create } from 'zustand';
import { db, getSettings } from '../db/db';
import type { ActiveDraft, Routine, RoutineSet, Workout, WorkoutExercise, WorkoutSet } from '../db/types';
import { EXERCISE_MAP } from '../data/exercises';
import { getExercise } from '../lib/exerciseRepo';
import { localDate, uid } from '../lib/id';
import { beep, cancelRestNotification, haptic, scheduleRestNotification } from '../platform/native';

export function remainingMs(t: ActiveDraft['timer'], now = Date.now()): number {
  if (!t) return 0;
  if (t.pausedRemainingMs != null) return t.pausedRemainingMs;
  if (t.endsAt == null) return 0;
  // Clamp to the configured duration so a slightly stale render clock never shows more than the rest length.
  return Math.min(Math.max(0, t.endsAt - now), Math.max(0, t.durationSec) * 1000);
}

export function elapsedSec(d: ActiveDraft, now = Date.now()): number {
  const pausedNow = d.pausedAt ? now - d.pausedAt : 0;
  return Math.max(0, Math.floor((now - d.workout.startedAt - d.pausedTotalMs - pausedNow) / 1000));
}

export function setsFromTargets(targets: RoutineSet[]): WorkoutSet[] {
  return targets.map((t) => ({ id: uid(), type: t.type, weight: t.weight, reps: undefined, duration: undefined, distance: t.distance, rpe: undefined, rir: undefined, done: false }));
}

export async function makeWorkoutExercise(exerciseId: string, targets?: RoutineSet[], rest?: number, extra: Partial<WorkoutExercise> = {}): Promise<WorkoutExercise | null> {
  const ex = EXERCISE_MAP.get(exerciseId) ?? (await getExercise(exerciseId));
  if (!ex) return null;
  const s = await getSettings();
  const t = targets?.length ? targets : [{ type: 'normal' as const }];
  return {
    uid: uid(), exerciseId, name: ex.name, equipment: ex.equipment, tracking: ex.tracking, primary: ex.primary,
    restSec: rest ?? s.defaultRestSec, targets: targets, sets: setsFromTargets(t), ...extra,
  };
}

interface State {
  draft: ActiveDraft | null;
  loaded: boolean;
  finishing: boolean;
  init(): Promise<void>;
  start(opts: { name?: string; routine?: Routine; exercises?: WorkoutExercise[] }): Promise<void>;
  mutate(fn: (d: ActiveDraft) => void): Promise<void>;
  toggleSet(exUid: string, setId: string): Promise<void>;
  startTimer(sec: number, label?: string): Promise<void>;
  adjustTimer(deltaSec: number): Promise<void>;
  pauseTimer(): Promise<void>;
  resumeTimer(): Promise<void>;
  skipTimer(): Promise<void>;
  togglePause(): Promise<void>;
  finish(): Promise<Workout | null>;
  discard(): Promise<void>;
}

let persistChain: Promise<unknown> = Promise.resolve();
const persist = (d: ActiveDraft | null) => {
  // Serialize writes so an older snapshot can never overwrite a newer one.
  persistChain = persistChain.then(async (): Promise<void> => { if (d) await db.drafts.put(d); else await db.drafts.delete('active'); }).catch((e) => console.error('Draft save failed', e));
  return persistChain;
};

export const useWorkout = create<State>((set, get) => ({
  draft: null,
  loaded: false,
  finishing: false,

  async init() {
    const d = await db.drafts.get('active');
    set({ draft: d ?? null, loaded: true });
  },

  async start({ name, routine, exercises }) {
    if (get().draft) return;
    const now = Date.now();
    let exs: WorkoutExercise[] = exercises ?? [];
    if (routine) {
      const built = await Promise.all(routine.exercises.map((re) => makeWorkoutExercise(re.exerciseId, re.sets, re.restSec, { notes: re.notes, groupId: re.groupId, groupType: re.groupType })));
      exs = built.filter((x): x is WorkoutExercise => !!x);
    }
    const s = await getSettings();
    const draft: ActiveDraft = {
      id: 'active', pausedAt: null, pausedTotalMs: 0, timer: null, updatedAt: now,
      workout: {
        id: uid(), name: name ?? routine?.name ?? defaultName(now), routineId: routine?.id, routineSnapshot: routine ? JSON.stringify(routine) : undefined,
        startedAt: now, tzOffsetMin: new Date(now).getTimezoneOffset(), localDate: localDate(now), exercises: exs, createdAt: now, updatedAt: now,
        bodyweightKg: s.bodyweightKg,
      },
    };
    set({ draft });
    await persist(draft);
  },

  async mutate(fn) {
    const cur = get().draft;
    if (!cur) return;
    const next = structuredClone(cur);
    fn(next);
    next.updatedAt = Date.now();
    next.workout.updatedAt = next.updatedAt;
    set({ draft: next });
    await persist(next);
  },

  async toggleSet(exUid, setId) {
    let startRest: number | null = null;
    await get().mutate((d) => {
      const ex = d.workout.exercises.find((e) => e.uid === exUid);
      const s = ex?.sets.find((x) => x.id === setId);
      if (!ex || !s) return;
      if (!s.done) {
        // Fill blanks from targets so a tap-to-complete logs the prescribed work
        const idx = ex.sets.indexOf(s);
        const tgt = ex.targets?.[idx];
        if (s.reps == null && tgt?.repsHi != null && ['weight_reps', 'reps', 'added_weight_reps', 'assisted_reps'].includes(ex.tracking)) s.reps = tgt.repsLo ?? tgt.repsHi;
        if (s.duration == null && tgt?.duration != null) s.duration = tgt.duration;
        s.done = true; s.completedAt = Date.now();
        // In a superset, rest only after the last exercise of the group
        const group = ex.groupId ? d.workout.exercises.filter((e) => e.groupId === ex.groupId) : [ex];
        if (group[group.length - 1].uid === ex.uid && ex.restSec > 0) startRest = ex.restSec;
      } else { s.done = false; s.completedAt = undefined; }
    });
    const settings = await getSettings();
    if (startRest) { if (settings.haptics) void haptic('success'); await get().startTimer(startRest); }
  },

  async startTimer(sec, label) {
    const endsAt = Date.now() + sec * 1000;
    await get().mutate((d) => { d.timer = { endsAt, durationSec: sec, pausedRemainingMs: null, label }; });
    const s = await getSettings();
    if (s.notifications) void scheduleRestNotification(endsAt);
  },
  async adjustTimer(delta) {
    await get().mutate((d) => {
      const t = d.timer; if (!t) return;
      if (t.pausedRemainingMs != null) t.pausedRemainingMs = Math.max(0, t.pausedRemainingMs + delta * 1000);
      else if (t.endsAt) t.endsAt = Math.max(Date.now(), t.endsAt + delta * 1000);
      t.durationSec = Math.max(0, t.durationSec + delta);
    });
    const t = get().draft?.timer; const s = await getSettings();
    if (t?.endsAt && t.pausedRemainingMs == null && s.notifications) void scheduleRestNotification(t.endsAt);
  },
  async pauseTimer() {
    await get().mutate((d) => { if (d.timer && d.timer.pausedRemainingMs == null) { d.timer.pausedRemainingMs = remainingMs(d.timer); d.timer.endsAt = null; } });
    void cancelRestNotification();
  },
  async resumeTimer() {
    await get().mutate((d) => { if (d.timer && d.timer.pausedRemainingMs != null) { d.timer.endsAt = Date.now() + d.timer.pausedRemainingMs; d.timer.pausedRemainingMs = null; } });
    const t = get().draft?.timer; const s = await getSettings();
    if (t?.endsAt && s.notifications) void scheduleRestNotification(t.endsAt);
  },
  async skipTimer() { await get().mutate((d) => { d.timer = null; }); void cancelRestNotification(); },

  async togglePause() {
    await get().mutate((d) => {
      if (d.pausedAt) { d.pausedTotalMs += Date.now() - d.pausedAt; d.pausedAt = null; }
      else d.pausedAt = Date.now();
    });
  },

  async finish() {
    const d = get().draft;
    if (!d || get().finishing) return null; // duplicate-completion guard (double taps)
    set({ finishing: true });
    try {
      const now = Date.now();
      const durationSec = elapsedSec(d, now);
      const exercises = d.workout.exercises
        .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
        .filter((e) => e.sets.length > 0);
      const workout: Workout = { ...d.workout, exercises, endedAt: now, durationSec, updatedAt: now };
      await db.transaction('rw', db.workouts, db.drafts, async () => {
        // Idempotent: the workout id is fixed at start, so a retry cannot create a duplicate.
        const existing = await db.workouts.get(workout.id);
        if (!existing) await db.workouts.add(workout);
        await db.drafts.delete('active');
      });
      void cancelRestNotification();
      set({ draft: null });
      return workout;
    } finally {
      set({ finishing: false });
    }
  },

  async discard() {
    set({ draft: null });
    void cancelRestNotification();
    await persist(null);
  },
}));

function defaultName(ts: number) {
  const h = new Date(ts).getHours();
  return h < 11 ? 'Morning Workout' : h < 16 ? 'Afternoon Workout' : 'Evening Workout';
}

/** Global rest-timer alarm: fires once per deadline while the app is open or when it returns. */
let alarmedFor: number | null = null;
export function checkTimerAlarm() {
  const d = useWorkout.getState().draft;
  const t = d?.timer;
  if (!t || t.endsAt == null || t.pausedRemainingMs != null) return;
  if (Date.now() >= t.endsAt && alarmedFor !== t.endsAt) {
    alarmedFor = t.endsAt;
    void getSettings().then((s) => {
      // Only alert if it ended recently; stale deadlines (app closed for long) just clear silently.
      if (Date.now() - t.endsAt! < 60_000) { if (s.sound) beep(); if (s.haptics) void haptic('success'); }
      void useWorkout.getState().skipTimer();
    });
  }
}

export async function lastPerformance(exerciseId: string, excludeWorkoutId?: string): Promise<WorkoutExercise | null> {
  const ws = await db.workouts.orderBy('startedAt').reverse().limit(200).toArray();
  for (const w of ws) {
    if (w.id === excludeWorkoutId) continue;
    const e = w.exercises.find((x) => x.exerciseId === exerciseId);
    if (e) return e;
  }
  return null;
}
