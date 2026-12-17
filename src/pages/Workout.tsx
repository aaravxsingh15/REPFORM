import { memo, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Check, ChevronDown, ChevronUp, Info, Link2, MoreVertical, Pause, Play, Plus, Repeat, SkipForward, StickyNote, Timer, Trash2, Gauge, Unlink } from 'lucide-react';
import { Button, Confirm, Empty, IconButton, Sheet, toast, inputCls } from '../components/ui';
import { ExercisePicker } from '../components/ExercisePicker';
import { NumInput, columnsFor, fromCol, toCol } from '../components/SetInputs';
import { elapsedSec, lastPerformance, makeWorkoutExercise, remainingMs, useWorkout } from '../store/workout';
import type { SetType, WorkoutExercise, WorkoutSet } from '../db/types';
import { useNow, useSettings } from '../hooks';
import { fmtDuration, fmtNum } from '../lib/units';
import { uid } from '../lib/id';
import { unlockAudio } from '../platform/native';

const TYPE_ORDER: SetType[] = ['normal', 'warmup', 'drop', 'failure', 'backoff'];
const TYPE_LABEL: Record<SetType, string> = { normal: '', warmup: 'W', drop: 'D', failure: 'F', backoff: 'B' };
const TYPE_NAME: Record<SetType, string> = { normal: 'Normal', warmup: 'Warm-up', drop: 'Drop set', failure: 'Failure', backoff: 'Back-off' };

export default function WorkoutPage() {
  const draft = useWorkout((s) => s.draft);
  const loaded = useWorkout((s) => s.loaded);
  const st = useWorkout.getState;
  const nav = useNavigate();
  const [picker, setPicker] = useState<null | { replace?: string }>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [rename, setRename] = useState(false);
  const [notes, setNotes] = useState(false);

  if (!loaded) return <div className="p-8 text-center text-muted">Restoring workout…</div>;
  if (!draft) return (
    <main className="mx-auto max-w-3xl px-4 pt-16 pb-nav">
      <Empty title="No active workout" body="Start an empty workout or pick a routine." action={<Button variant="primary" onClick={() => nav('/start')}>Start workout</Button>} />
    </main>
  );

  const exs = draft.workout.exercises;
  const doneSets = exs.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
  const incomplete = exs.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0);

  const addExercises = async (ids: string[]) => {
    const built = (await Promise.all(ids.map((id) => makeWorkoutExercise(id)))).filter((x): x is WorkoutExercise => !!x);
    if (picker?.replace) {
      const target = picker.replace;
      await st().mutate((d) => {
        const i = d.workout.exercises.findIndex((e) => e.uid === target);
        if (i < 0 || !built[0]) return;
        const old = d.workout.exercises[i];
        // keep set structure but clear logged values that belonged to the old movement
        d.workout.exercises[i] = { ...built[0], groupId: old.groupId, groupType: old.groupType, restSec: old.restSec, targets: old.targets, sets: old.sets.map((s) => ({ ...s, done: false, weight: undefined, reps: undefined, duration: undefined, distance: undefined, completedAt: undefined })) };
      });
    } else await st().mutate((d) => { d.workout.exercises.push(...built); });
  };

  const finish = async () => {
    const w = await st().finish();
    if (w) nav(`/workout/${w.id}?new=1`, { replace: true });
  };

  return (
    <div onPointerDown={unlockAudio}>
      <WorkoutHeader onFinish={() => (doneSets ? setConfirmFinish(true) : toast('Complete at least one set, or discard the workout.'))} onRename={() => setRename(true)} />
      <RestTimerBar />
      <main className="mx-auto max-w-3xl px-3 pt-3 pb-nav">
        {exs.length === 0 && <Empty title="Add your first exercise" body="Search 300+ exercises or create your own." />}
        <div className="space-y-3">
          {exs.map((e, i) => <ExerciseCard key={e.uid} ex={e} index={i} count={exs.length} next={exs[i + 1]} onReplace={() => setPicker({ replace: e.uid })} />)}
        </div>
        <div className="mt-4 grid gap-2">
          <Button variant="primary" size="lg" onClick={() => setPicker({})}><Plus size={20} />Add exercise</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => setNotes(true)}><StickyNote size={18} />Notes</Button>
            <Button variant="danger" onClick={() => setConfirmDiscard(true)}><Trash2 size={18} />Discard</Button>
          </div>
        </div>
      </main>
      <ExercisePicker open={!!picker} multi={!picker?.replace} title={picker?.replace ? 'Replace exercise' : 'Add exercises'} onClose={() => setPicker(null)} onPick={addExercises} />
      <Confirm open={confirmFinish} onClose={() => setConfirmFinish(false)} title="Finish workout?" confirmLabel="Finish" onConfirm={finish}
        body={incomplete ? `${incomplete} incomplete set(s) will not be saved or counted.` : `${doneSets} completed set(s) will be saved.`} />
      <Confirm open={confirmDiscard} onClose={() => setConfirmDiscard(false)} danger title="Discard workout?" confirmLabel="Discard" onConfirm={async () => { await st().discard(); nav('/'); }}
        body="All sets logged in this session will be permanently deleted." />
      <RenameSheet open={rename} onClose={() => setRename(false)} />
      <NotesSheet open={notes} onClose={() => setNotes(false)} />
    </div>
  );
}

