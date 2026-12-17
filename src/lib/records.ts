import type { TrackingType, Workout } from '../db/types';
import { epley, isWorking, setVolume } from './calc';
import { round } from './units';

export type RecordKind =
  | 'max_load' | 'max_reps' | 'e1rm' | 'max_set_volume' | 'max_workout_volume'
  | 'max_added_load' | 'least_assistance' | 'longest_duration' | 'longest_distance';

export const RECORD_LABEL: Record<RecordKind, string> = {
  max_load: 'Heaviest weight',
  max_reps: 'Most reps (single set)',
  e1rm: 'Best estimated 1RM (Epley)',
  max_set_volume: 'Best set volume',
  max_workout_volume: 'Best session volume',
  max_added_load: 'Heaviest added weight',
  least_assistance: 'Least assistance',
  longest_duration: 'Longest duration',
  longest_distance: 'Longest distance',
};

export interface RecordEntry { kind: RecordKind; value: number; reps?: number; weight?: number; workoutId: string; date: number }
export interface ExerciseRecords {
  exerciseId: string;
  tracking: TrackingType;
  records: Partial<Record<RecordKind, RecordEntry>>;
  repsAtLoad: Record<string, { reps: number; workoutId: string; date: number }>;
}

const lowerIsBetter = (k: RecordKind) => k === 'least_assistance';

function consider(r: ExerciseRecords, e: RecordEntry): boolean {
  const cur = r.records[e.kind];
  const better = !cur || (lowerIsBetter(e.kind) ? e.value < cur.value : e.value > cur.value);
  if (better) r.records[e.kind] = e;
  return better;
}

/** Candidate record values produced by one workout for one exercise (best per kind). */
export function candidates(w: Workout): Map<string, { tracking: TrackingType; entries: RecordEntry[]; loads: Record<string, number> }> {
  const out = new Map<string, { tracking: TrackingType; entries: RecordEntry[]; loads: Record<string, number> }>();
  for (const ex of w.exercises) {
    // Records are keyed by exercise + tracking type, so incompatible types never mix.
    const key = `${ex.exerciseId}|${ex.tracking}`;
    const slot = out.get(key) ?? { tracking: ex.tracking, entries: [], loads: {} };
    out.set(key, slot);
    const best: Partial<Record<RecordKind, RecordEntry>> = {};
    const put = (kind: RecordKind, value: number, extra: Partial<RecordEntry> = {}) => {
      if (!(value > 0) && kind !== 'least_assistance') return;
      const cur = best[kind];
      if (!cur || (lowerIsBetter(kind) ? value < cur.value : value > cur.value))
        best[kind] = { kind, value: round(value, 3), workoutId: w.id, date: w.startedAt, ...extra };
    };
    let sessionVol = 0;
    for (const s of ex.sets) {
      if (!isWorking(s)) continue;
      const reps = s.reps ?? 0, wt = s.weight ?? 0;
      switch (ex.tracking) {
        case 'weight_reps': {
          if (reps >= 1) put('max_load', wt, { reps, weight: wt });
          const e = epley(wt, reps); if (e) put('e1rm', e, { reps, weight: wt });
          put('max_reps', reps, { weight: wt });
          const v = setVolume(ex.tracking, s); put('max_set_volume', v, { reps, weight: wt }); sessionVol += v;
          if (wt > 0 && reps > 0) { const k = String(round(wt, 3)); slot.loads[k] = Math.max(slot.loads[k] ?? 0, reps); }
          break;
        }
        case 'added_weight_reps': {
          if (reps >= 1) put('max_added_load', wt, { reps, weight: wt });
          put('max_reps', reps, { weight: wt });
          sessionVol += setVolume(ex.tracking, s);
          if (reps > 0) { const k = String(round(wt, 3)); slot.loads[k] = Math.max(slot.loads[k] ?? 0, reps); }
          break;
        }
        case 'assisted_reps':
          if (reps >= 1) put('least_assistance', wt, { reps, weight: wt });
          put('max_reps', reps, { weight: wt });
          break;
        case 'reps': put('max_reps', reps); break;
        case 'duration': case 'load_duration':
          put('longest_duration', s.duration ?? 0, { weight: wt }); if (ex.tracking === 'load_duration' && wt) put('max_load', wt); break;
        case 'distance': case 'distance_duration': case 'load_distance':
          put('longest_distance', s.distance ?? 0, { weight: wt }); if (ex.tracking === 'load_distance' && wt) put('max_load', wt); break;
      }
    }
    if (sessionVol > 0) put('max_workout_volume', sessionVol);
    slot.entries.push(...Object.values(best) as RecordEntry[]);
  }
  return out;
}

/** Full recompute from history. Always correct after edits/deletions because nothing is cached. */
export function computeRecords(workouts: Workout[]): Map<string, ExerciseRecords> {
  const sorted = [...workouts].sort((a, b) => a.startedAt - b.startedAt);
  const map = new Map<string, ExerciseRecords>();
  for (const w of sorted) {
    for (const [key, c] of candidates(w)) {
      const [exerciseId] = key.split('|');
      const r = map.get(key) ?? { exerciseId, tracking: c.tracking, records: {}, repsAtLoad: {} };
      map.set(key, r);
      c.entries.forEach((e) => consider(r, e));
      for (const [load, reps] of Object.entries(c.loads)) {
        if (!r.repsAtLoad[load] || reps > r.repsAtLoad[load].reps) r.repsAtLoad[load] = { reps, workoutId: w.id, date: w.startedAt };
      }
    }
  }
  return map;
}

export interface PREvent { exerciseId: string; name: string; kind: RecordKind; value: number; previous?: number; reps?: number; weight?: number }

/** Records set by `w` relative to all workouts that started before it. One event per exercise+kind. */
export function detectPRs(w: Workout, history: Workout[]): PREvent[] {
  const prior = computeRecords(history.filter((h) => h.id !== w.id && h.startedAt < w.startedAt));
  const out: PREvent[] = [];
  for (const [key, c] of candidates(w)) {
    const prev = prior.get(key);
    if (!prev) continue; // first time doing an exercise is a baseline, not a PR
    const name = w.exercises.find((e) => `${e.exerciseId}|${e.tracking}` === key)?.name ?? '';
    for (const e of c.entries) {
      const p = prev.records[e.kind];
      const better = !p ? false : lowerIsBetter(e.kind) ? e.value < p.value : e.value > p.value;
      if (better) out.push({ exerciseId: c.tracking ? key.split('|')[0] : '', name, kind: e.kind, value: e.value, previous: p?.value, reps: e.reps, weight: e.weight });
    }
  }
  return out;
}
