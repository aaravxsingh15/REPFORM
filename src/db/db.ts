import Dexie, { type EntityTable } from 'dexie';
import type {
  ActiveDraft, ChallengeSession, Exercise, ExerciseMeta, Folder, Measurement, Routine, Settings, Tombstone, Workout,
} from './types';

export class RepformDB extends Dexie {
  customExercises!: EntityTable<Exercise, 'id'>;
  exerciseMeta!: EntityTable<ExerciseMeta, 'id'>;
  routines!: EntityTable<Routine, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  drafts!: EntityTable<ActiveDraft, 'id'>;
  measurements!: EntityTable<Measurement, 'id'>;
  challenges!: EntityTable<ChallengeSession, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  tombstones!: EntityTable<Tombstone, 'id'>;
  recovery!: EntityTable<{ id: string; createdAt: number; json: string; reason: string }, 'id'>;

  constructor(name = 'repform') {
    super(name);
    // Schema v1. Add new versions below; never edit an existing version.
    this.version(1).stores({
      customExercises: 'id, name, updatedAt',
      exerciseMeta: 'id, favorite',
      routines: 'id, folderId, order, archived, updatedAt',
      folders: 'id, order',
      workouts: 'id, startedAt, localDate, routineId, updatedAt',
      drafts: 'id',
      measurements: 'id, localDate, takenAt',
      challenges: 'id, type, startedAt',
      settings: 'id',
      tombstones: 'id, table, deletedAt',
    });
    // v2: recovery snapshots taken before destructive imports. Existing data is untouched.
    this.version(2).stores({ recovery: 'id, createdAt' });
  }
}

export const db = new RepformDB();

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  unit: 'kg',
  distanceUnit: 'km',
  theme: 'dark',
  haptics: true,
  sound: true,
  notifications: false,
  defaultRestSec: 120,
  onboarded: false,
  progressionEnabled: true,
  barKg: 20,
  plateInventoryKg: [25, 20, 15, 10, 5, 2.5, 1.25],
  plateInventoryLb: [45, 35, 25, 10, 5, 2.5],
  dismissedSuggestions: [],
  updatedAt: 0,
};

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get('settings');
  return { ...DEFAULT_SETTINGS, ...s };
}

export async function saveSettings(patch: Partial<Settings>) {
  const cur = await getSettings();
  await db.settings.put({ ...cur, ...patch, id: 'settings', updatedAt: Date.now() });
}

export async function markDeleted(table: string, id: string) {
  await db.tombstones.put({ id: `${table}:${id}`, table, deletedAt: Date.now() });
}
