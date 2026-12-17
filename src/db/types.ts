export type Muscle =
  | 'chest' | 'front_delts' | 'side_delts' | 'rear_delts' | 'triceps' | 'biceps' | 'forearms'
  | 'lats' | 'upper_back' | 'traps' | 'lower_back' | 'abs' | 'obliques'
  | 'quads' | 'hamstrings' | 'glutes' | 'adductors' | 'abductors' | 'calves' | 'neck' | 'cardio' | 'full_body';

export type Equipment =
  | 'barbell' | 'dumbbell' | 'kettlebell' | 'cable' | 'machine' | 'smith' | 'bodyweight'
  | 'weighted_bodyweight' | 'assisted' | 'band' | 'cardio' | 'ez_bar' | 'trap_bar' | 'other';

export type Pattern =
  | 'squat' | 'hinge' | 'lunge' | 'horizontal_push' | 'vertical_push' | 'horizontal_pull' | 'vertical_pull'
  | 'isolation' | 'carry' | 'core' | 'cardio' | 'plyometric' | 'mobility';

export type TrackingType =
  | 'weight_reps' | 'reps' | 'added_weight_reps' | 'assisted_reps' | 'duration' | 'distance'
  | 'distance_duration' | 'load_distance' | 'load_duration';

export type SetType = 'warmup' | 'normal' | 'drop' | 'failure' | 'backoff';

export interface Exercise {
  id: string;
  name: string;
  aliases: string[];
  primary: Muscle[];
  secondary: Muscle[];
  equipment: Equipment;
  pattern: Pattern;
  tracking: TrackingType;
  unilateral: boolean;
  instructions: string[];
  mistakes: string[];
  alternatives: string[];
  custom?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface ExerciseMeta { id: string; notes?: string; favorite?: boolean; updatedAt: number }

export interface RoutineSet {
  type: SetType;
  repsLo?: number;
  repsHi?: number;
  weight?: number; // kg
  rpe?: number;
  rir?: number;
  duration?: number; // seconds
  distance?: number; // metres
}

export interface ProgressionConfig {
  enabled: boolean;
  repsLo: number;
  repsHi: number;
  increment: number; // kg
  sessions: number; // qualifying sessions required
}

export interface RoutineExercise {
  uid: string;
  exerciseId: string;
  sets: RoutineSet[];
  restSec: number;
  notes?: string;
  groupId?: string;
  groupType?: 'superset' | 'circuit';
  progression?: ProgressionConfig;
}

export interface Routine {
  id: string;
  name: string;
  folderId?: string | null;
  order: number;
  archived: boolean;
  notes?: string;
  days?: number[]; // 0=Sun
  exercises: RoutineExercise[];
  programId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Folder { id: string; name: string; order: number; createdAt: number; updatedAt: number }

export interface WorkoutSet {
  id: string;
  type: SetType;
  weight?: number; // kg (load, added load, or assistance depending on tracking)
  reps?: number;
  rpe?: number;
  rir?: number;
  duration?: number;
  distance?: number;
  done: boolean;
  completedAt?: number;
}

export interface WorkoutExercise {
  uid: string;
  exerciseId: string;
  // snapshot so history survives edits/deletions of the exercise
  name: string;
  equipment: Equipment;
  tracking: TrackingType;
  primary: Muscle[];
  restSec: number;
  notes?: string;
  groupId?: string;
  groupType?: 'superset' | 'circuit';
  targets?: RoutineSet[];
  effort?: boolean; // show RPE/RIR inputs
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  name: string;
  routineId?: string;
  routineSnapshot?: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  tzOffsetMin: number;
  localDate: string; // YYYY-MM-DD in the user's timezone at start
  notes?: string;
  bodyweightKg?: number;
  exercises: WorkoutExercise[];
  createdAt: number;
  updatedAt: number;
}

export interface RestTimer {
  endsAt: number | null; // epoch ms deadline when running
  durationSec: number;
  pausedRemainingMs: number | null;
  label?: string;
}

export interface ActiveDraft {
  id: 'active';
  workout: Omit<Workout, 'endedAt' | 'durationSec'> & { endedAt?: number; durationSec?: number };
  pausedAt: number | null;
  pausedTotalMs: number;
  timer: RestTimer | null;
  finishing?: boolean;
  updatedAt: number;
}

export interface Measurement {
  id: string;
  localDate: string;
  takenAt: number;
  bodyweightKg?: number;
  bodyFat?: number;
  values: Record<string, number>; // cm
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export type ChallengeType = 'amrap' | 'emom' | 'timed_reps' | 'intervals' | 'max_reps' | 'custom';

export interface ChallengeSession {
  id: string;
  type: ChallengeType;
  name: string;
  exerciseId?: string;
  startedAt: number;
  durationSec: number;
  reps: number;
  rounds: number;
  config: Record<string, number>;
  localDate: string;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  id: 'settings';
  displayName?: string;
  experience?: 'beginner' | 'intermediate' | 'advanced';
  goal?: Goal;
  equipment?: Equipment[];
  daysPerWeek?: number;
  sessionMinutes?: number;
  priorityMuscles?: Muscle[];
  unit: 'kg' | 'lb';
  distanceUnit: 'km' | 'mi';
  bodyweightKg?: number;
  theme: 'dark' | 'light' | 'system';
  haptics: boolean;
  sound: boolean;
  notifications: boolean;
  defaultRestSec: number;
  onboarded: boolean;
  progressionEnabled: boolean;
  barKg: number;
  plateInventoryKg: number[];
  plateInventoryLb: number[];
  dismissedSuggestions: string[];
  updatedAt: number;
}

export type Goal =
  | 'strength' | 'hypertrophy' | 'general' | 'powerlifting' | 'powerbuilding' | 'endurance' | 'calisthenics' | 'custom';

export interface Tombstone { id: string; table: string; deletedAt: number }
