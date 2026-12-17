import { describe, expect, it } from 'vitest';
import { epley, plateCalc, workoutStats, workoutVolume } from './calc';
import { fromDisplay, kgToLb, lbToKg, parseNum, round, toDisplay } from './units';
import { computeRecords, detectPRs } from './records';
import { doubleProgression } from './progression';
import { EXERCISES, EXERCISE_MAP } from '../data/exercises';
import type { Workout, WorkoutSet } from '../db/types';

const set = (weight: number, reps: number, extra: Partial<WorkoutSet> = {}): WorkoutSet => ({ id: Math.random().toString(), type: 'normal', weight, reps, done: true, ...extra });
const wk = (id: string, t: number, exerciseId: string, sets: WorkoutSet[], tracking: Workout['exercises'][0]['tracking'] = 'weight_reps'): Workout => ({
  id, name: 'W', startedAt: t, endedAt: t + 1, durationSec: 1, tzOffsetMin: 0, localDate: '2026-01-01', createdAt: t, updatedAt: t,
  exercises: [{ uid: 'u', exerciseId, name: exerciseId, equipment: 'barbell', tracking, primary: [], restSec: 90, sets }],
});

describe('units', () => {
  it('converts kg/lb round trip without drift', () => {
    expect(kgToLb(100)).toBeCloseTo(220.462, 3);
    expect(toDisplay(fromDisplay(225, 'lb'), 'lb')).toBe(225);
    expect(lbToKg(45)).toBeCloseTo(20.4117, 4);
  });
  it('handles decimals precisely', () => {
    expect(round(0.1 + 0.2, 2)).toBe(0.3);
    expect(fromDisplay(102.5, 'kg')).toBe(102.5);
    expect(parseNum('62,5')).toBe(62.5);
    expect(parseNum('-3')).toBeUndefined();
    expect(parseNum('')).toBeUndefined();
  });
});

describe('volume', () => {
  it('counts only completed working sets', () => {
    const w = wk('a', 1, 'bb_bench', [set(60, 10, { type: 'warmup' }), set(100, 5), set(100, 5, { done: false }), set(102.5, 3)]);
    expect(workoutVolume(w)).toBe(807.5);
    expect(workoutStats(w)).toMatchObject({ sets: 2, reps: 8 });
  });
  it('excludes assisted load from volume', () => {
    const w = wk('a', 1, 'as_pullup', [set(30, 8)], 'assisted_reps');
    expect(workoutVolume(w)).toBe(0);
  });
});

describe('epley', () => {
  it('computes estimates and treats singles as actual', () => {
    expect(epley(100, 1)).toBe(100);
    expect(epley(100, 5)).toBeCloseTo(116.67, 2);
    expect(epley(100, 13)).toBeUndefined();
    expect(epley(0, 5)).toBeUndefined();
  });
});

describe('plate calculator', () => {
  const kg = [25, 20, 15, 10, 5, 2.5, 1.25].map((size) => ({ size }));
  it('solves exact loads', () => {
    const r = plateCalc(140, 20, kg);
    expect(r.exact).toBe(true);
    expect(r.perSide).toEqual([25, 25, 10]);
  });
  it('reports nearest alternatives when unachievable', () => {
    const r = plateCalc(141, 20, kg);
    expect(r.exact).toBe(false);
    expect(r.below?.total).toBe(140);
    expect(r.above?.total).toBe(142.5);
  });
  it('respects limited inventory', () => {
    const r = plateCalc(120, 20, [{ size: 20, count: 1 }, { size: 10, count: 4 }]);
    expect(r.exact).toBe(true);
    expect(r.perSide.reduce((a, b) => a + b, 0)).toBe(50);
  });
  it('rejects targets below the bar', () => {
    expect(plateCalc(10, 20, kg).error).toBeTruthy();
  });
  it('handles imperial plates', () => {
    const r = plateCalc(225, 45, [45, 35, 25, 10, 5, 2.5].map((size) => ({ size })));
    expect(r.perSide).toEqual([45, 45]);
  });
});

describe('records', () => {
  it('detects PRs only against prior history and recalculates after deletion', () => {
    const a = wk('a', 1, 'bb_bench', [set(100, 5)]);
    const b = wk('b', 2, 'bb_bench', [set(105, 5), set(105, 5)]);
    const prs = detectPRs(b, [a, b]);
    const kinds = prs.map((p) => p.kind);
    expect(kinds).toContain('max_load');
    expect(kinds).toContain('e1rm');
    expect(new Set(kinds).size).toBe(kinds.length); // no duplicates
    expect(computeRecords([a, b]).get('bb_bench|weight_reps')!.records.max_load!.value).toBe(105);
    expect(computeRecords([a]).get('bb_bench|weight_reps')!.records.max_load!.value).toBe(100);
  });
  it('first session is a baseline, not a PR', () => {
    const a = wk('a', 1, 'bb_bench', [set(100, 5)]);
    expect(detectPRs(a, [a])).toEqual([]);
  });
  it('keeps smith and barbell separate', () => {
    const r = computeRecords([wk('a', 1, 'bb_bench', [set(100, 5)]), wk('b', 2, 'sm_bench', [set(140, 5)])]);
    expect(r.get('bb_bench|weight_reps')!.records.max_load!.value).toBe(100);
  });
  it('excludes warm-ups and handles assistance inversely', () => {
    const a = wk('a', 1, 'as_pullup', [set(40, 8)], 'assisted_reps');
    const b = wk('b', 2, 'as_pullup', [set(30, 8), set(10, 5, { type: 'warmup' })], 'assisted_reps');
    const prs = detectPRs(b, [a, b]);
    expect(prs.find((p) => p.kind === 'least_assistance')?.value).toBe(30);
  });
  it('does not compute e1rm above 12 reps', () => {
    const r = computeRecords([wk('a', 1, 'bb_bench', [set(50, 20)])]);
    expect(r.get('bb_bench|weight_reps')!.records.e1rm).toBeUndefined();
  });
});

