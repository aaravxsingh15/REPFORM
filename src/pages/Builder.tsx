import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { db } from '../db/db';
import type { Equipment, Goal, Muscle } from '../db/types';
import { Button, Card, Chip, Field, Header, Page, Section, Segmented, toast } from '../components/ui';
import { ExercisePicker } from '../components/ExercisePicker';
import { EQUIPMENT_LABEL, EXERCISE_MAP, MUSCLE_LABEL } from '../data/exercises';
import { buildProgram, validateBuilt, type BuilderResult } from '../lib/builder';
import { useSettings } from '../hooks';
import { uid } from '../lib/id';
import { fmtDuration } from '../lib/units';

const GOALS: { value: Goal; label: string }[] = [{ value: 'strength', label: 'Strength' }, { value: 'hypertrophy', label: 'Hypertrophy' }, { value: 'general', label: 'General fitness' }, { value: 'powerlifting', label: 'Powerlifting' }, { value: 'powerbuilding', label: 'Powerbuilding' }, { value: 'endurance', label: 'Endurance' }, { value: 'calisthenics', label: 'Calisthenics' }];
const EQUIP: Equipment[] = ['barbell', 'dumbbell', 'kettlebell', 'cable', 'machine', 'smith', 'band', 'bodyweight', 'assisted', 'cardio'];
const PRIORITY: Muscle[] = ['chest', 'lats', 'upper_back', 'side_delts', 'rear_delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs'];

