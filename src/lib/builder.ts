import type { Equipment, Exercise, Goal, Muscle, Pattern, RoutineExercise } from '../db/types';
import { EXERCISES } from '../data/exercises';
import { uid } from './id';

export interface BuilderInput {
  goal: Goal;
  experience: 'beginner' | 'intermediate' | 'advanced';
  days: number; // 1-7
  minutes: number;
  equipment: Equipment[];
  priority: Muscle[];
  excluded: string[];
  preferred: string[];
  historyCounts?: Record<string, number>;
}

type Slot = { pattern?: Pattern; muscle: Muscle; compound: boolean };
interface BuiltDay { name: string; exercises: RoutineExercise[]; estMinutes: number; notes: string[] }
export interface BuilderResult { split: string; days: BuiltDay[]; explanations: string[]; conflicts: string[] }

const S = (muscle: Muscle, pattern?: Pattern, compound = !!pattern && pattern !== 'isolation'): Slot => ({ muscle, pattern, compound });

const TEMPLATES: Record<string, Slot[]> = {
  full_a: [S('quads', 'squat'), S('chest', 'horizontal_push'), S('upper_back', 'horizontal_pull'), S('hamstrings', 'hinge'), S('side_delts', 'isolation'), S('abs', 'core')],
  full_b: [S('hamstrings', 'hinge'), S('front_delts', 'vertical_push'), S('lats', 'vertical_pull'), S('quads', 'lunge'), S('biceps', 'isolation'), S('triceps', 'isolation')],
  full_c: [S('quads', 'squat'), S('chest', 'horizontal_push'), S('lats', 'vertical_pull'), S('glutes', 'hinge'), S('rear_delts', 'isolation'), S('calves', 'isolation')],
  upper: [S('chest', 'horizontal_push'), S('upper_back', 'horizontal_pull'), S('front_delts', 'vertical_push'), S('lats', 'vertical_pull'), S('side_delts', 'isolation'), S('biceps', 'isolation'), S('triceps', 'isolation')],
  lower: [S('quads', 'squat'), S('hamstrings', 'hinge'), S('quads', 'lunge'), S('hamstrings', 'isolation'), S('calves', 'isolation'), S('abs', 'core')],
  push: [S('chest', 'horizontal_push'), S('front_delts', 'vertical_push'), S('chest', 'horizontal_push'), S('side_delts', 'isolation'), S('triceps', 'isolation'), S('chest', 'isolation')],
  pull: [S('upper_back', 'horizontal_pull'), S('lats', 'vertical_pull'), S('lats', 'horizontal_pull'), S('rear_delts', 'isolation'), S('biceps', 'isolation'), S('biceps', 'isolation')],
  legs: [S('quads', 'squat'), S('hamstrings', 'hinge'), S('quads', 'squat'), S('hamstrings', 'isolation'), S('quads', 'isolation'), S('calves', 'isolation'), S('abs', 'core')],
  conditioning: [S('abs', 'core'), S('obliques', 'core'), S('cardio', 'cardio'), S('forearms', 'carry')],
};

function plan(days: number): { split: string; days: [string, string][] } {
  const P: [string, string][] = [['Push', 'push'], ['Pull', 'pull'], ['Legs', 'legs']];
  switch (Math.max(1, Math.min(7, days))) {
    case 1: return { split: 'Full body (1 day)', days: [['Full Body', 'full_a']] };
    case 2: return { split: 'Full body (2 days)', days: [['Full Body A', 'full_a'], ['Full Body B', 'full_b']] };
    case 3: return { split: 'Full body (3 days)', days: [['Full Body A', 'full_a'], ['Full Body B', 'full_b'], ['Full Body C', 'full_c']] };
    case 4: return { split: 'Upper / Lower', days: [['Upper A', 'upper'], ['Lower A', 'lower'], ['Upper B', 'upper'], ['Lower B', 'lower']] };
    case 5: return { split: 'Upper / Lower + Push / Pull / Legs', days: [['Upper', 'upper'], ['Lower', 'lower'], ...P] };
    case 6: return { split: 'Push / Pull / Legs ×2', days: [...P, ...P.map(([n, t]) => [n + ' B', t] as [string, string])] };
    default: return { split: 'Push / Pull / Legs ×2 + Conditioning', days: [...P, ...P.map(([n, t]) => [n + ' B', t] as [string, string]), ['Core & Conditioning', 'conditioning']] };
  }
}

