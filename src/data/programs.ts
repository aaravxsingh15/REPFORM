import type { Equipment, Goal } from '../db/types';

// [exerciseId, sets, reps "lo-hi" or seconds "30s", rest seconds]
export type PEx = [string, number, string, number];
export interface ProgramDay { name: string; exercises: PEx[] }
export interface Program {
  id: string;
  name: string;
  goal: Goal;
  level: 'beginner' | 'intermediate' | 'advanced';
  daysPerWeek: number;
  schedule: string;
  minutes: number;
  equipment: Equipment[];
  overview: string;
  progression: string;
  recovery: string;
  substitutions: string;
  days: ProgramDay[];
}

const GYM: Equipment[] = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight'];
const REC_STD = 'Sleep 7–9 hours, eat enough protein, and keep at least one full rest day per week. If joints ache or performance drops for two sessions in a row, reduce sets by a third for a week.';
const PROG_DOUBLE = 'Double progression: stay at a weight until every working set reaches the top of the rep range, then add the smallest available increment and work back up. REPFORM will suggest this; it never changes weights automatically.';
const SUBS = 'Tap any exercise to see alternatives that train the same movement pattern and muscles. Swap freely to match your equipment or comfort.';

const d = (name: string, exercises: PEx[]): ProgramDay => ({ name, exercises });

const PUSH_A = d('Push', [['bb_bench', 3, '6-10', 150], ['db_shoulder_press', 3, '8-12', 120], ['db_incline_bench', 3, '8-12', 120], ['db_lateral_raise', 3, '12-20', 60], ['cb_rope_pushdown', 3, '10-15', 60], ['cb_overhead_ext', 2, '10-15', 60]]);
const PULL_A = d('Pull', [['bb_row', 3, '6-10', 150], ['cb_lat_pulldown', 3, '8-12', 120], ['cb_seated_row', 3, '10-12', 90], ['cb_face_pull', 3, '12-20', 60], ['db_hammer_curl', 3, '10-12', 60], ['ez_curl', 2, '8-12', 60]]);
const LEGS_A = d('Legs', [['bb_squat', 3, '5-8', 180], ['bb_rdl', 3, '8-10', 150], ['mc_leg_press', 3, '10-15', 120], ['mc_seated_leg_curl', 3, '10-15', 90], ['mc_standing_calf', 4, '10-15', 60], ['cb_crunch', 3, '10-15', 60]]);
const PUSH_B = d('Push B', [['bb_ohp', 3, '5-8', 150], ['db_bench', 3, '8-12', 120], ['cb_fly', 3, '12-15', 60], ['cb_lateral_raise', 3, '12-20', 60], ['bw_dip', 3, '8-12', 90], ['ez_skullcrusher', 3, '10-12', 60]]);
const PULL_B = d('Pull B', [['bw_pullup', 3, '5-10', 150], ['db_row', 3, '8-12', 90], ['mc_reverse_pec_deck', 3, '12-20', 60], ['bb_shrug', 3, '10-15', 60], ['db_incline_curl', 3, '10-12', 60], ['cb_bayesian_curl', 2, '12-15', 60]]);
const LEGS_B = d('Legs B', [['bb_deadlift', 3, '3-6', 180], ['db_bulgarian', 3, '8-12', 90], ['mc_leg_extension', 3, '12-15', 60], ['mc_lying_leg_curl', 3, '10-15', 60], ['mc_seated_calf', 4, '12-20', 60], ['bw_hanging_leg_raise', 3, '8-15', 60]]);
const UPPER_A = d('Upper A', [['bb_bench', 4, '5-8', 150], ['bb_row', 4, '6-10', 150], ['db_shoulder_press', 3, '8-12', 90], ['cb_lat_pulldown', 3, '8-12', 90], ['db_lateral_raise', 3, '12-20', 60], ['ez_curl', 2, '10-12', 60], ['cb_pushdown', 2, '10-12', 60]]);
const LOWER_A = d('Lower A', [['bb_squat', 4, '5-8', 180], ['bb_rdl', 3, '8-10', 150], ['db_bulgarian', 3, '8-12', 90], ['mc_seated_leg_curl', 3, '10-15', 60], ['mc_standing_calf', 4, '10-15', 60], ['bw_plank', 3, '45s', 60]]);
const UPPER_B = d('Upper B', [['bb_ohp', 4, '5-8', 150], ['bw_pullup', 4, '6-10', 150], ['db_incline_bench', 3, '8-12', 90], ['cb_seated_row', 3, '10-12', 90], ['cb_face_pull', 3, '12-20', 60], ['db_hammer_curl', 2, '10-12', 60], ['cb_overhead_ext', 2, '10-15', 60]]);
const LOWER_B = d('Lower B', [['bb_deadlift', 3, '3-6', 180], ['bb_front_squat', 3, '6-10', 150], ['bb_hip_thrust', 3, '8-12', 90], ['mc_leg_extension', 3, '12-15', 60], ['mc_seated_calf', 4, '12-20', 60], ['cb_crunch', 3, '10-15', 60]]);

