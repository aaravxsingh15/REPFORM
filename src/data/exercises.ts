import type { Equipment, Exercise, Muscle, Pattern, TrackingType } from '../db/types';
import { EXERCISE_TABLE } from './exerciseTable';

const EQ: Record<string, Equipment> = {
  bb: 'barbell', db: 'dumbbell', kb: 'kettlebell', cb: 'cable', mc: 'machine', sm: 'smith', bw: 'bodyweight',
  wbw: 'weighted_bodyweight', as: 'assisted', bd: 'band', cd: 'cardio', ez: 'ez_bar', tb: 'trap_bar', ot: 'other',
};
const PAT: Record<string, Pattern> = {
  sq: 'squat', hg: 'hinge', lg: 'lunge', hpu: 'horizontal_push', vpu: 'vertical_push', hpl: 'horizontal_pull',
  vpl: 'vertical_pull', iso: 'isolation', car: 'carry', core: 'core', card: 'cardio', ply: 'plyometric', mob: 'mobility',
};
const MUS: Record<string, Muscle> = {
  ch: 'chest', fd: 'front_delts', sd: 'side_delts', rd: 'rear_delts', tri: 'triceps', bi: 'biceps', fa: 'forearms',
  lat: 'lats', ub: 'upper_back', trp: 'traps', lb: 'lower_back', abs: 'abs', obl: 'obliques', q: 'quads',
  ham: 'hamstrings', gl: 'glutes', add: 'adductors', abd: 'abductors', calf: 'calves', neck: 'neck', cardio: 'cardio', fb: 'full_body',
};
const TRK: Record<string, TrackingType> = { d: 'duration', dd: 'distance_duration', ld: 'load_distance', lt: 'load_duration', r: 'reps' };

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: 'Chest', front_delts: 'Front delts', side_delts: 'Side delts', rear_delts: 'Rear delts', triceps: 'Triceps',
  biceps: 'Biceps', forearms: 'Forearms', lats: 'Lats', upper_back: 'Upper back', traps: 'Traps', lower_back: 'Lower back',
  abs: 'Abs', obliques: 'Obliques', quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', adductors: 'Adductors',
  abductors: 'Abductors', calves: 'Calves', neck: 'Neck', cardio: 'Cardio', full_body: 'Full body',
};
export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barbell: 'Barbell', dumbbell: 'Dumbbell', kettlebell: 'Kettlebell', cable: 'Cable', machine: 'Machine', smith: 'Smith machine',
  bodyweight: 'Bodyweight', weighted_bodyweight: 'Weighted bodyweight', assisted: 'Assisted', band: 'Band', cardio: 'Cardio',
  ez_bar: 'EZ bar', trap_bar: 'Trap bar', other: 'Other',
};
export const PATTERN_LABEL: Record<Pattern, string> = {
  squat: 'Squat', hinge: 'Hinge', lunge: 'Lunge / single leg', horizontal_push: 'Horizontal push', vertical_push: 'Vertical push',
  horizontal_pull: 'Horizontal pull', vertical_pull: 'Vertical pull', isolation: 'Isolation', carry: 'Carry', core: 'Core',
  cardio: 'Cardio', plyometric: 'Plyometric', mobility: 'Mobility',
};
export const TRACKING_LABEL: Record<TrackingType, string> = {
  weight_reps: 'Weight & reps', reps: 'Reps only', added_weight_reps: 'Added weight & reps', assisted_reps: 'Assistance & reps',
  duration: 'Duration', distance: 'Distance', distance_duration: 'Distance & duration', load_distance: 'Load & distance', load_duration: 'Load & duration',
};

function defaultTracking(eq: Equipment): TrackingType {
  if (eq === 'bodyweight') return 'reps';
  if (eq === 'weighted_bodyweight') return 'added_weight_reps';
  if (eq === 'assisted') return 'assisted_reps';
  if (eq === 'cardio') return 'distance_duration';
  return 'weight_reps';
}