function scheme(goal: Goal, compound: boolean, exp: BuilderInput['experience']) {
  const base = (() => {
    switch (goal) {
      case 'strength': case 'powerlifting': return compound ? { sets: 4, lo: 3, hi: 6, rest: 180 } : { sets: 3, lo: 8, hi: 12, rest: 90 };
      case 'powerbuilding': return compound ? { sets: 4, lo: 4, hi: 6, rest: 180 } : { sets: 3, lo: 10, hi: 15, rest: 75 };
      case 'endurance': return { sets: 3, lo: 15, hi: 20, rest: 45 };
      case 'calisthenics': return compound ? { sets: 3, lo: 5, hi: 12, rest: 120 } : { sets: 3, lo: 10, hi: 15, rest: 60 };
      case 'hypertrophy': return compound ? { sets: 3, lo: 6, hi: 10, rest: 120 } : { sets: 3, lo: 10, hi: 15, rest: 75 };
      default: return compound ? { sets: 3, lo: 6, hi: 10, rest: 120 } : { sets: 2, lo: 10, hi: 15, rest: 60 };
    }
  })();
  if (exp === 'beginner') base.sets = Math.min(base.sets, 3);
  return base;
}

export const estimateMinutes = (exs: RoutineExercise[]) =>
  Math.round(exs.reduce((a, e) => a + e.sets.length * (45 + e.restSec), 0) / 60 + 5 + exs.length * 1.5);

const EQUIP_COMPAT = (allowed: Set<Equipment>) => (e: Exercise) => {
  if (allowed.has(e.equipment)) return true;
  if (e.equipment === 'ez_bar' || e.equipment === 'trap_bar') return allowed.has('barbell');
  if (e.equipment === 'weighted_bodyweight') return allowed.has('bodyweight') && (allowed.has('dumbbell') || allowed.has('kettlebell'));
  return false;
};