export default function Builder() {
  const s = useSettings();
  const nav = useNavigate();
  const [goal, setGoal] = useState<Goal>(s.goal && s.goal !== 'custom' ? s.goal : 'hypertrophy');
  const [exp, setExp] = useState(s.experience ?? 'beginner');
  const [days, setDays] = useState(s.daysPerWeek ?? 3);
  const [minutes, setMinutes] = useState(s.sessionMinutes ?? 60);
  const [equip, setEquip] = useState<Equipment[]>(s.equipment?.length ? s.equipment : ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight']);
  const [priority, setPriority] = useState<Muscle[]>(s.priorityMuscles ?? []);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [preferred, setPreferred] = useState<string[]>([]);
  const [pick, setPick] = useState<null | 'ex' | 'pref'>(null);
  const [result, setResult] = useState<BuilderResult | null>(null);
  const tog = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
  const input = useMemo(() => ({ goal, experience: exp, days, minutes, equipment: equip, priority, excluded, preferred }), [goal, exp, days, minutes, equip, priority, excluded, preferred]);

  const generate = async () => {
    const ws = await db.workouts.orderBy('startedAt').reverse().limit(100).toArray();
    const historyCounts: Record<string, number> = {};
    ws.forEach((w) => w.exercises.forEach((e) => { historyCounts[e.exerciseId] = (historyCounts[e.exerciseId] ?? 0) + 1; }));
    const r = buildProgram({ ...input, historyCounts });
    const errs = validateBuilt(r, input);
    if (errs.length) r.conflicts.push(...errs);
    setResult(r);
  };
  const save = async () => {
    if (!result) return;
    const now = Date.now(); const folderId = uid();
    await db.transaction('rw', db.folders, db.routines, async () => {
      await db.folders.add({ id: folderId, name: `My ${result.split}`, order: (await db.folders.count()) + 1, createdAt: now, updatedAt: now });
      let order = (await db.routines.count()) + 1;
      for (const d of result.days) await db.routines.add({ id: uid(), name: d.name, folderId, order: order++, archived: false, exercises: d.exercises, createdAt: now, updatedAt: now });
    });
    toast('Plan saved to Routines'); nav('/routines');
  };

  return (
    <>
      <Header title="Plan builder" back />
      <Page>
        <p className="mb-4 text-sm text-muted">A deterministic, offline generator. The same inputs always produce the same plan, and every choice is explained.</p>
        <Section title="Goal"><div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g.value} active={goal === g.value} onClick={() => setGoal(g.value)}>{g.label}</Chip>)}</div></Section>
        <Section title="Experience"><Segmented value={exp} onChange={setExp} options={[{ value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }, { value: 'advanced', label: 'Advanced' }]} /></Section>
        <div className="mb-6 grid grid-cols-2 gap-3">
          <Field label={`Days per week: ${days}`}><input type="range" min={1} max={7} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full accent-[var(--accent)]" /></Field>
          <Field label={`Session length: ${minutes} min`}><input type="range" min={20} max={120} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full accent-[var(--accent)]" /></Field>
        </div>
        <Section title="Equipment available"><div className="flex flex-wrap gap-2">{EQUIP.map((e) => <Chip key={e} active={equip.includes(e)} onClick={() => setEquip(tog(equip, e))}>{EQUIPMENT_LABEL[e]}</Chip>)}</div></Section>
        <Section title="Priority muscles (optional)"><div className="flex flex-wrap gap-2">{PRIORITY.map((m) => <Chip key={m} active={priority.includes(m)} onClick={() => setPriority(tog(priority, m))}>{MUSCLE_LABEL[m]}</Chip>)}</div></Section>
        <Section title="Exercise preferences">
          <div className="flex flex-wrap gap-2">
            {preferred.map((id) => <Chip key={id} active onClick={() => setPreferred(tog(preferred, id))}>★ {EXERCISE_MAP.get(id)?.name}</Chip>)}
            {excluded.map((id) => <Chip key={id} onClick={() => setExcluded(tog(excluded, id))}>✕ {EXERCISE_MAP.get(id)?.name}</Chip>)}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2"><Button size="sm" onClick={() => setPick('pref')}>Add preferred</Button><Button size="sm" onClick={() => setPick('ex')}>Exclude exercises</Button></div>
        </Section>
        <Button variant="primary" size="lg" className="w-full" onClick={() => void generate()}><Sparkles size={20} />Generate plan</Button>

        {result && (
          <div className="mt-6">
            <h2 className="text-xl font-bold">{result.split}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{result.explanations.map((x, i) => <li key={i}>{x}</li>)}</ul>
            {result.conflicts.length > 0 && <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm"><div className="mb-1 flex items-center gap-2 font-semibold"><AlertTriangle size={16} />Things to know</div><ul className="list-disc space-y-1 pl-5">{result.conflicts.map((c, i) => <li key={i}>{c}</li>)}</ul></div>}
            {result.days.map((d, i) => (
              <Card key={i} className="mt-3 p-3">
                <div className="mb-1 flex justify-between"><span className="font-semibold">{d.name}</span><span className="text-sm text-muted">≈ {d.estMinutes} min</span></div>
                {d.exercises.map((e) => <div key={e.uid} className="tnum flex justify-between py-1 text-sm"><span className="truncate">{EXERCISE_MAP.get(e.exerciseId)?.name}</span><span className="shrink-0 pl-2 text-muted">{e.sets.length} × {e.sets[0].repsLo != null ? `${e.sets[0].repsLo}-${e.sets[0].repsHi}` : `${e.sets[0].duration}s`} · {fmtDuration(e.restSec)}</span></div>)}
              </Card>
            ))}
            <div className="mt-4 grid grid-cols-2 gap-2"><Button onClick={() => void generate()}>Regenerate</Button><Button variant="primary" onClick={() => void save()}>Save to routines</Button></div>
            <p className="mt-2 text-xs text-muted">Saved routines are fully editable. Swap any exercise to suit you.</p>
          </div>
        )}
      </Page>
      <ExercisePicker open={!!pick} onClose={() => setPick(null)} title={pick === 'ex' ? 'Exclude exercises' : 'Preferred exercises'} onPick={(ids) => (pick === 'ex' ? setExcluded([...new Set([...excluded, ...ids])]) : setPreferred([...new Set([...preferred, ...ids])]))} />
    </>
  );
}