// General coaching cues by movement pattern. Specific overrides follow.
const PATTERN_CUES: Record<Pattern, { ins: string[]; mis: string[] }> = {
  squat: {
    ins: ['Set your feet about shoulder-width with toes slightly turned out.', 'Brace your trunk with a full breath before each rep.', 'Sit down between your hips, keeping knees tracking over your toes.', 'Descend to the deepest depth you can control with a neutral spine.', 'Drive up through the whole foot, keeping your chest and hips rising together.'],
    mis: ['Knees caving inward on the way up.', 'Heels lifting off the floor.', 'Losing the brace and rounding at the bottom.', 'Cutting depth as the load increases.'],
  },
  hinge: {
    ins: ['Stand with the load close to your body and feet roughly hip-width.', 'Brace and push your hips back, letting your shoulders come forward with a neutral spine.', 'Keep the load travelling close to your legs.', 'Drive your hips forward to stand tall, squeezing the glutes without leaning back.'],
    mis: ['Rounding the lower back under load.', 'Letting the weight drift away from the body.', 'Hyperextending at lockout.', 'Turning the hinge into a squat.'],
  },
  lunge: {
    ins: ['Take a stable stance with feet hip-width apart, not on a tightrope.', 'Lower under control until the back knee approaches the floor.', 'Keep your front foot flat and torso stable.', 'Push through the front foot to return; complete all reps on one side before switching if unilateral.'],
    mis: ['Stance too narrow, causing balance loss.', 'Front heel lifting.', 'Pushing mainly off the back leg.', 'Rushing reps without control.'],
  },
  horizontal_push: {
    ins: ['Set your shoulder blades back and down before the first rep.', 'Keep wrists stacked over elbows.', 'Lower the load under control to the lower chest or the end of your comfortable range.', 'Press back up while keeping your shoulders set and feet planted.'],
    mis: ['Flaring the elbows straight out to the sides.', 'Bouncing the weight off the chest.', 'Shoulders rolling forward at the top.', 'Losing foot or hip contact.'],
  },
  vertical_push: {
    ins: ['Brace your trunk and squeeze the glutes to avoid leaning back.', 'Start with the load at shoulder height, forearms vertical.', 'Press overhead, moving your head out of the bar path and back through at the top.', 'Lower under control to the start position.'],
    mis: ['Excessive lower-back arch.', 'Pressing the load forward instead of overhead.', 'Shrugging aggressively before the press.', 'Using leg drive on strict variations.'],
  },
  horizontal_pull: {
    ins: ['Set a stable torso position and brace.', 'Pull the handle or load toward your lower ribs, leading with the elbows.', 'Squeeze your shoulder blades together briefly at the end range.', 'Return under control to a full stretch without losing posture.'],
    mis: ['Jerking the torso to move the load.', 'Shrugging the shoulders toward the ears.', 'Cutting the range of motion short.', 'Rounding the back on bent-over variations.'],
  },
  vertical_pull: {
    ins: ['Start from a full hang or full stretch with shoulders engaged.', 'Pull your elbows down toward your sides, bringing your chest toward the bar or handle.', 'Keep your ribs down and avoid swinging.', 'Lower to a full stretch under control each rep.'],
    mis: ['Kipping or swinging on strict variations.', 'Partial reps that skip the bottom stretch.', 'Craning the neck to reach the bar.', 'Shrugging at the top.'],
  },
  isolation: {
    ins: ['Set up so only the target joint moves.', 'Move through the fullest range you can control.', 'Pause briefly at the hardest point.', 'Lower slowly rather than letting the weight drop.'],
    mis: ['Using momentum or body English.', 'Choosing a load that shortens the range of motion.', 'Moving the joints that should stay fixed.'],
  },
  carry: {
    ins: ['Pick up the load with a hinge, not a rounded back.', 'Stand tall with shoulders packed and ribs down.', 'Walk with short, controlled steps.', 'Set the load down with the same hinge you used to lift it.'],
    mis: ['Leaning to one side.', 'Letting the shoulders round forward.', 'Rushing and losing control of the load.'],
  },
  core: {
    ins: ['Brace your trunk as if preparing for a push.', 'Keep your lower back in a neutral position unless the movement requires flexion.', 'Move slowly and keep tension throughout.', 'Breathe steadily; do not hold your breath for long holds.'],
    mis: ['Arching the lower back.', 'Pulling on the neck during crunches.', 'Using momentum instead of muscular control.'],
  },
  cardio: {
    ins: ['Warm up for several minutes at an easy pace.', 'Choose an intensity you can sustain for the planned duration.', 'Keep posture tall and breathing rhythmic.', 'Cool down gradually.'],
    mis: ['Starting too fast.', 'Poor posture as fatigue builds.', 'Skipping the warm-up.'],
  },
  plyometric: {
    ins: ['Start fresh; plyometrics belong early in a session.', 'Land softly with knees tracking over toes.', 'Reset between reps to keep every rep crisp.', 'Stop the set when quality drops.'],
    mis: ['Landing with stiff legs.', 'Continuing reps when fatigued.', 'Knees caving on landing.'],
  },
  mobility: { ins: ['Move slowly into the end range.', 'Breathe and relax into the position.'], mis: ['Forcing range with pain.'] },
};