function WorkoutHeader({ onFinish, onRename }: { onFinish: () => void; onRename: () => void }) {
  const draft = useWorkout((s) => s.draft)!;
  const finishing = useWorkout((s) => s.finishing);
  const now = useNow(1000);
  const nav = useNavigate();
  return (
    <header className="safe-top sticky top-0 z-20 border-b border-line/60 bg-bg/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-2">
        <IconButton label="Minimize" onClick={() => nav(-1)}><ChevronDown size={24} /></IconButton>
        <button type="button" onClick={onRename} className="min-w-0 flex-1 text-left">
          <div className="truncate text-[15px] font-bold">{draft.workout.name}</div>
          <div className="tnum text-xs text-muted">{fmtDuration(elapsedSec(draft, now))}{draft.pausedAt ? ' · Paused' : ''}</div>
        </button>
        <IconButton label={draft.pausedAt ? 'Resume workout' : 'Pause workout'} onClick={() => void useWorkout.getState().togglePause()}>{draft.pausedAt ? <Play size={20} /> : <Pause size={20} />}</IconButton>
        <Button variant="primary" size="sm" disabled={finishing} onClick={onFinish}>Finish</Button>
      </div>
    </header>
  );
}

function RestTimerBar() {
  const timer = useWorkout((s) => s.draft?.timer ?? null);
  const now = useNow(250, !!timer);
  const st = useWorkout.getState;
  if (!timer) return null;
  const rem = remainingMs(timer, now);
  const paused = timer.pausedRemainingMs != null;
  const pct = timer.durationSec ? Math.min(100, (rem / 1000 / timer.durationSec) * 100) : 0;
  return (
    <div className="sticky top-[calc(56px+env(safe-area-inset-top))] z-10 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2">
        <Timer size={18} className="text-accent" />
        <div className="tnum w-16 text-xl font-bold" aria-live="polite">{fmtDuration(Math.ceil(rem / 1000))}</div>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevated"><div className="h-full bg-accent transition-[width]" style={{ width: `${pct}%` }} /></div>
        <Button size="sm" onClick={() => void st().adjustTimer(-15)} aria-label="Subtract 15 seconds">−15</Button>
        <Button size="sm" onClick={() => void st().adjustTimer(15)} aria-label="Add 15 seconds">+15</Button>
        <IconButton label={paused ? 'Resume timer' : 'Pause timer'} onClick={() => void (paused ? st().resumeTimer() : st().pauseTimer())}>{paused ? <Play size={18} /> : <Pause size={18} />}</IconButton>
        <IconButton label="Skip rest" onClick={() => void st().skipTimer()}><SkipForward size={18} /></IconButton>
      </div>
    </div>
  );
}