export function buildProgram(input: BuilderInput): BuilderResult {
  const explanations: string[] = [];
  const conflicts: string[] = [];
  const allowed = new Set<Equipment>(input.equipment.length ? input.equipment : ['bodyweight']);
  allowed.add('bodyweight');
  if (!input.equipment.length) conflicts.push('No equipment selected — using bodyweight exercises only.');
  const excluded = new Set(input.excluded);
  const preferred = new Set(input.preferred);
  const pool = EXERCISES.filter((e) => !excluded.has(e.id) && EQUIP_COMPAT(allowed)(e) && e.pattern !== 'mobility');
  const p = plan(input.days);
  explanations.push(`${p.split}: chosen for ${input.days} training day(s) per week so each major muscle is trained ${input.days >= 4 ? 'about twice' : input.days === 1 ? 'once' : 'two to three times'} weekly.`);
  if (input.days === 7) explanations.push('Seven days leaves no full rest day. The seventh day is light core and conditioning; consider taking it off when tired.');
  if (input.experience === 'beginner' && input.days > 4) explanations.push('As a beginner, 3–4 days is usually enough. More days are included because you asked for them.');

  const usedWeek = new Map<string, number>();
  const days: BuiltDay[] = p.days.map(([name, tpl]) => {
    let slots = [...TEMPLATES[tpl]];
    // Add priority muscles as extra isolation slots (once per day where relevant)
    for (const m of input.priority) if (!slots.some((s) => s.muscle === m && !s.compound)) slots.push(S(m, 'isolation', false));
    const usedDay = new Set<string>();
    const exs: RoutineExercise[] = [];
    const notes: string[] = [];
    for (const slot of slots) {
      const cands = pool.filter((e) => !usedDay.has(e.id) && e.primary.includes(slot.muscle) && (!slot.pattern || e.pattern === slot.pattern || (slot.pattern === 'isolation' && e.pattern === 'isolation')));
      const fallback = cands.length ? cands : pool.filter((e) => !usedDay.has(e.id) && e.primary.includes(slot.muscle));
      if (!fallback.length) { notes.push(`No ${slot.muscle.replace('_', ' ')} exercise matches your equipment and exclusions.`); continue; }
      const scored = fallback.map((e) => {
        let s = 0;
        if (preferred.has(e.id)) s += 100;
        s += (input.historyCounts?.[e.id] ?? 0) * 2;
        s -= (usedWeek.get(e.id) ?? 0) * 8; // variety across the week
        if (slot.compound && ['barbell', 'dumbbell'].includes(e.equipment)) s += input.experience === 'beginner' ? 2 : 4;
        if (input.experience === 'beginner' && ['machine', 'cable'].includes(e.equipment)) s += 3;
        if (input.experience === 'beginner' && /snatch|clean|muscle-up|planche|lever|dragon|pistol|deficit|zercher/i.test(e.name)) s -= 20;
        if (e.unilateral) s -= 1;
        if (e.primary[0] === slot.muscle) s += 3;
        return { e, s };
      }).sort((a, b) => b.s - a.s || a.e.name.localeCompare(b.e.name));
      const pick = scored[0].e;
      usedDay.add(pick.id);
      usedWeek.set(pick.id, (usedWeek.get(pick.id) ?? 0) + 1);
      const sc = scheme(input.goal, slot.compound, input.experience);
      const timeBased = pick.tracking === 'duration' || pick.tracking === 'load_duration' || pick.tracking === 'distance_duration';
      exs.push({
        uid: uid(), exerciseId: pick.id, restSec: sc.rest,
        sets: Array.from({ length: sc.sets }, () => (timeBased ? { type: 'normal' as const, duration: pick.tracking === 'distance_duration' ? 600 : 30 } : { type: 'normal' as const, repsLo: sc.lo, repsHi: sc.hi })),
        progression: !timeBased && ['weight_reps'].includes(pick.tracking) ? { enabled: true, repsLo: sc.lo, repsHi: sc.hi, increment: pick.equipment === 'barbell' ? 2.5 : 2, sessions: 1 } : undefined,
      });
    }
    // Trim accessories from the end until the estimate fits the session length
    let trimmed = 0;
    while (exs.length > 3 && estimateMinutes(exs) > input.minutes) { exs.pop(); trimmed++; }
    if (trimmed) notes.push(`Removed ${trimmed} accessory exercise(s) to fit about ${input.minutes} minutes.`);
    const est = estimateMinutes(exs);
    if (est > input.minutes + 5) notes.push(`Estimated ${est} min exceeds your ${input.minutes}-minute target even after trimming. Reduce sets or rest to shorten it.`);
    return { name, exercises: exs, estMinutes: est, notes };
  });
  for (const d of days) d.notes.forEach((n) => conflicts.push(`${d.name}: ${n}`));
  if (input.priority.length) explanations.push(`Extra isolation work was added for your priority muscles: ${input.priority.join(', ').replace(/_/g, ' ')}.`);
  if (input.preferred.length) explanations.push('Preferred exercises are picked whenever they fit a slot.');
  explanations.push('Rest times and rep ranges follow your goal. Everything can be edited after creation.');
  return { split: p.split, days, explanations, conflicts };
}

export function validateBuilt(r: BuilderResult, input: BuilderInput): string[] {
  const errs: string[] = [];
  const ex = new Set(input.excluded);
  for (const d of r.days) {
    const ids = d.exercises.map((e) => e.exerciseId);
    if (new Set(ids).size !== ids.length) errs.push(`${d.name} contains duplicate exercises.`);
    if (ids.some((i) => ex.has(i))) errs.push(`${d.name} contains an excluded exercise.`);
    if (!ids.length) errs.push(`${d.name} has no exercises.`);
  }
  return errs;
}