const EQUIP_NOTE: Partial<Record<Equipment, string>> = {
  smith: 'Smith machine records are tracked separately from free-weight variations.',
  machine: 'Adjust the seat and pads so the joint you are training lines up with the machine pivot.',
  cable: 'Set the pulley height so the cable line opposes the movement you are training.',
  assisted: 'Log the assistance used. Less assistance means a harder set.',
  weighted_bodyweight: 'Log only the added weight (belt, vest or dumbbell).',
  band: 'Choose a band that allows full range; tension increases as it stretches.',
};

const SPECIFIC: Record<string, { ins?: string[]; mis?: string[] }> = {
  bb_bench: { ins: ['Lie with eyes under the bar, feet planted, shoulder blades retracted.', 'Grip slightly wider than shoulder-width and unrack with straight arms.', 'Lower the bar to the lower chest with forearms vertical.', 'Press up and slightly back toward the rack position.'] },
  bb_squat: { ins: ['Set the bar on your upper traps and step back with two or three steps.', 'Feet about shoulder-width, brace hard.', 'Sit down and slightly back, keeping the bar over mid-foot.', 'Stand up by driving the floor away, keeping the chest up.'] },
  bb_deadlift: { ins: ['Stand with mid-foot under the bar, feet hip-width.', 'Hinge and grip just outside your legs; bring your shins to the bar.', 'Brace, pull the slack out of the bar and set a neutral back.', 'Push the floor away and stand tall; lower the bar by hinging back down.'] },
  bb_rack_pull: { ins: ['Set the bar on pins or blocks at about knee height.', 'Grip as for a deadlift, brace and pull the slack out of the bar.', 'Drive hips forward to lock out without leaning back.', 'Lower under control to the pins; reset each rep.'], mis: ['Leaning back excessively at lockout.', 'Using straps to lift loads you cannot control.', 'Letting the bar crash onto the pins.'] },
  bb_zercher_squat: { ins: ['Set the bar at mid-torso height in a rack.', 'Hold the bar in the crook of your elbows with hands together; padding helps.', 'Squat down keeping the torso upright and elbows high.', 'Drive up through the whole foot.'], mis: ['Letting the elbows drop and upper back round.', 'Starting too heavy before the hold is comfortable.'] },
  sm_sumo_deadlift: { ins: ['Stand wide with toes turned out under a Smith bar set at mid-shin or on the lowest safety.', 'Grip inside your knees, push knees out and brace.', 'Stand up by driving hips forward along the fixed bar path.', 'Lower under control back to the start height.'] },
  bb_ohp: { ins: ['Hold the bar at shoulder height with a grip just outside shoulders.', 'Squeeze glutes and brace.', 'Press straight up, moving the head back then through as the bar passes.', 'Finish with the bar over mid-foot, then lower under control.'] },
  bb_hip_thrust: { ins: ['Sit with upper back against a bench and the padded bar over your hips.', 'Plant feet so shins are vertical at the top.', 'Drive through heels to raise hips until your torso is parallel to the floor.', 'Pause, then lower under control.'] },
  wbw_dip: { ins: ['Attach weight with a dip belt or hold a dumbbell between the feet.', 'Start at the top with locked elbows and shoulders depressed.', 'Lower until shoulders are just below elbows or to your comfortable range.', 'Press back to lockout.'] },
  wbw_pullup: { ins: ['Attach weight with a dip belt.', 'Start from a full hang with an overhand grip.', 'Pull until your chin clears the bar.', 'Lower to a full hang under control.'] },
  db_farmer_carry: { ins: ['Deadlift a heavy dumbbell in each hand.', 'Stand tall, shoulders back, grip hard.', 'Walk with short steps for the target distance or time.', 'Set the weights down by hinging.'] },
  tbar_row: { ins: ['Straddle a landmine bar and attach a V-handle under the plate end.', 'Hinge to about 45° with a neutral back.', 'Row the handle toward your lower chest.', 'Lower to a full stretch.'] },
  cb_single_arm_pulldown: { ins: ['Set a single handle at the top of a cable stack and kneel or sit facing it.', 'Reach up with one arm to a full stretch.', 'Pull the elbow down to your side, slightly behind the body.', 'Return slowly to the full stretch.'] },
};