const ExerciseCard = memo(function ExerciseCard({ ex, index, count, next, onReplace }: { ex: WorkoutExercise; index: number; count: number; next?: WorkoutExercise; onReplace: () => void }) {
  const s = useSettings();
  const st = useWorkout.getState;
  const workoutId = useWorkout((x) => x.draft?.workout.id);
  const [prev, setPrev] = useState<WorkoutExercise | null>(null);
  const [menu, setMenu] = useState(false);
  const [restEdit, setRestEdit] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [typeFor, setTypeFor] = useState<string | null>(null);
  useEffect(() => { let alive = true; void lastPerformance(ex.exerciseId, workoutId).then((p) => alive && setPrev(p)); return () => { alive = false; }; }, [ex.exerciseId, workoutId]);
  const cols = columnsFor(ex.tracking, s.unit, s.distanceUnit);
  const upd = (fn: (e: WorkoutExercise) => void) => st().mutate((d) => { const e = d.workout.exercises.find((x) => x.uid === ex.uid); if (e) fn(e); });
  const updSet = (id: string, patch: Partial<WorkoutSet>) => upd((e) => { const x = e.sets.find((y) => y.id === id); if (x) Object.assign(x, patch); });
  let normalIdx = 0;
  const gridStyle = { gridTemplateColumns: `40px minmax(0,1fr) ${cols.map(() => 'minmax(0,1.1fr)').join(' ')}${ex.effort ? ' minmax(0,0.8fr)' : ''} 48px` };
  const prevLabel = (i: number) => {
    const p = prev?.sets[i];
    if (!p) return '–';
    return cols.map((c) => { const v = toCol(c, p, ex.tracking, s.unit, s.distanceUnit); return v == null ? '–' : fmtNum(v); }).join(' × ');
  };
  const grouped = !!ex.groupId;
  return (
    <section className={`rounded-2xl border bg-surface ${grouped ? 'border-accent/40' : 'border-line'}`} aria-label={ex.name}>
      {grouped && <div className="rounded-t-2xl bg-accent/10 px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">{ex.groupType === 'circuit' ? 'Circuit' : 'Superset'}</div>}
      <div className="flex items-center gap-1 pl-4 pr-1 pt-2">
        <Link to={`/exercises/${ex.exerciseId}`} className="min-w-0 flex-1 py-1">
          <div className="truncate text-[16px] font-semibold text-accent">{ex.name}</div>
          <div className="text-xs text-muted">Rest {fmtDuration(ex.restSec)}</div>
        </Link>
        <IconButton label="Exercise options" onClick={() => setMenu(true)}><MoreVertical size={20} /></IconButton>
      </div>
      {ex.notes && <p className="mx-4 mt-1 rounded-lg bg-elevated px-3 py-2 text-sm text-muted">{ex.notes}</p>}
      <div className="px-2 pb-2 pt-1">
        <div className={`grid items-center gap-1.5 px-1 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted`} style={gridStyle}>
          <div className="text-center">Set</div><div className="text-center">Previous</div>
          {cols.map((c) => <div key={c.key} className="text-center">{c.label}</div>)}
          {ex.effort && <div className="text-center">RPE</div>}
          <div className="text-center"><Check size={14} className="inline" /></div>
        </div>
        {ex.sets.map((set, i) => {
          const label = set.type === 'normal' ? String(++normalIdx) : TYPE_LABEL[set.type];
          const tgt = ex.targets?.[i];
          return (
            <div key={set.id} className={`grid items-center gap-1.5 rounded-lg px-1 py-1 ${set.done ? 'bg-accent/10' : ''}`} style={gridStyle}>
              <button type="button" onClick={() => setTypeFor(set.id)} aria-label={`Set ${i + 1} type: ${TYPE_NAME[set.type]}`} className={`h-11 rounded-lg text-[15px] font-bold ${set.type === 'warmup' ? 'text-amber-400' : set.type === 'drop' ? 'text-sky-400' : set.type === 'failure' ? 'text-danger' : set.type === 'backoff' ? 'text-violet-400' : 'text-text'}`}>{label}</button>
              <button type="button" aria-label="Copy previous values" className="tnum h-11 truncate text-center text-[13px] text-muted" onClick={() => { const p = prev?.sets[i]; if (p) void updSet(set.id, { weight: p.weight, reps: p.reps, duration: p.duration, distance: p.distance }); }}>{prevLabel(i)}</button>
              {cols.map((c) => (
                <NumInput key={c.key} label={`Set ${i + 1} ${c.label}`} decimal={c.decimal}
                  value={toCol(c, set, ex.tracking, s.unit, s.distanceUnit)}
                  placeholder={c.key === 'reps' && tgt?.repsLo != null ? (tgt.repsLo === tgt.repsHi ? String(tgt.repsLo) : `${tgt.repsLo}-${tgt.repsHi}`) : c.key === 'duration' && tgt?.duration ? String(tgt.duration) : c.key === 'weight' && tgt?.weight != null ? String(toCol(c, { weight: tgt.weight }, ex.tracking, s.unit, s.distanceUnit)) : prev?.sets[i] ? String(toCol(c, prev.sets[i], ex.tracking, s.unit, s.distanceUnit) ?? '') : ''}
                  onCommit={(n) => void updSet(set.id, { [c.key]: fromCol(c, n, ex.tracking, s.unit, s.distanceUnit) })} />
              ))}
              {ex.effort && <NumInput label={`Set ${i + 1} RPE`} decimal value={set.rpe} placeholder={tgt?.rpe ? String(tgt.rpe) : ''} onCommit={(n) => void updSet(set.id, { rpe: n != null ? Math.min(10, n) : undefined })} />}
              <button type="button" aria-label={set.done ? `Undo set ${i + 1}` : `Complete set ${i + 1}`} aria-pressed={set.done} onClick={() => void st().toggleSet(ex.uid, set.id)}
                className={`flex h-11 w-12 items-center justify-center rounded-lg transition active:scale-90 ${set.done ? 'bg-accent text-accent-ink' : 'bg-elevated text-muted'}`}><Check size={22} strokeWidth={3} /></button>
            </div>
          );
        })}
        <div className="mt-1 flex gap-2 px-1">
          <Button size="sm" className="flex-1" onClick={() => void upd((e) => { const last = e.sets[e.sets.length - 1]; e.sets.push({ id: uid(), type: last?.type === 'warmup' ? 'normal' : last?.type ?? 'normal', weight: last?.weight, done: false }); })}><Plus size={16} />Add set</Button>
          {ex.sets.length > 0 && <Button size="sm" variant="ghost" aria-label="Remove last set" onClick={() => void upd((e) => { e.sets.pop(); })}>Remove set</Button>}
        </div>
      </div>

      <Sheet open={menu} onClose={() => setMenu(false)} title={ex.name}>
        <div className="grid gap-1">
          <MenuItem icon={<Info size={18} />} label="Exercise details & history" to={`/exercises/${ex.exerciseId}`} />
          <MenuItem icon={<Repeat size={18} />} label="Replace exercise" onClick={() => { setMenu(false); onReplace(); }} />
          <MenuItem icon={<Timer size={18} />} label={`Rest timer (${fmtDuration(ex.restSec)})`} onClick={() => { setMenu(false); setRestEdit(true); }} />
          <MenuItem icon={<Gauge size={18} />} label={ex.effort ? 'Hide RPE' : 'Track RPE'} onClick={() => { void upd((e) => { e.effort = !e.effort; }); setMenu(false); }} />
          <MenuItem icon={<StickyNote size={18} />} label="Notes" onClick={() => { const n = prompt('Exercise notes', ex.notes ?? ''); if (n != null) void upd((e) => { e.notes = n.slice(0, 500) || undefined; }); setMenu(false); }} />
          {next && !ex.groupId && <MenuItem icon={<Link2 size={18} />} label={`Superset with ${next.name}`} onClick={() => { const g = next.groupId ?? uid(); void st().mutate((d) => { const a = d.workout.exercises[index], b = d.workout.exercises[index + 1]; a.groupId = g; b.groupId = g; a.groupType = b.groupType = 'superset'; }); setMenu(false); }} />}
          {ex.groupId && <MenuItem icon={<Unlink size={18} />} label="Remove from superset" onClick={() => { void st().mutate((d) => { const g = ex.groupId; d.workout.exercises[index].groupId = undefined; const rest = d.workout.exercises.filter((x) => x.groupId === g); if (rest.length === 1) rest[0].groupId = undefined; }); setMenu(false); }} />}
          {index > 0 && <MenuItem icon={<ChevronUp size={18} />} label="Move up" onClick={() => { void st().mutate((d) => { const a = d.workout.exercises; [a[index - 1], a[index]] = [a[index], a[index - 1]]; }); setMenu(false); }} />}
          {index < count - 1 && <MenuItem icon={<ChevronDown size={18} />} label="Move down" onClick={() => { void st().mutate((d) => { const a = d.workout.exercises; [a[index + 1], a[index]] = [a[index], a[index + 1]]; }); setMenu(false); }} />}
          <MenuItem icon={<Trash2 size={18} />} label="Remove exercise" danger onClick={() => { setMenu(false); setConfirmRemove(true); }} />
        </div>
      </Sheet>
      <Sheet open={!!typeFor} onClose={() => setTypeFor(null)} title="Set type">
        <div className="grid gap-1">{TYPE_ORDER.map((t) => <MenuItem key={t} icon={<span className="w-5 text-center font-bold">{TYPE_LABEL[t] || '#'}</span>} label={TYPE_NAME[t]} onClick={() => { if (typeFor) void updSet(typeFor, { type: t }); setTypeFor(null); }} />)}</div>
        <p className="mt-3 text-xs text-muted">Warm-up sets are excluded from volume and personal records.</p>
      </Sheet>
      <RestEditor open={restEdit} value={ex.restSec} onClose={() => setRestEdit(false)} onSave={(v) => void upd((e) => { e.restSec = v; })} />
      <Confirm open={confirmRemove} onClose={() => setConfirmRemove(false)} danger title={`Remove ${ex.name}?`} confirmLabel="Remove" body="Logged sets for this exercise will be deleted from this workout." onConfirm={() => void st().mutate((d) => { d.workout.exercises.splice(index, 1); })} />
    </section>
  );
});

