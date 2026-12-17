import { useState } from 'react';
import { useNavigate } from 'react-router';
import { saveSettings } from '../db/db';
import type { Equipment, Goal, Muscle } from '../db/types';
import { Button, Chip, Field, Segmented, inputCls } from '../components/ui';
import { NumInput } from '../components/SetInputs';
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '../data/exercises';
import { fromDisplay } from '../lib/units';
import { Logo } from './Home';

const GOALS: { v: Goal; l: string }[] = [{ v: 'strength', l: 'Strength' }, { v: 'hypertrophy', l: 'Hypertrophy' }, { v: 'general', l: 'General fitness' }, { v: 'powerlifting', l: 'Powerlifting' }, { v: 'powerbuilding', l: 'Powerbuilding' }, { v: 'endurance', l: 'Muscular endurance' }, { v: 'calisthenics', l: 'Calisthenics' }, { v: 'custom', l: 'Custom' }];
const EQUIP: Equipment[] = ['barbell', 'dumbbell', 'kettlebell', 'cable', 'machine', 'smith', 'band', 'bodyweight', 'cardio'];
const MUSCLES: Muscle[] = ['chest', 'lats', 'upper_back', 'side_delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs'];

export default function Onboarding() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<'kg' | 'lb'>(navigator.language === 'en-US' ? 'lb' : 'kg');
  const [exp, setExp] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [goal, setGoal] = useState<Goal>('general');
  const [equip, setEquip] = useState<Equipment[]>(['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight']);
  const [days, setDays] = useState(3);
  const [mins, setMins] = useState(60);
  const [prio, setPrio] = useState<Muscle[]>([]);
  const [bw, setBw] = useState<number | undefined>();
  const tog = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
  const done = async (skip = false) => {
    await saveSettings(skip ? { onboarded: true, unit } : { onboarded: true, displayName: name.trim().slice(0, 40) || undefined, unit, experience: exp, goal, equipment: equip, daysPerWeek: days, sessionMinutes: mins, priorityMuscles: prio, bodyweightKg: fromDisplay(bw, unit) });
    nav('/', { replace: true });
  };
  const steps = [
    <div key="0" className="space-y-4">
      <Field label="What should we call you? (optional)"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" /></Field>
      <Field label="Units"><Segmented value={unit} onChange={setUnit} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} /></Field>
      <Field label="Experience"><Segmented value={exp} onChange={setExp} options={[{ value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }, { value: 'advanced', label: 'Advanced' }]} /></Field>
      <Field label={`Bodyweight (${unit}, optional)`}><NumInput label="Bodyweight" decimal value={bw} onCommit={setBw} /></Field>
    </div>,
    <div key="1" className="space-y-4">
      <div><div className="mb-2 text-sm text-muted">Primary goal</div><div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g.v} active={goal === g.v} onClick={() => setGoal(g.v)}>{g.l}</Chip>)}</div></div>
      <Field label={`Training days per week: ${days}`}><input type="range" min={1} max={7} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full accent-[var(--accent)]" /></Field>
      <Field label={`Preferred session length: ${mins} min`}><input type="range" min={20} max={120} step={5} value={mins} onChange={(e) => setMins(Number(e.target.value))} className="w-full accent-[var(--accent)]" /></Field>
    </div>,
    <div key="2" className="space-y-4">
      <div><div className="mb-2 text-sm text-muted">Equipment you can use</div><div className="flex flex-wrap gap-2">{EQUIP.map((e) => <Chip key={e} active={equip.includes(e)} onClick={() => setEquip(tog(equip, e))}>{EQUIPMENT_LABEL[e]}</Chip>)}</div></div>
      <div><div className="mb-2 text-sm text-muted">Priority muscles (optional)</div><div className="flex flex-wrap gap-2">{MUSCLES.map((m) => <Chip key={m} active={prio.includes(m)} onClick={() => setPrio(tog(prio, m))}>{MUSCLE_LABEL[m]}</Chip>)}</div></div>
    </div>,
  ];
  return (
    <main className="safe-top mx-auto flex min-h-full max-w-md flex-col px-5 pb-8 pt-8">
      <div className="mb-6 flex items-center justify-between"><div className="flex items-center gap-2 text-lg font-bold"><Logo />REPFORM</div><button className="h-11 px-2 text-sm text-muted" onClick={() => void done(true)}>Skip</button></div>
      {step === 0 && <><h1 className="text-3xl font-bold tracking-tight">Train. Log. Progress.</h1><p className="mt-2 text-muted">A private, offline workout tracker. No account required, no ads. Everything below is optional.</p></>}
      {step === 1 && <h1 className="text-2xl font-bold">Your training</h1>}
      {step === 2 && <h1 className="text-2xl font-bold">Your gym</h1>}
      <div className="mt-6 flex-1">{steps[step]}</div>
      <div className="mt-6 flex gap-2">
        {step > 0 && <Button onClick={() => setStep(step - 1)}>Back</Button>}
        <Button variant="primary" className="flex-1" onClick={() => (step < 2 ? setStep(step + 1) : void done())}>{step < 2 ? 'Continue' : 'Start training'}</Button>
      </div>
      <div className="mt-3 flex justify-center gap-1.5">{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i === step ? 'bg-accent' : 'bg-line'}`} />)}</div>
    </main>
  );
}
