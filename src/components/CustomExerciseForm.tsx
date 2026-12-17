import { useState } from 'react';
import { z } from 'zod';
import { db } from '../db/db';
import type { Equipment, Muscle, Pattern, TrackingType } from '../db/types';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, PATTERN_LABEL, TRACKING_LABEL } from '../data/exercises';
import { uid } from '../lib/id';
import { Button, Chip, Field, Sheet, Toggle, inputCls } from './ui';

const schema = z.object({ name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80), primary: z.array(z.string()).min(1, 'Pick at least one primary muscle') });

export function CustomExerciseForm({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState<Equipment>('barbell');
  const [pattern, setPattern] = useState<Pattern>('isolation');
  const [tracking, setTracking] = useState<TrackingType>('weight_reps');
  const [primary, setPrimary] = useState<Muscle[]>([]);
  const [unilateral, setUni] = useState(false);
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState('');
  const save = async () => {
    const r = schema.safeParse({ name, primary });
    if (!r.success) { setErr(r.error.issues[0].message); return; }
    const id = 'custom_' + uid();
    const now = Date.now();
    await db.customExercises.add({ id, name: r.data.name, aliases: [], primary, secondary: [], equipment, pattern, tracking, unilateral, instructions: notes ? [notes] : [], mistakes: [], alternatives: [], custom: true, createdAt: now, updatedAt: now });
    setName(''); setPrimary([]); setNotes(''); setErr('');
    onCreated(id);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Custom exercise" footer={<Button variant="primary" className="w-full" onClick={save}>Save exercise</Button>}>
      <div className="space-y-4">
        <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus /></Field>
        <Field label="Equipment"><select className={inputCls} value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>{Object.entries(EQUIPMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Tracking"><select className={inputCls} value={tracking} onChange={(e) => setTracking(e.target.value as TrackingType)}>{Object.entries(TRACKING_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Movement pattern"><select className={inputCls} value={pattern} onChange={(e) => setPattern(e.target.value as Pattern)}>{Object.entries(PATTERN_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <div><div className="mb-1 text-sm text-muted">Primary muscles</div><div className="flex flex-wrap gap-2">{(Object.keys(MUSCLE_LABEL) as Muscle[]).map((m) => <Chip key={m} active={primary.includes(m)} onClick={() => setPrimary((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]))}>{MUSCLE_LABEL[m]}</Chip>)}</div></div>
        <Toggle label="Unilateral" desc="Trained one side at a time" checked={unilateral} onChange={setUni} />
        <Field label="Instructions (optional)"><textarea className={`${inputCls} h-24 py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} /></Field>
        {err && <div className="text-sm text-danger" role="alert">{err}</div>}
      </div>
    </Sheet>
  );
}
