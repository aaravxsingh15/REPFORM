import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ChevronDown, ChevronUp, Link2, MoreVertical, Plus, Repeat, Timer, Trash2, TrendingUp, Unlink, X } from 'lucide-react';
import { db, getSettings, saveSettings } from '../db/db';
import type { Routine, RoutineExercise, RoutineSet, Workout } from '../db/types';
import { Button, Card, Chip, Confirm, Field, Header, IconButton, Page, Section, Sheet, Toggle, inputCls, toast } from '../components/ui';
import { ExercisePicker } from '../components/ExercisePicker';
import { NumInput } from '../components/SetInputs';
import { MenuItem, RestEditor } from './Workout';
import { EXERCISE_MAP } from '../data/exercises';
import { getExercise } from '../lib/exerciseRepo';
import { uid } from '../lib/id';
import { fmtDuration, fromDisplay, toDisplay } from '../lib/units';
import { useSettings } from '../hooks';
import { DEFAULT_PROGRESSION, doubleProgression, type Suggestion } from '../lib/progression';
import { estimateMinutes } from '../lib/builder';
import { createRoutine } from '../lib/routines';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function RoutineEditor() {
  const { id = 'new' } = useParams();
  const nav = useNavigate();
  const s = useSettings();
  const [r, setR] = useState<Routine | null>(null);
  const [dirty, setDirty] = useState(false);
  const [picker, setPicker] = useState<null | { replace?: string }>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<Workout[]>([]);
  const [leave, setLeave] = useState(false);

  useEffect(() => {
    void (async () => {
      if (id === 'new') { const now = Date.now(); setR({ id: '', name: '', order: 0, archived: false, exercises: [], createdAt: now, updatedAt: now }); }
      else { const x = await db.routines.get(id); if (x) setR(x); else nav('/routines', { replace: true }); }
      setHistory(await db.workouts.orderBy('startedAt').reverse().limit(300).toArray());
    })();
  }, [id, nav]);
  useEffect(() => {
    if (!r) return;
    void Promise.all(r.exercises.map(async (e) => [e.exerciseId, (await getExercise(e.exerciseId))?.name ?? 'Unknown exercise'] as const)).then((l) => setNames(Object.fromEntries(l)));
  }, [r?.exercises.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return <div className="p-8 text-center text-muted">Loading…</div>;
  const set = (fn: (x: Routine) => void) => { const n = structuredClone(r); fn(n); setR(n); setDirty(true); };
  const setEx = (u: string, fn: (e: RoutineExercise) => void) => set((x) => { const e = x.exercises.find((y) => y.uid === u); if (e) fn(e); });

  const save = async () => {
    const name = r.name.trim() || 'New routine';
    if (!r.id) { const created = await createRoutine(name, r.exercises, { notes: r.notes, days: r.days }); setDirty(false); toast('Routine created'); nav(`/routines/${created.id}`, { replace: true }); return; }
    await db.routines.put({ ...r, name, updatedAt: Date.now() });
    setDirty(false); toast('Routine saved');
  };

  const add = async (ids: string[]) => {
    const settings = await getSettings();
    const items = await Promise.all(ids.map(async (eid) => {
      const ex = await getExercise(eid);
      const timeBased = ex && ['duration', 'load_duration', 'distance_duration'].includes(ex.tracking);
      const base: RoutineSet = timeBased ? { type: 'normal', duration: 60 } : { type: 'normal', repsLo: 8, repsHi: 12 };
      return { uid: uid(), exerciseId: eid, restSec: settings.defaultRestSec, sets: [base, { ...base }, { ...base }], progression: ex?.tracking === 'weight_reps' ? { ...DEFAULT_PROGRESSION } : undefined } as RoutineExercise;
    }));
    if (picker?.replace) { const t = picker.replace; set((x) => { const i = x.exercises.findIndex((e) => e.uid === t); if (i >= 0 && items[0]) x.exercises[i] = { ...items[0], sets: x.exercises[i].sets, restSec: x.exercises[i].restSec, groupId: x.exercises[i].groupId, groupType: x.exercises[i].groupType }; }); }
    else set((x) => { x.exercises.push(...items); });
  };

  return (
    <>
      <Header title={r.id ? 'Edit routine' : 'New routine'} back={undefined} right={<><Button size="sm" variant="ghost" onClick={() => (dirty ? setLeave(true) : nav(-1))}>Close</Button><Button size="sm" variant="primary" onClick={save} disabled={!dirty && !!r.id}>Save</Button></>} />
      <Page>
        <input className={`${inputCls} mb-2 h-12 text-lg font-semibold`} placeholder="Routine name" value={r.name} onChange={(e) => set((x) => { x.name = e.target.value.slice(0, 80); })} aria-label="Routine name" />
        <textarea className={`${inputCls} mb-3 h-20 py-2 text-sm`} placeholder="Notes (optional)" value={r.notes ?? ''} onChange={(e) => set((x) => { x.notes = e.target.value.slice(0, 2000) || undefined; })} aria-label="Routine notes" />
        <div className="mb-1 text-sm text-muted">Scheduled days</div>
        <div className="scroll-x mb-4 flex gap-2">{DAYS.map((d, i) => <Chip key={d} active={r.days?.includes(i)} onClick={() => set((x) => { const ds = new Set(x.days ?? []); if (ds.has(i)) ds.delete(i); else ds.add(i); x.days = [...ds].sort(); })}>{d}</Chip>)}</div>
        {r.exercises.length > 0 && <div className="mb-3 text-sm text-muted">≈ {estimateMinutes(r.exercises)} min · {r.exercises.reduce((a, e) => a + e.sets.length, 0)} sets</div>}

        <div className="space-y-3">
          {r.exercises.map((e, i) => (
            <RoutineExerciseCard key={e.uid} e={e} name={names[e.exerciseId] ?? EXERCISE_MAP.get(e.exerciseId)?.name ?? '…'} index={i} count={r.exercises.length} unit={s.unit}
              suggestion={s.progressionEnabled && e.progression?.enabled ? doubleProgression(e.exerciseId, e.progression, e.sets.filter((x) => x.type !== 'warmup').length, history) : null}
              dismissed={s.dismissedSuggestions}
              onChange={(fn) => setEx(e.uid, fn)} onRoutine={set} onReplace={() => setPicker({ replace: e.uid })} next={r.exercises[i + 1]} />
          ))}
        </div>
        <Button variant="primary" size="lg" className="mt-4 w-full" onClick={() => setPicker({})}><Plus size={20} />Add exercises</Button>
      </Page>
      <ExercisePicker open={!!picker} multi={!picker?.replace} onClose={() => setPicker(null)} onPick={add} title={picker?.replace ? 'Replace exercise' : 'Add exercises'} />
      <Confirm open={leave} onClose={() => setLeave(false)} title="Discard changes?" danger confirmLabel="Discard" body="Unsaved changes to this routine will be lost." onConfirm={() => nav(-1)} />
    </>
  );
}

function RoutineExerciseCard({ e, name, index, count, unit, suggestion, dismissed, onChange, onRoutine, onReplace, next }: {
  e: RoutineExercise; name: string; index: number; count: number; unit: 'kg' | 'lb'; suggestion: Suggestion | null; dismissed: string[];
  onChange: (fn: (e: RoutineExercise) => void) => void; onRoutine: (fn: (r: Routine) => void) => void; onReplace: () => void; next?: RoutineExercise;
}) {
  const [menu, setMenu] = useState(false);
  const [rest, setRest] = useState(false);
  const [prog, setProg] = useState(false);
  const [effort, setEffort] = useState(e.sets.some((x) => x.rpe != null || x.rir != null));
  const ex = EXERCISE_MAP.get(e.exerciseId);
  const timeBased = ex && ['duration', 'load_duration', 'distance_duration'].includes(ex.tracking);
  const weighted = !ex || !['reps', 'duration', 'distance', 'distance_duration'].includes(ex.tracking);
  const showSug = suggestion && suggestion.action === 'increase' && !dismissed.includes(suggestion.key);
  const cols = `36px ${timeBased ? '1fr' : '1fr 1fr'} ${weighted ? '1fr' : ''} ${effort ? '1fr 1fr' : ''} 36px`;
  return (
    <Card className={`p-3 ${e.groupId ? 'border-accent/40' : ''}`}>
      {e.groupId && <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-accent">{e.groupType === 'circuit' ? 'Circuit' : 'Superset'}</div>}
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1"><div className="truncate font-semibold">{name}</div><div className="text-xs text-muted">Rest {fmtDuration(e.restSec)}{e.progression?.enabled ? ` · progression ${e.progression.repsLo}–${e.progression.repsHi}` : ''}</div></div>
        <IconButton label="Options" onClick={() => setMenu(true)}><MoreVertical size={20} /></IconButton>
      </div>
      {showSug && (
        <div className="mt-2 rounded-xl border border-accent/30 bg-accent/10 p-3 text-sm">
          <div className="flex items-center gap-2 font-semibold"><TrendingUp size={16} className="text-accent" />Suggestion: {toDisplay(suggestion!.suggestedWeight, unit)} {unit}</div>
          <p className="mt-1 text-muted">{suggestion!.reason.replace(/(\d+(\.\d+)?) kg/g, (_, n) => `${toDisplay(Number(n), unit)} ${unit}`)}</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="primary" onClick={() => onChange((x) => { x.sets.forEach((st) => { if (st.type !== 'warmup') { st.weight = suggestion!.suggestedWeight; if (x.progression) st.repsLo = x.progression.repsLo; } }); })}>Accept</Button>
            <Button size="sm" onClick={() => { const v = prompt(`Target weight (${unit})`, String(toDisplay(suggestion!.suggestedWeight, unit))); const n = v ? Number(v.replace(',', '.')) : NaN; if (n > 0) onChange((x) => { x.sets.forEach((st) => { if (st.type !== 'warmup') st.weight = fromDisplay(n, unit); }); }); }}>Modify</Button>
            <Button size="sm" variant="ghost" onClick={() => void saveSettings({ dismissedSuggestions: [...dismissed, suggestion!.key].slice(-200) })}>Reject</Button>
          </div>
        </div>
      )}
      {suggestion && suggestion.action === 'hold' && <p className="mt-2 text-xs text-muted">{suggestion.reason.replace(/(\d+(\.\d+)?) kg/g, (_, n) => `${toDisplay(Number(n), unit)} ${unit}`)}</p>}
      <div className="mt-2 grid gap-1.5 text-[11px] font-semibold uppercase text-muted" style={{ gridTemplateColumns: cols }}>
        <span className="text-center">Set</span>{timeBased ? <span className="text-center">Sec</span> : <><span className="text-center">Min reps</span><span className="text-center">Max reps</span></>}{weighted && <span className="text-center">{unit}</span>}{effort && <><span className="text-center">RPE</span><span className="text-center">RIR</span></>}<span />
      </div>
      {e.sets.map((st, si) => (
        <div key={si} className="mt-1 grid items-center gap-1.5" style={{ gridTemplateColumns: cols }}>
          <button type="button" className={`h-11 rounded-lg text-sm font-bold ${st.type === 'warmup' ? 'text-amber-400' : ''}`} aria-label="Toggle warm-up" onClick={() => onChange((x) => { x.sets[si].type = x.sets[si].type === 'warmup' ? 'normal' : 'warmup'; })}>{st.type === 'warmup' ? 'W' : si + 1}</button>
          {timeBased ? <NumInput label="Seconds" decimal={false} value={st.duration} onCommit={(n) => onChange((x) => { x.sets[si].duration = n; })} />
            : <><NumInput label="Min reps" decimal={false} value={st.repsLo} onCommit={(n) => onChange((x) => { x.sets[si].repsLo = n; if (n != null && (x.sets[si].repsHi ?? 0) < n) x.sets[si].repsHi = n; })} />
              <NumInput label="Max reps" decimal={false} value={st.repsHi} onCommit={(n) => onChange((x) => { x.sets[si].repsHi = n; })} /></>}
          {weighted && <NumInput label="Target weight" decimal value={toDisplay(st.weight, unit)} placeholder="–" onCommit={(n) => onChange((x) => { x.sets[si].weight = fromDisplay(n, unit); })} />}
          {effort && <><NumInput label="RPE" decimal value={st.rpe} onCommit={(n) => onChange((x) => { x.sets[si].rpe = n != null ? Math.min(10, n) : undefined; })} /><NumInput label="RIR" decimal={false} value={st.rir} onCommit={(n) => onChange((x) => { x.sets[si].rir = n; })} /></>}
          <button type="button" aria-label="Remove set" className="flex h-11 items-center justify-center text-muted hover:text-danger" onClick={() => onChange((x) => { x.sets.splice(si, 1); })}><X size={16} /></button>
        </div>
      ))}
      <Button size="sm" className="mt-2 w-full" onClick={() => onChange((x) => { const last = x.sets[x.sets.length - 1]; x.sets.push(last ? { ...last, type: 'normal' } : { type: 'normal', repsLo: 8, repsHi: 12 }); })}><Plus size={16} />Add set</Button>

      <Sheet open={menu} onClose={() => setMenu(false)} title={name}>
        <div className="grid gap-1">
          <MenuItem icon={<Repeat size={18} />} label="Replace exercise" onClick={() => { setMenu(false); onReplace(); }} />
          <MenuItem icon={<Timer size={18} />} label={`Rest timer (${fmtDuration(e.restSec)})`} onClick={() => { setMenu(false); setRest(true); }} />
          <MenuItem icon={<TrendingUp size={18} />} label="Progression settings" onClick={() => { setMenu(false); setProg(true); }} />
          <MenuItem icon={<span className="w-[18px] text-center text-xs font-bold">RPE</span>} label={effort ? 'Hide RPE / RIR targets' : 'Set RPE / RIR targets'} onClick={() => { setEffort(!effort); setMenu(false); }} />
          <MenuItem icon={<span className="w-[18px]" />} label="Notes" onClick={() => { const n = prompt('Notes', e.notes ?? ''); if (n != null) onChange((x) => { x.notes = n.slice(0, 500) || undefined; }); setMenu(false); }} />
          {next && !e.groupId && <MenuItem icon={<Link2 size={18} />} label="Superset with next" onClick={() => { onRoutine((r) => { const g = r.exercises[index + 1].groupId ?? uid(); r.exercises[index].groupId = g; r.exercises[index + 1].groupId = g; r.exercises[index].groupType = r.exercises[index + 1].groupType = r.exercises[index + 1].groupType ?? 'superset'; }); setMenu(false); }} />}
          {e.groupId && <MenuItem icon={<Link2 size={18} />} label={e.groupType === 'circuit' ? 'Mark group as superset' : 'Mark group as circuit'} onClick={() => { onRoutine((r) => { const t = e.groupType === 'circuit' ? 'superset' : 'circuit'; r.exercises.forEach((x) => { if (x.groupId === e.groupId) x.groupType = t; }); }); setMenu(false); }} />}
          {e.groupId && <MenuItem icon={<Unlink size={18} />} label="Remove from group" onClick={() => { onRoutine((r) => { const g = e.groupId; r.exercises[index].groupId = undefined; r.exercises[index].groupType = undefined; const rest = r.exercises.filter((x) => x.groupId === g); if (rest.length === 1) { rest[0].groupId = undefined; rest[0].groupType = undefined; } }); setMenu(false); }} />}
          {index > 0 && <MenuItem icon={<ChevronUp size={18} />} label="Move up" onClick={() => { onRoutine((r) => { const a = r.exercises; [a[index - 1], a[index]] = [a[index], a[index - 1]]; }); setMenu(false); }} />}
          {index < count - 1 && <MenuItem icon={<ChevronDown size={18} />} label="Move down" onClick={() => { onRoutine((r) => { const a = r.exercises; [a[index + 1], a[index]] = [a[index], a[index + 1]]; }); setMenu(false); }} />}
          <MenuItem icon={<Trash2 size={18} />} label="Remove exercise" danger onClick={() => { onRoutine((r) => { r.exercises.splice(index, 1); }); setMenu(false); }} />
        </div>
      </Sheet>
      <RestEditor open={rest} value={e.restSec} onClose={() => setRest(false)} onSave={(v) => onChange((x) => { x.restSec = v; })} />
      <ProgressionSheet open={prog} onClose={() => setProg(false)} e={e} unit={unit} onChange={onChange} />
    </Card>
  );
}

function ProgressionSheet({ open, onClose, e, unit, onChange }: { open: boolean; onClose: () => void; e: RoutineExercise; unit: 'kg' | 'lb'; onChange: (fn: (e: RoutineExercise) => void) => void }) {
  const p = e.progression ?? { ...DEFAULT_PROGRESSION, enabled: false };
  const upd = (patch: Partial<typeof p>) => onChange((x) => { x.progression = { ...p, ...patch }; });
  return (
    <Sheet open={open} onClose={onClose} title="Double progression">
      <p className="mb-3 text-sm text-muted">When every working set reaches the upper rep target at the same weight for the required number of sessions, REPFORM suggests adding the increment. Suggestions are never applied automatically.</p>
      <Toggle label="Suggestions enabled" checked={p.enabled} onChange={(v) => upd({ enabled: v })} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Field label="Lower rep target"><NumInput label="Lower rep target" decimal={false} value={p.repsLo} onCommit={(n) => n && upd({ repsLo: n })} /></Field>
        <Field label="Upper rep target"><NumInput label="Upper rep target" decimal={false} value={p.repsHi} onCommit={(n) => n && upd({ repsHi: Math.max(n, p.repsLo) })} /></Field>
        <Field label={`Increment (${unit})`}><NumInput label="Increment" decimal value={toDisplay(p.increment, unit)} onCommit={(n) => n && upd({ increment: fromDisplay(n, unit)! })} /></Field>
        <Field label="Qualifying sessions"><NumInput label="Qualifying sessions" decimal={false} value={p.sessions} onCommit={(n) => n && upd({ sessions: Math.min(5, Math.max(1, n)) })} /></Field>
      </div>
      <p className="mt-3 text-xs text-muted">Working sets: {e.sets.filter((x) => x.type !== 'warmup').length} (set in the routine).</p>
      <Section title=""><Button className="w-full" onClick={onClose}>Done</Button></Section>
    </Sheet>
  );
}
