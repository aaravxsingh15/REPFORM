import type { TrackingType, Workout, WorkoutExercise, WorkoutSet } from '../db/types';
import { round } from './units';

export const isWorking = (s: WorkoutSet) => s.done && s.type !== 'warmup';

/** External load lifted in a set (kg). Assisted/bodyweight-only sets contribute no external load. */
export function setLoad(tracking: TrackingType, s: WorkoutSet): number {
  if (tracking === 'weight_reps' || tracking === 'added_weight_reps') return s.weight ?? 0;
  return 0;
}

/** Set volume = external load × reps, completed non-warm-up sets only. */
export function setVolume(tracking: TrackingType, s: WorkoutSet): number {
  if (!isWorking(s)) return 0;
  return round(setLoad(tracking, s) * (s.reps ?? 0), 3);
}

export function exerciseVolume(ex: WorkoutExercise): number {
  return round(ex.sets.reduce((a, s) => a + setVolume(ex.tracking, s), 0), 3);
}

export function workoutVolume(w: Pick<Workout, 'exercises'>): number {
  return round(w.exercises.reduce((a, e) => a + exerciseVolume(e), 0), 3);
}

export function workoutStats(w: Pick<Workout, 'exercises'>) {
  let sets = 0, reps = 0, exercises = 0;
  for (const e of w.exercises) {
    const working = e.sets.filter(isWorking);
    if (working.length) exercises++;
    sets += working.length;
    reps += working.reduce((a, s) => a + (s.reps ?? 0), 0);
  }
  return { sets, reps, exercises, volume: workoutVolume(w) };
}

export const E1RM_MAX_REPS = 12;

/** Epley estimate. A single rep returns the actual load. Returns undefined outside 1–12 reps. */
export function epley(weight: number, reps: number): number | undefined {
  if (!(weight > 0) || !(reps >= 1) || reps > E1RM_MAX_REPS || !Number.isInteger(reps)) return undefined;
  if (reps === 1) return weight;
  return round(weight * (1 + reps / 30), 2);
}

export function percentOf(oneRm: number, pct: number) { return round((oneRm * pct) / 100, 2); }

// ---------------- Plate calculator ----------------
export interface PlateItem { size: number; count?: number } // count = pairs available; undefined = unlimited
export interface PlateResult {
  exact: boolean;
  perSide: number[];
  achieved: number;
  below?: { total: number; perSide: number[] };
  above?: { total: number; perSide: number[] };
  error?: string;
}

const SCALE = 1000;

function solvePerSide(plates: PlateItem[], maxUnits: number): { best: Int32Array; prev: Int32Array; used: Int32Array } {
  // BFS-like DP for minimum plate count per achievable per-side load (in grams)
  const best = new Int32Array(maxUnits + 1).fill(-1);
  const prev = new Int32Array(maxUnits + 1).fill(-1);
  const used = new Int32Array(maxUnits + 1).fill(-1);
  best[0] = 0;
  // expand bounded items into individual plates (one plate per side per pair)
  const items: number[] = [];
  for (const p of plates) {
    const units = Math.round(p.size * SCALE);
    if (units <= 0) continue;
    const n = p.count ?? Math.floor(maxUnits / units);
    for (let i = 0; i < n; i++) items.push(units);
  }
  items.sort((a, b) => b - a);
  for (const it of items) {
    for (let v = maxUnits; v >= it; v--) {
      if (best[v - it] >= 0 && (best[v] < 0 || best[v - it] + 1 < best[v])) {
        best[v] = best[v - it] + 1; prev[v] = v - it; used[v] = it;
      }
    }
  }
  return { best, prev, used };
}

function trace(prev: Int32Array, used: Int32Array, v: number): number[] {
  const out: number[] = [];
  while (v > 0 && used[v] > 0) { out.push(used[v] / SCALE); v = prev[v]; }
  return out.sort((a, b) => b - a);
}

/** Conventional heaviest-first loading; returns null when it cannot hit the target exactly. */
function greedyPlates(plates: PlateItem[], units: number): number[] | null {
  const out: number[] = [];
  let left = units;
  for (const p of [...plates].sort((a, b) => b.size - a.size)) {
    const u = Math.round(p.size * SCALE);
    if (u <= 0) continue;
    let n = Math.floor(left / u);
    if (p.count != null) n = Math.min(n, p.count);
    for (let i = 0; i < n; i++) out.push(p.size);
    left -= n * u;
  }
  return left === 0 ? out : null;
}

export function plateCalc(target: number, bar: number, plates: PlateItem[]): PlateResult {
  if (!(target >= 0) || !(bar >= 0)) return { exact: false, perSide: [], achieved: bar, error: 'Enter valid numbers.' };
  if (target < bar) return { exact: false, perSide: [], achieved: bar, error: 'Target is lighter than the bar.', above: { total: bar, perSide: [] } };
  const perSideTarget = Math.round(((target - bar) / 2) * SCALE);
  const maxUnits = perSideTarget + Math.round(25 * SCALE);
  const { best, prev, used } = solvePerSide(plates, maxUnits);
  const greedy = greedyPlates(plates, perSideTarget);
  if (greedy) return { exact: true, perSide: greedy, achieved: target };
  if (best[perSideTarget] >= 0) {
    const perSide = trace(prev, used, perSideTarget);
    return { exact: true, perSide, achieved: target };
  }
  let lo = perSideTarget; while (lo > 0 && best[lo] < 0) lo--;
  let hi = perSideTarget; while (hi <= maxUnits && best[hi] < 0) hi++;
  const res: PlateResult = { exact: false, perSide: [], achieved: bar };
  res.below = { total: round(bar + (2 * lo) / SCALE, 3), perSide: trace(prev, used, lo) };
  if (hi <= maxUnits) res.above = { total: round(bar + (2 * hi) / SCALE, 3), perSide: trace(prev, used, hi) };
  return res;
}
