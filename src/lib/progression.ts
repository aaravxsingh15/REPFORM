import type { ProgressionConfig, Workout } from '../db/types';
import { isWorking } from './calc';
import { round } from './units';

export interface Suggestion {
  exerciseId: string;
  action: 'increase' | 'hold' | 'none';
  currentWeight?: number;
  suggestedWeight?: number;
  targetReps?: number;
  reason: string;
  key: string; // stable id for accept/reject dedupe
}

export const DEFAULT_PROGRESSION: ProgressionConfig = { enabled: true, repsLo: 8, repsHi: 12, increment: 2.5, sessions: 1 };

/** Double progression: add load only after every working set hits the top of the rep range
 *  at the same load for `sessions` consecutive qualifying sessions. Never applied automatically. */
export function doubleProgression(exerciseId: string, cfg: ProgressionConfig, workingSets: number, history: Workout[]): Suggestion {
  const base = { exerciseId, key: '' };
  if (!cfg.enabled) return { ...base, action: 'none', reason: 'Progression suggestions are off for this exercise.' };
  const sessions = [...history]
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((w) => ({ w, ex: w.exercises.find((e) => e.exerciseId === exerciseId && e.tracking === 'weight_reps') }))
    .filter((x) => x.ex && x.ex.sets.some(isWorking))
    .slice(0, Math.max(1, cfg.sessions));
  if (sessions.length < cfg.sessions)
    return { ...base, action: 'none', reason: `Not enough history yet: need ${cfg.sessions} completed session(s) with this exercise.` };

  const latest = sessions[0];
  const latestSets = latest.ex!.sets.filter(isWorking);
  const topWeight = Math.max(...latestSets.map((s) => s.weight ?? 0));
  const key = `${exerciseId}:${latest.w.id}`;
  if (!(topWeight > 0)) return { ...base, key, action: 'none', reason: 'No weighted working sets recorded.' };

  for (const { ex, w } of sessions) {
    const sets = ex!.sets.filter(isWorking).filter((s) => round(s.weight ?? 0, 3) === round(topWeight, 3));
    if (sets.length < workingSets)
      return { ...base, key, action: 'hold', currentWeight: topWeight, targetReps: cfg.repsHi,
        reason: `Only ${sets.length} of ${workingSets} working sets were completed at ${topWeight} kg on ${new Date(w.startedAt).toLocaleDateString()}. Keep the load and complete all sets.` };
    const missed = sets.filter((s) => (s.reps ?? 0) < cfg.repsHi);
    if (missed.length) {
      const below = sets.some((s) => (s.reps ?? 0) < cfg.repsLo);
      return { ...base, key, action: 'hold', currentWeight: topWeight, targetReps: cfg.repsHi,
        reason: below
          ? `Some sets fell below ${cfg.repsLo} reps. Keep ${topWeight} kg, or reduce it if this repeats.`
          : `Keep ${topWeight} kg and add reps until every set reaches ${cfg.repsHi}.` };
    }
  }
  const next = round(topWeight + cfg.increment, 3);
  return { ...base, key, action: 'increase', currentWeight: topWeight, suggestedWeight: next, targetReps: cfg.repsLo,
    reason: `All ${workingSets} sets reached ${cfg.repsHi} reps at ${topWeight} kg in ${cfg.sessions} session(s). Optional: try ${next} kg for ${cfg.repsLo}+ reps.` };
}
