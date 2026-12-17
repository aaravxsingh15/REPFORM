export interface CounterState { reps: number; undo: number[]; rounds: number }
export type CounterAction = { type: 'add'; n: number } | { type: 'undo' } | { type: 'round' } | { type: 'reset' };
const MAX_UNDO = 200;
export const MAX_REPS = 1_000_000;

/** Pure counter reducer. Undo history is bounded so long sessions stay O(1) in memory. */
export function counter(s: CounterState, a: CounterAction): CounterState {
  switch (a.type) {
    case 'add': {
      const n = Math.max(0, Math.min(MAX_REPS - s.reps, Math.floor(a.n)));
      if (!n) return s;
      const undo = s.undo.length >= MAX_UNDO ? [...s.undo.slice(1), n] : [...s.undo, n];
      return { ...s, reps: s.reps + n, undo };
    }
    case 'undo': {
      if (!s.undo.length) return s;
      const n = s.undo[s.undo.length - 1];
      return { ...s, reps: Math.max(0, s.reps - n), undo: s.undo.slice(0, -1) };
    }
    case 'round': return { ...s, rounds: s.rounds + 1 };
    case 'reset': return { reps: 0, undo: [], rounds: 0 };
  }
}