function parse(): Exercise[] {
  const out: Exercise[] = [];
  for (const raw of EXERCISE_TABLE.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    const [id, name, eq, pat, pri, sec = '', flags = '', aliases = ''] = line.split('|');
    const equipment = EQ[eq];
    const pattern = PAT[pat];
    if (!equipment || !pattern) throw new Error(`Bad exercise row: ${line}`);
    const fl = flags.split(',').filter(Boolean);
    const trk = fl.find((f) => TRK[f]);
    const cues = PATTERN_CUES[pattern];
    const spec = SPECIFIC[id];
    const ins = [...(spec?.ins ?? cues.ins)];
    const note = EQUIP_NOTE[equipment];
    if (note) ins.push(note);
    out.push({
      id, name, equipment, pattern,
      aliases: aliases.split(',').map((s) => s.trim()).filter(Boolean),
      primary: pri.split(',').map((m) => MUS[m]).filter(Boolean),
      secondary: sec.split(',').map((m) => MUS[m]).filter(Boolean),
      tracking: trk ? TRK[trk] : defaultTracking(equipment),
      unilateral: fl.includes('u'),
      instructions: ins,
      mistakes: spec?.mis ?? cues.mis,
      alternatives: [],
    });
  }
  // Alternatives: same movement pattern sharing a primary muscle, different exercise.
  for (const e of out) {
    e.alternatives = out
      .filter((o) => o.id !== e.id && o.pattern === e.pattern && o.primary.some((m) => e.primary.includes(m)))
      .sort((a, b) => score(e, b) - score(e, a))
      .slice(0, 6)
      .map((o) => o.id);
  }
  return out;
}

function score(a: Exercise, b: Exercise) {
  let s = 0;
  if (a.primary[0] === b.primary[0]) s += 3;
  s += b.primary.filter((m) => a.primary.includes(m)).length;
  if (a.equipment === b.equipment) s += 0.5;
  return s;
}

export const EXERCISES: Exercise[] = parse();
export const EXERCISE_MAP: Map<string, Exercise> = new Map(EXERCISES.map((e) => [e.id, e]));

export function normalize(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function searchIndex(e: Exercise) {
  return normalize([e.name, ...e.aliases, EQUIPMENT_LABEL[e.equipment], ...e.primary.map((m) => MUSCLE_LABEL[m])].join(' '));
}
