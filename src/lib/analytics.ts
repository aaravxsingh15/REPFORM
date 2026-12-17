import type { Muscle, Workout } from '../db/types';
import { isWorking, workoutStats } from './calc';
import { localDate, parseLocalDate, startOfWeek } from './id';
import { detectPRs, type PREvent } from './records';

export type Range = '7d' | '30d' | '90d' | '6m' | '1y' | 'all' | 'custom';
export function rangeStart(r: Range, now = new Date()): string | null {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sub = { '7d': 6, '30d': 29, '90d': 89, '6m': 182, '1y': 364 } as Record<string, number>;
  if (r === 'all' || r === 'custom') return null;
  d.setDate(d.getDate() - sub[r]);
  return localDate(d.getTime());
}

export function inRange(ws: Workout[], from: string | null, to: string | null) {
  return ws.filter((w) => (!from || w.localDate >= from) && (!to || w.localDate <= to));
}

/** Weekly buckets (Monday start, local calendar) including empty weeks. */
export function weekly(ws: Workout[]) {
  if (!ws.length) return [];
  const sorted = [...ws].sort((a, b) => a.startedAt - b.startedAt);
  const first = startOfWeek(parseLocalDate(sorted[0].localDate));
  const last = startOfWeek(parseLocalDate(sorted[sorted.length - 1].localDate));
  const buckets = new Map<string, { date: number; sessions: number; volume: number; sets: number; minutes: number }>();
  for (const d = new Date(first); d <= last; d.setDate(d.getDate() + 7)) buckets.set(localDate(d.getTime()), { date: d.getTime(), sessions: 0, volume: 0, sets: 0, minutes: 0 });
  for (const w of sorted) {
    const k = localDate(startOfWeek(parseLocalDate(w.localDate)).getTime());
    const b = buckets.get(k)!; const st = workoutStats(w);
    b.sessions++; b.volume += st.volume; b.sets += st.sets; b.minutes += Math.round(w.durationSec / 60);
  }
  return [...buckets.values()];
}

export function monthly(ws: Workout[]) {
  const m = new Map<string, { date: number; volume: number; sessions: number }>();
  for (const w of ws) {
    const k = w.localDate.slice(0, 7);
    const b = m.get(k) ?? { date: parseLocalDate(k + '-01').getTime(), volume: 0, sessions: 0 };
    b.volume += workoutStats(w).volume; b.sessions++; m.set(k, b);
  }
  return [...m.values()].sort((a, b) => a.date - b.date);
}

/** Working sets per primary muscle (each set counts once for each primary muscle). */
export function muscleSets(ws: Workout[]) {
  const m = new Map<Muscle, number>();
  for (const w of ws) for (const e of w.exercises) {
    const n = e.sets.filter(isWorking).length;
    if (!n) continue;
    for (const mu of e.primary ?? []) m.set(mu, (m.get(mu) ?? 0) + n);
  }
  return [...m.entries()].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets);
}

export function prTimeline(all: Workout[], subset: Workout[]): (PREvent & { date: number; workoutId: string })[] {
  const out: (PREvent & { date: number; workoutId: string })[] = [];
  for (const w of [...subset].sort((a, b) => b.startedAt - a.startedAt).slice(0, 60))
    for (const p of detectPRs(w, all)) if (['max_load', 'e1rm', 'max_reps', 'max_added_load', 'least_assistance', 'longest_distance', 'longest_duration'].includes(p.kind)) out.push({ ...p, date: w.startedAt, workoutId: w.id });
  return out;
}