export function MenuItem({ icon, label, onClick, to, danger }: { icon: React.ReactNode; label: string; onClick?: () => void; to?: string; danger?: boolean }) {
  const cls = `flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] hover:bg-elevated ${danger ? 'text-danger' : ''}`;
  return to ? <Link to={to} className={cls}>{icon}{label}</Link> : <button type="button" className={cls} onClick={onClick}>{icon}{label}</button>;
}

export function RestEditor({ open, value, onClose, onSave }: { open: boolean; value: number; onClose: () => void; onSave: (v: number) => void }) {
  const opts = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
  return (
    <Sheet open={open} onClose={onClose} title="Rest timer">
      <div className="grid grid-cols-4 gap-2">{opts.map((o) => <Button key={o} variant={o === value ? 'primary' : 'secondary'} onClick={() => { onSave(o); onClose(); }}>{o ? fmtDuration(o) : 'Off'}</Button>)}</div>
    </Sheet>
  );
}

function RenameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const name = useWorkout((s) => s.draft?.workout.name ?? '');
  const [v, setV] = useState(name);
  useEffect(() => setV(name), [name, open]);
  return (
    <Sheet open={open} onClose={onClose} title="Workout name" footer={<Button variant="primary" className="w-full" onClick={() => { void useWorkout.getState().mutate((d) => { d.workout.name = v.trim().slice(0, 80) || d.workout.name; }); onClose(); }}>Save</Button>}>
      <input className={inputCls} value={v} onChange={(e) => setV(e.target.value)} maxLength={80} autoFocus />
    </Sheet>
  );
}

function NotesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const notes = useWorkout((s) => s.draft?.workout.notes ?? '');
  const [v, setV] = useState(notes);
  useEffect(() => setV(notes), [notes, open]);
  const save = useMemo(() => () => { void useWorkout.getState().mutate((d) => { d.workout.notes = v.slice(0, 2000) || undefined; }); onClose(); }, [v, onClose]);
  return (
    <Sheet open={open} onClose={onClose} title="Workout notes" footer={<Button variant="primary" className="w-full" onClick={save}>Save</Button>}>
      <textarea className={`${inputCls} h-40 py-2`} value={v} onChange={(e) => setV(e.target.value)} maxLength={2000} placeholder="How did it feel? Anything to remember next time?" />
    </Sheet>
  );
}