export const PROGRAMS: Program[] = [
  { id: 'ppl3', name: 'Push Pull Legs — 3 days', goal: 'hypertrophy', level: 'beginner', daysPerWeek: 3, schedule: 'Mon Push · Wed Pull · Fri Legs', minutes: 60, equipment: GYM,
    overview: 'Each muscle group is trained once per week with moderate volume. A simple, time-efficient introduction to a split routine.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [PUSH_A, PULL_A, LEGS_A] },
  { id: 'ppl6', name: 'Push Pull Legs — 6 days', goal: 'hypertrophy', level: 'intermediate', daysPerWeek: 6, schedule: 'Mon–Sat, alternating A and B days · Sun rest', minutes: 60, equipment: GYM,
    overview: 'Each muscle group is trained twice per week with alternating exercise selection. Higher weekly volume for lifters who recover well.', progression: PROG_DOUBLE, recovery: REC_STD + ' Six days is demanding: drop to the 3-day version during busy or stressful weeks.', substitutions: SUBS, days: [PUSH_A, PULL_A, LEGS_A, PUSH_B, PULL_B, LEGS_B] },
  { id: 'bro5', name: 'Bro Split — 5 days', goal: 'hypertrophy', level: 'intermediate', daysPerWeek: 5, schedule: 'Mon Chest · Tue Back · Wed Shoulders · Thu Legs · Fri Arms', minutes: 60, equipment: GYM,
    overview: 'One muscle group per day with high per-session volume. Good for focus and pump; weekly frequency per muscle is low.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [
      d('Chest', [['bb_bench', 4, '6-10', 150], ['db_incline_bench', 3, '8-12', 120], ['mc_chest_press', 3, '10-12', 90], ['cb_fly', 3, '12-15', 60], ['bw_dip', 2, '8-12', 90]]),
      d('Back', [['bb_deadlift', 3, '4-6', 180], ['bw_pullup', 3, '6-10', 120], ['tbar_row', 3, '8-12', 120], ['cb_single_arm_pulldown', 3, '10-12', 60], ['cb_straight_arm_pulldown', 2, '12-15', 60]]),
      d('Shoulders', [['bb_ohp', 4, '6-10', 150], ['db_lateral_raise', 4, '12-20', 60], ['mc_reverse_pec_deck', 3, '12-20', 60], ['cb_lateral_raise', 3, '12-15', 60], ['db_shrug', 3, '10-15', 60]]),
      d('Legs', [['bb_squat', 4, '6-8', 180], ['bb_rdl', 3, '8-10', 150], ['mc_leg_press', 3, '10-15', 120], ['mc_lying_leg_curl', 3, '10-15', 60], ['mc_leg_extension', 3, '12-15', 60], ['mc_standing_calf', 4, '10-15', 60]]),
      d('Arms', [['bb_close_grip_bench', 3, '6-10', 120], ['ez_curl', 3, '8-12', 60], ['cb_rope_pushdown', 3, '10-15', 60], ['db_incline_curl', 3, '10-12', 60], ['cb_overhead_ext', 3, '10-15', 60], ['db_hammer_curl', 3, '10-12', 60]]),
    ] },
  { id: 'bro6', name: 'Bro Split — 6 days', goal: 'hypertrophy', level: 'advanced', daysPerWeek: 6, schedule: 'Mon Chest · Tue Back · Wed Shoulders · Thu Legs · Fri Arms · Sat Weak points', minutes: 60, equipment: GYM,
    overview: 'The 5-day bro split plus a sixth day for lagging muscles and core.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [] },
  { id: 'ul4', name: 'Upper Lower — 4 days', goal: 'general', level: 'intermediate', daysPerWeek: 4, schedule: 'Mon Upper A · Tue Lower A · Thu Upper B · Fri Lower B', minutes: 65, equipment: GYM,
    overview: 'Every muscle trained twice per week with a balance of heavy compound work and accessories. A versatile default for most lifters.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [UPPER_A, LOWER_A, UPPER_B, LOWER_B] },
  { id: 'fb3', name: 'Full Body — 3 days', goal: 'general', level: 'beginner', daysPerWeek: 3, schedule: 'Mon A · Wed B · Fri C', minutes: 60, equipment: GYM,
    overview: 'Three full-body sessions per week built around squat, hinge, push and pull patterns.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [
      d('Full Body A', [['bb_squat', 3, '5-8', 180], ['bb_bench', 3, '5-8', 150], ['cb_seated_row', 3, '8-12', 90], ['db_lateral_raise', 2, '12-15', 60], ['bw_plank', 2, '45s', 60]]),
      d('Full Body B', [['bb_deadlift', 3, '3-5', 180], ['db_shoulder_press', 3, '8-12', 120], ['cb_lat_pulldown', 3, '8-12', 90], ['db_lunge', 2, '10-12', 90], ['ez_curl', 2, '10-12', 60]]),
      d('Full Body C', [['bb_front_squat', 3, '6-8', 150], ['db_incline_bench', 3, '8-12', 120], ['db_row', 3, '8-12', 90], ['mc_lying_leg_curl', 2, '10-15', 60], ['cb_pushdown', 2, '10-15', 60]]),
    ] },
  { id: 'arnold6', name: 'Arnold Split — 6 days', goal: 'hypertrophy', level: 'advanced', daysPerWeek: 6, schedule: 'Chest & Back · Shoulders & Arms · Legs — twice per week', minutes: 75, equipment: GYM,
    overview: 'A classic high-volume split pairing antagonist muscle groups. Best suited to experienced lifters with strong recovery.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [
      d('Chest & Back', [['bb_bench', 4, '6-10', 120], ['bw_pullup', 4, '6-10', 120], ['db_incline_bench', 3, '8-12', 90], ['bb_row', 3, '8-12', 90], ['db_fly', 3, '10-15', 60], ['db_pullover', 3, '10-15', 60]]),
      d('Shoulders & Arms', [['bb_ohp', 4, '6-10', 120], ['db_lateral_raise', 4, '12-15', 60], ['db_rear_delt_fly', 3, '12-15', 60], ['bb_curl', 3, '8-12', 60], ['bb_close_grip_bench', 3, '8-10', 90], ['db_concentration_curl', 3, '10-12', 60], ['cb_overhead_ext', 3, '10-15', 60]]),
      d('Legs', [['bb_squat', 4, '6-10', 180], ['bb_rdl', 3, '8-10', 120], ['db_lunge', 3, '10-12', 90], ['mc_leg_extension', 3, '12-15', 60], ['mc_lying_leg_curl', 3, '10-15', 60], ['mc_standing_calf', 5, '10-15', 60]]),
    ] },
  { id: 'beg3', name: 'Beginner Gym — 3 days', goal: 'general', level: 'beginner', daysPerWeek: 3, schedule: 'Mon A · Wed B · Fri A, then alternate', minutes: 45, equipment: ['machine', 'cable', 'dumbbell', 'bodyweight'],
    overview: 'Machine- and dumbbell-based full-body sessions to learn the main movement patterns safely before heavier barbell work.', progression: 'Add reps first. When you can do every set at the top of the range with good form, use the next weight up.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Workout A', [['mc_leg_press', 3, '10-12', 90], ['mc_chest_press', 3, '10-12', 90], ['cb_lat_pulldown', 3, '10-12', 90], ['mc_seated_leg_curl', 2, '10-15', 60], ['bw_plank', 2, '30s', 60]]),
      d('Workout B', [['db_goblet_squat', 3, '10-12', 90], ['mc_shoulder_press', 3, '10-12', 90], ['cb_seated_row', 3, '10-12', 90], ['db_rdl', 2, '10-12', 90], ['bw_dead_bug', 2, '8-12', 60]]),
    ] },
  { id: 'pl3', name: 'Powerlifting — 3 days', goal: 'powerlifting', level: 'intermediate', daysPerWeek: 3, schedule: 'Mon Squat/Bench · Wed Deadlift/OHP · Fri Bench/Squat', minutes: 75, equipment: ['barbell', 'dumbbell', 'cable', 'bodyweight'],
    overview: 'Practice the squat, bench press and deadlift frequently with submaximal working sets (around RPE 6–8). No maximal attempts are programmed.', progression: 'Add the smallest increment when all working sets are completed at or below the target effort. If a session feels much harder than planned, repeat the weight next time.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Day 1 — Squat & Bench', [['bb_squat', 4, '4-6', 180], ['bb_bench', 4, '4-6', 180], ['bb_row', 3, '6-10', 120], ['bw_plank', 3, '45s', 60]]),
      d('Day 2 — Deadlift & Press', [['bb_deadlift', 3, '3-5', 240], ['bb_ohp', 3, '5-8', 150], ['cb_lat_pulldown', 3, '8-12', 90], ['bb_good_morning', 2, '8-10', 120]]),
      d('Day 3 — Bench & Squat', [['bb_paused_bench', 4, '3-5', 180], ['bb_paused_squat', 3, '3-5', 180], ['db_row', 3, '8-12', 90], ['cb_pushdown', 3, '10-15', 60]]),
    ] },
  { id: 'pl4', name: 'Powerlifting — 4 days', goal: 'powerlifting', level: 'advanced', daysPerWeek: 4, schedule: 'Mon Squat · Tue Bench · Thu Deadlift · Fri Bench volume', minutes: 80, equipment: ['barbell', 'dumbbell', 'cable', 'bodyweight'],
    overview: 'Upper/lower-style powerlifting week with one heavy and one volume day per lift. Submaximal sets only.', progression: 'Increase load by the smallest increment once all sets are completed at the target effort. Deload every 4–6 weeks by cutting volume roughly in half.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Squat Day', [['bb_squat', 5, '3-5', 210], ['bb_box_squat', 3, '5-6', 150], ['mc_leg_press', 3, '8-12', 120], ['bw_hanging_leg_raise', 3, '8-12', 60]]),
      d('Bench Day', [['bb_bench', 5, '3-5', 180], ['bb_close_grip_bench', 3, '5-8', 150], ['bb_row', 4, '6-10', 120], ['cb_face_pull', 3, '15-20', 60]]),
      d('Deadlift Day', [['bb_deadlift', 4, '2-4', 240], ['bb_rack_pull', 3, '3-5', 180], ['bb_good_morning', 3, '8-10', 120], ['wbw_pullup', 3, '5-8', 120]]),
      d('Bench Volume', [['bb_paused_bench', 4, '5-8', 150], ['bb_ohp', 3, '6-8', 120], ['db_incline_bench', 3, '8-12', 90], ['cb_rope_pushdown', 3, '10-15', 60]]),
    ] },
  { id: 'pb4', name: 'Powerbuilding — 4 days', goal: 'powerbuilding', level: 'intermediate', daysPerWeek: 4, schedule: 'Mon Upper Strength · Tue Lower Strength · Thu Upper Volume · Fri Lower Volume', minutes: 70, equipment: GYM,
    overview: 'Heavy compound lifts at low reps followed by hypertrophy accessories in moderate rep ranges.', progression: 'Compounds: add load when all sets hit the top of the range at the target effort. Accessories: double progression.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Upper Strength', [['bb_bench', 4, '3-5', 180], ['bb_row', 4, '5-8', 150], ['db_shoulder_press', 3, '8-12', 90], ['cb_lat_pulldown', 3, '10-12', 90], ['ez_curl', 3, '10-12', 60]]),
      d('Lower Strength', [['bb_squat', 4, '3-5', 210], ['bb_rdl', 3, '6-8', 150], ['db_bulgarian', 3, '8-10', 90], ['mc_standing_calf', 4, '10-15', 60]]),
      d('Upper Volume', [['db_incline_bench', 4, '8-12', 90], ['bw_pullup', 4, '6-10', 120], ['cb_fly', 3, '12-15', 60], ['db_lateral_raise', 4, '12-20', 60], ['cb_rope_pushdown', 3, '10-15', 60]]),
      d('Lower Volume', [['bb_deadlift', 3, '3-5', 210], ['mc_leg_press', 3, '10-15', 120], ['mc_lying_leg_curl', 3, '10-15', 60], ['mc_leg_extension', 3, '12-15', 60], ['cb_crunch', 3, '10-15', 60]]),
    ] },
  { id: 'pb5', name: 'Powerbuilding — 5 days', goal: 'powerbuilding', level: 'advanced', daysPerWeek: 5, schedule: 'Upper · Lower · Push · Pull · Legs', minutes: 70, equipment: GYM,
    overview: 'An upper/lower strength block early in the week followed by a push/pull/legs hypertrophy block.', progression: 'Compounds: add load when all sets are completed at the target effort. Accessories: double progression.', recovery: REC_STD, substitutions: SUBS, days: [] },
  { id: 'hyp4', name: 'Hypertrophy — 4 days', goal: 'hypertrophy', level: 'intermediate', daysPerWeek: 4, schedule: 'Upper · Lower · rest · Upper · Lower', minutes: 65, equipment: GYM,
    overview: 'Upper/lower hypertrophy focus with moderate reps, controlled tempo, and 10–16 weekly sets for most muscles.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [] },
  { id: 'hyp5', name: 'Hypertrophy — 5 days', goal: 'hypertrophy', level: 'intermediate', daysPerWeek: 5, schedule: 'Upper · Lower · Push · Pull · Legs', minutes: 60, equipment: GYM,
    overview: 'A hybrid upper/lower + push/pull/legs week delivering higher frequency for most muscles.', progression: PROG_DOUBLE, recovery: REC_STD, substitutions: SUBS, days: [] },
  { id: 'str3', name: 'Strength Training — 3 days', goal: 'strength', level: 'beginner', daysPerWeek: 3, schedule: 'Mon A · Wed B · Fri A, then alternate', minutes: 60, equipment: ['barbell', 'bodyweight'],
    overview: 'A minimalist barbell program built on squats, presses, deadlifts and rows at low reps with generous rest.', progression: 'When all sets are completed with good form, add the smallest increment next session. If you miss reps two sessions in a row, reduce the load by about 10% and build back up.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Workout A', [['bb_squat', 3, '5-5', 180], ['bb_bench', 3, '5-5', 180], ['bb_row', 3, '5-8', 150], ['bw_plank', 2, '45s', 60]]),
      d('Workout B', [['bb_squat', 3, '5-5', 180], ['bb_ohp', 3, '5-5', 180], ['bb_deadlift', 1, '5-5', 240], ['bw_chinup', 3, '5-10', 120]]),
    ] },
  { id: 'cal3', name: 'Calisthenics — 3 days', goal: 'calisthenics', level: 'beginner', daysPerWeek: 3, schedule: 'Mon · Wed · Fri full body', minutes: 45, equipment: ['bodyweight'],
    overview: 'Full-body bodyweight training using a pull-up bar and floor. Progress by moving to harder variations.', progression: 'Once you reach the top of the rep range for all sets, move to a harder variation (e.g. incline push-up → push-up → decline push-up).', recovery: REC_STD, substitutions: SUBS, days: [
      d('Full Body A', [['bw_pullup', 3, '3-8', 120], ['bw_pushup', 3, '8-15', 90], ['bw_squat', 3, '15-25', 60], ['bw_inverted_row', 3, '8-12', 90], ['bw_hollow_hold', 3, '20s', 60]]),
      d('Full Body B', [['bw_chinup', 3, '3-8', 120], ['bw_dip', 3, '5-10', 90], ['bw_lunge', 3, '10-12', 60], ['bw_pike_pushup', 3, '6-10', 90], ['bw_hanging_knee_raise', 3, '8-12', 60]]),
    ] },
  { id: 'cal5', name: 'Calisthenics — 5 days', goal: 'calisthenics', level: 'intermediate', daysPerWeek: 5, schedule: 'Push · Pull · Legs · Upper skills · Full body', minutes: 50, equipment: ['bodyweight'],
    overview: 'Higher-frequency bodyweight training with dedicated push, pull, legs and skill practice days.', progression: 'Progress variation difficulty before adding reps beyond 15. Add weight with a belt or vest once standard variations become easy.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Push', [['bw_dip', 4, '6-12', 90], ['bw_pseudo_planche_pushup', 3, '6-10', 90], ['bw_pike_pushup', 3, '6-10', 90], ['bw_diamond_pushup', 3, '8-15', 60]]),
      d('Pull', [['bw_pullup', 4, '5-10', 120], ['bw_inverted_row', 3, '8-12', 90], ['bw_chinup', 3, '5-10', 90], ['bw_scap_pullup', 2, '8-12', 60]]),
      d('Legs', [['bw_pistol_squat', 3, '3-8', 90], ['bw_split_squat', 3, '8-12', 90], ['bw_nordic_curl', 3, '3-6', 120], ['bw_single_leg_glute_bridge', 3, '10-15', 60], ['bw_calf_raise', 3, '15-25', 60]]),
      d('Upper Skills', [['bw_handstand', 5, '20s', 90], ['bw_tuck_front_lever', 4, '10s', 90], ['bw_l_sit', 4, '10s', 90], ['bw_archer_pushup', 3, '5-8', 90]]),
      d('Full Body', [['bw_muscle_up', 3, '1-5', 150], ['bw_burpee', 3, '10-15', 90], ['bw_jump_squat', 3, '8-12', 90], ['bw_toes_to_bar', 3, '6-12', 60]]),
    ] },
  { id: 'db3', name: 'Dumbbell Only — 3 days', goal: 'general', level: 'beginner', daysPerWeek: 3, schedule: 'Mon · Wed · Fri full body', minutes: 50, equipment: ['dumbbell', 'bodyweight'],
    overview: 'Full-body training using only a pair of dumbbells and a bench (optional).', progression: PROG_DOUBLE + ' With fixed dumbbells, add reps or slow the lowering phase until the next pair is manageable.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Day A', [['db_goblet_squat', 3, '8-12', 90], ['db_bench', 3, '8-12', 90], ['db_row', 3, '8-12', 90], ['db_lateral_raise', 2, '12-15', 60], ['db_curl', 2, '10-12', 60]]),
      d('Day B', [['db_rdl', 3, '8-12', 90], ['db_shoulder_press', 3, '8-12', 90], ['db_chest_supported_row', 3, '10-12', 90], ['db_reverse_lunge', 2, '10-12', 60], ['db_overhead_ext', 2, '10-12', 60]]),
      d('Day C', [['db_bulgarian', 3, '8-12', 90], ['db_incline_bench', 3, '8-12', 90], ['db_pullover', 3, '10-12', 60], ['db_hammer_curl', 2, '10-12', 60], ['db_farmer_carry', 3, '30-40', 60]]),
    ] },
  { id: 'home3', name: 'Home Workout — 3 days', goal: 'general', level: 'beginner', daysPerWeek: 3, schedule: 'Mon · Wed · Fri', minutes: 35, equipment: ['bodyweight', 'band'],
    overview: 'No-gym sessions using bodyweight and a resistance band. Ideal for travel or getting started.', progression: 'Add reps, then progress to harder variations or a stronger band.', recovery: REC_STD, substitutions: SUBS, days: [
      d('Home A', [['bw_squat', 3, '15-20', 60], ['bw_pushup', 3, '8-15', 60], ['bd_row', 3, '12-15', 60], ['bw_glute_bridge', 3, '12-20', 60], ['bw_plank', 3, '30s', 45]]),
      d('Home B', [['bw_lunge', 3, '10-12', 60], ['bw_pike_pushup', 3, '6-10', 60], ['bd_pull_apart', 3, '15-20', 45], ['bd_good_morning', 3, '12-15', 60], ['bw_dead_bug', 3, '8-12', 45]]),
      d('Home C', [['bw_split_squat', 3, '8-12', 60], ['bw_diamond_pushup', 3, '6-12', 60], ['bd_pulldown', 3, '12-15', 60], ['bw_single_leg_glute_bridge', 3, '10-12', 60], ['bw_side_plank', 2, '30s', 45]]),
    ] },
];