describe('double progression', () => {
  const cfg = { enabled: true, repsLo: 8, repsHi: 12, increment: 2.5, sessions: 1 };
  it('suggests an increase when all sets hit the top', () => {
    const s = doubleProgression('x', cfg, 3, [wk('a', 1, 'x', [set(50, 12), set(50, 12), set(50, 12)])]);
    expect(s.action).toBe('increase');
    expect(s.suggestedWeight).toBe(52.5);
  });
  it('holds when reps are missed or sets incomplete', () => {
    expect(doubleProgression('x', cfg, 3, [wk('a', 1, 'x', [set(50, 12), set(50, 10), set(50, 12)])]).action).toBe('hold');
    expect(doubleProgression('x', cfg, 3, [wk('a', 1, 'x', [set(50, 12), set(50, 12)])]).action).toBe('hold');
  });
  it('requires enough history', () => {
    expect(doubleProgression('x', { ...cfg, sessions: 2 }, 3, [wk('a', 1, 'x', [set(50, 12)])]).action).toBe('none');
  });
});

describe('exercise library', () => {
  it('has ≥300 unique exercises with valid alternatives', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(300);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    expect(new Set(EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) {
      expect(e.primary.length).toBeGreaterThan(0);
      expect(e.instructions.length).toBeGreaterThan(0);
      e.alternatives.forEach((a) => expect(EXERCISE_MAP.has(a)).toBe(true));
    }
  });
});

import { PROGRAMS } from '../data/programs';
describe('programs', () => {
  it('reference only real exercises and have the stated number of days', () => {
    expect(PROGRAMS.length).toBe(19);
    for (const p of PROGRAMS) {
      expect(p.days.length).toBeGreaterThan(0); expect(p.days.length).toBeLessThanOrEqual(p.daysPerWeek);
      for (const d of p.days) for (const [id] of d.exercises) expect(EXERCISE_MAP.has(id), `${p.id}:${id}`).toBe(true);
    }
  });
});

import { buildProgram, validateBuilt } from './builder';
describe('workout builder', () => {
  const base = { goal: 'hypertrophy' as const, experience: 'intermediate' as const, minutes: 60, priority: [], excluded: [], preferred: [] };
  it('builds valid splits for 1-7 days and respects equipment/exclusions', () => {
    for (let days = 1; days <= 7; days++) {
      const input = { ...base, days, equipment: ['dumbbell' as const, 'bodyweight' as const], excluded: ['db_bench'] };
      const r = buildProgram(input);
      expect(r.days.length).toBe(days);
      expect(validateBuilt(r, input)).toEqual([]);
      for (const d of r.days) for (const e of d.exercises) {
        expect(e.exerciseId).not.toBe('db_bench');
        expect(EXERCISE_MAP.get(e.exerciseId)!.equipment).not.toBe('barbell');
      }
    }
  });
  it('reports conflicts when equipment is missing', () => {
    expect(buildProgram({ ...base, days: 3, equipment: [] }).conflicts.length).toBeGreaterThan(0);
  });
});

import { muscleSets, weekly } from './analytics';
describe('analytics', () => {
  it('buckets weeks including empty ones and counts only working sets', () => {
    const a = { ...wk('a', new Date(2026, 0, 5, 10).getTime(), 'bb_bench', [set(100, 5), set(50, 10, { type: 'warmup' })]), localDate: '2026-01-05' };
    a.exercises[0].primary = ['chest'];
    const b = { ...wk('b', new Date(2026, 0, 20, 10).getTime(), 'bb_bench', [set(100, 5)]), localDate: '2026-01-20' };
    b.exercises[0].primary = ['chest'];
    const w = weekly([a, b]);
    expect(w.length).toBe(3);
    expect(w.map((x) => x.sessions)).toEqual([1, 0, 1]);
    expect(w[0].volume).toBe(500);
    expect(muscleSets([a, b])).toEqual([{ muscle: 'chest', sets: 2 }]);
  });
});

import { counter, MAX_REPS } from './challenge';
describe('challenge counter', () => {
  it('handles thousands of reps with bounded undo', () => {
    let s = { reps: 0, undo: [] as number[], rounds: 0 };
    for (let i = 0; i < 5000; i++) s = counter(s, { type: 'add', n: 1 });
    expect(s.reps).toBe(5000);
    expect(s.undo.length).toBe(200);
    s = counter(s, { type: 'add', n: 10 });
    s = counter(s, { type: 'undo' });
    expect(s.reps).toBe(5000);
    s = counter(s, { type: 'add', n: -5 });
    expect(s.reps).toBe(5000);
    s = counter({ reps: MAX_REPS - 1, undo: [], rounds: 0 }, { type: 'add', n: 10 });
    expect(s.reps).toBe(MAX_REPS);
    expect(counter(s, { type: 'reset' }).reps).toBe(0);
  });
});
