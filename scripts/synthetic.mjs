// Generates an isolated synthetic backup for screenshots and performance testing.
// Never import this into a real user's app.
import { writeFileSync } from 'node:fs';
const n = Number(process.argv[2] || 600);
const out = process.argv[3] || 'synthetic-backup.json';
let seed = 42; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const days = [
  ['Push', [['bb_bench', 'Bench Press', ['chest'], 60], ['db_shoulder_press', 'Seated Dumbbell Shoulder Press', ['front_delts'], 20], ['cb_rope_pushdown', 'Rope Pushdown', ['triceps'], 25]]],
  ['Pull', [['bb_row', 'Barbell Row', ['upper_back', 'lats'], 60], ['cb_lat_pulldown', 'Lat Pulldown', ['lats'], 50], ['db_hammer_curl', 'Hammer Curl', ['biceps'], 14]]],
  ['Legs', [['bb_squat', 'Back Squat', ['quads', 'glutes'], 80], ['bb_rdl', 'Romanian Deadlift', ['hamstrings', 'glutes'], 70], ['mc_standing_calf', 'Standing Calf Raise', ['calves'], 60]]],
];
const workouts = [];
const now = Date.now();
for (let i = 0; i < n; i++) {
  const t = now - (n - i) * 2 * 864e5 + 18 * 3600e3 * 0;
  const [name, exs] = days[i % 3];
  const prog = 1 + i / n * 0.35;
  const d = new Date(t); const ld = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  workouts.push({
    id: `syn-${i}`, name, startedAt: t, endedAt: t + 3600e3, durationSec: 3000 + Math.round(rnd() * 1200), tzOffsetMin: d.getTimezoneOffset(), localDate: ld, createdAt: t, updatedAt: t,
    exercises: exs.map(([id, nm, prim, base], k) => ({ uid: `u${i}-${k}`, exerciseId: id, name: nm, equipment: 'barbell', tracking: 'weight_reps', primary: prim, restSec: 120,
      sets: [0, 1, 2].map((s) => ({ id: `s${i}-${k}-${s}`, type: 'normal', weight: Math.round(base * prog / 2.5) * 2.5, reps: 8 + Math.floor(rnd() * 4), done: true, completedAt: t })) })),
  });
}
const measurements = Array.from({ length: 30 }, (_, i) => { const t = now - (30 - i) * 7 * 864e5; const d = new Date(t); return { id: `m${i}`, localDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, takenAt: t, bodyweightKg: 82 - i * 0.12 + rnd(), values: {}, createdAt: t, updatedAt: t }; });
const routines = days.map(([name, exs], i) => ({ id: `r${i}`, name, order: i + 1, archived: false, exercises: exs.map(([id], k) => ({ uid: `ru${i}${k}`, exerciseId: id, restSec: 120, sets: [0, 1, 2].map(() => ({ type: 'normal', repsLo: 8, repsHi: 12 })), progression: { enabled: true, repsLo: 8, repsHi: 12, increment: 2.5, sessions: 1 } })), createdAt: now, updatedAt: now }));
writeFileSync(out, JSON.stringify({ format: 'repform-backup', version: 1, exportedAt: now, data: { workouts, routines, measurements, settings: [{ id: 'settings', onboarded: true, unit: 'kg', distanceUnit: 'km', theme: 'dark', haptics: true, sound: true, notifications: false, defaultRestSec: 120, progressionEnabled: true, barKg: 20, plateInventoryKg: [25, 20, 15, 10, 5, 2.5, 1.25], plateInventoryLb: [45, 35, 25, 10, 5, 2.5], dismissedSuggestions: [], displayName: 'Alex', updatedAt: now }] } }));
console.log(`wrote ${n} synthetic workouts to ${out}`);