// Programs that reuse shared day templates
const byId = (id: string) => PROGRAMS.find((p) => p.id === id)!;
byId('bro6').days = [...byId('bro5').days, d('Weak Points & Core', [['cb_lateral_raise', 3, '12-20', 60], ['mc_reverse_pec_deck', 3, '12-20', 60], ['db_incline_curl', 3, '10-12', 60], ['cb_overhead_ext', 3, '10-15', 60], ['bw_hanging_leg_raise', 3, '8-15', 60], ['cb_pallof', 3, '10-12', 60]])];
byId('pb5').days = [byId('pb4').days[0], byId('pb4').days[1], PUSH_A, PULL_A, LEGS_A];
byId('hyp4').days = [
  d('Upper Hypertrophy A', [['db_incline_bench', 4, '8-12', 90], ['cb_lat_pulldown', 4, '8-12', 90], ['mc_chest_press', 3, '10-12', 90], ['cb_seated_row', 3, '10-12', 90], ['db_lateral_raise', 4, '12-20', 60], ['cb_curl', 3, '10-15', 60]]),
  d('Lower Hypertrophy A', [['mc_hack_squat', 4, '8-12', 150], ['db_rdl', 3, '8-12', 120], ['mc_leg_extension', 3, '12-15', 60], ['mc_seated_leg_curl', 3, '10-15', 60], ['mc_standing_calf', 4, '10-15', 60]]),
  d('Upper Hypertrophy B', [['bb_incline_bench', 3, '6-10', 120], ['db_chest_supported_row', 4, '8-12', 90], ['mc_shoulder_press', 3, '10-12', 90], ['cb_single_arm_pulldown', 3, '10-12', 60], ['cb_rope_pushdown', 3, '10-15', 60], ['db_hammer_curl', 3, '10-12', 60]]),
  d('Lower Hypertrophy B', [['bb_squat', 3, '6-10', 180], ['bb_hip_thrust', 3, '8-12', 90], ['db_bulgarian', 3, '10-12', 90], ['mc_lying_leg_curl', 3, '10-15', 60], ['mc_seated_calf', 4, '12-20', 60]]),
];
byId('hyp5').days = [UPPER_A, LOWER_A, PUSH_B, PULL_B, LEGS_B];

export const PROGRAM_MAP = new Map(PROGRAMS.map((p) => [p.id, p]));

export function parseReps(r: string): { repsLo?: number; repsHi?: number; duration?: number; distance?: number } {
  if (r.endsWith('s')) return { duration: Number(r.slice(0, -1)) };
  const [lo, hi] = r.split('-').map(Number);
  return { repsLo: lo, repsHi: hi ?? lo };
}
