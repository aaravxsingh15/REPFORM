import { db } from '../db/db';
import type { Exercise } from '../db/types';
import { EXERCISE_MAP, EXERCISES } from '../data/exercises';

export async function getExercise(id: string): Promise<Exercise | undefined> {
  return EXERCISE_MAP.get(id) ?? (await db.customExercises.get(id));
}

export async function allExercises(): Promise<Exercise[]> {
  const custom = await db.customExercises.toArray();
  return [...custom, ...EXERCISES];
}
