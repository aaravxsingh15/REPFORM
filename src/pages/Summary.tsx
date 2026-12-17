import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Download, Home as HomeIcon, Pencil, Save, Trash2, Trophy, X } from 'lucide-react';
import { db, markDeleted } from '../db/db';
import type { Workout } from '../db/types';
import { Button, Card, Confirm, Empty, Header, Page, Section, Stat, toast, inputCls } from '../components/ui';
import { NumInput, columnsFor, fromCol, toCol } from '../components/SetInputs';
import { useSettings } from '../hooks';
import { workoutStats } from '../lib/calc';
import { detectPRs, RECORD_LABEL } from '../lib/records';
import { fmtDuration, fmtDurationLong, fmtNum, toDisplay } from '../lib/units';
import { createRoutine, routineFromWorkout } from '../lib/routines';
import { download } from '../lib/backup';

export default function Summary() {
  const { id = '' } = useParams();
  const [sp] = useSearchParams();
  const isNew = sp.get('new') === '1';
  const nav = useNavigate();
  const s = useSettings();
  const w = useLiveQuery(() => db.workouts.get(id), [id], null);
  const all = useLiveQuery(() => db.workouts.toArray(), [], []);
  const [edit, setEdit] = useState<Workout | null>(null);
  const [del, setDel] = useState(false);

  const prs = useMemo(() => (w ? detectPRs(w, all) : []), [w, all]);
  const prev = useMemo(() => {
    if (!w) return null;
    return all.filter((x) => x.id !== w.id && x.startedAt < w.startedAt && (w.routineId ? x.routineId === w.routineId : x.name === w.name)).sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
  }, [w, all]);

  if (w === null) return <div className="p-8 text-center text-muted">Loading…</div>;
  if (!w) return (<><Header title="Workout" back /><Page><Empty title="Workout not found" body="It may have been deleted." /></Page></>);

  const st = workoutStats(w);
  const pst = prev ? workoutStats(prev) : null;
  const diff = (a: number, b?: number) => (b == null ? '' : a === b ? '±0' : a > b ? `+${fmtNum(a - b, 1)}` : `−${fmtNum(b - a, 1)}`);
  const vol = (v: number) => fmtNum(toDisplay(v, s.unit) ?? 0, 0);

  const saveEdit = async () => {
    if (!edit) return;
    const cleaned = { ...edit, exercises: edit.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) })).filter((e) => e.sets.length), updatedAt: Date.now() };
    await db.workouts.put(cleaned);
    setEdit(null);
    toast('Workout updated. Records recalculated.');
  };
  const view = edit ?? w;

  return (
    <>
      <Header title={isNew ? 'Workout complete' : w.name} back={isNew ? '/' : true}
        right={!edit ? <Button size="sm" variant="ghost" onClick={() => setEdit(structuredClone(w))}><Pencil size={16} />Edit</Button>
          : <><Button size="sm" variant="ghost" onClick={() => setEdit(null)}><X size={16} /></Button><Button size="sm" variant="primary" onClick={saveEdit}><Check size={16} />Save</Button></>} />
      <Page>
        {isNew && <div className="mb-4 rounded-2xl border border-accent/30 bg-accent/10 p-4"><div className="text-lg font-bold">Nice work.</div><div className="text-sm text-muted">Saved on this device{prs.length ? ` with ${prs.length} new record${prs.length > 1 ? 's' : ''}` : ''}.</div></div>}
        {edit ? <input className={`${inputCls} mb-2 text-lg font-bold`} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value.slice(0, 80) })} aria-label="Workout name" /> : <h2 className="text-xl font-bold">{w.name}</h2>}
        <div className="mb-4 text-sm text-muted">{new Date(w.startedAt).toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</div>

        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Duration" value={fmtDuration(w.durationSec)} sub={pst && prev ? `prev ${fmtDuration(prev.durationSec)}` : undefined} />
          <Stat label="Exercises" value={st.exercises} />
          <Stat label="Working sets" value={st.sets} sub={pst ? diff(st.sets, pst.sets) + ' vs last' : undefined} />
          <Stat label="Total reps" value={st.reps} sub={pst ? diff(st.reps, pst.reps) + ' vs last' : undefined} />
          <Stat label={`Volume (${s.unit})`} value={vol(st.volume)} sub={pst ? `${diff(toDisplay(st.volume, s.unit) ?? 0, toDisplay(pst.volume, s.unit))} vs last` : undefined} />
          <Stat label="Records" value={prs.length} />
        </div>
        <p className="-mt-4 mb-6 text-xs text-muted">Volume = weight × reps for completed, non-warm-up sets with external load. Bodyweight and assistance are not included.</p>

        {prs.length > 0 && (
          <Section title="Personal records">
            <Card className="divide-y divide-line">
              {prs.map((p, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <Trophy size={18} className="text-accent" />
                  <div className="min-w-0 flex-1"><div className="truncate font-medium">{p.name}</div><div className="text-xs text-muted">{RECORD_LABEL[p.kind]}</div></div>
                  <div className="tnum text-right text-sm font-semibold">{fmtRecord(p.kind, p.value, s.unit)}{p.previous != null && <div className="text-xs font-normal text-muted">was {fmtRecord(p.kind, p.previous, s.unit)}</div>}</div>
                </div>
              ))}
            </Card>
          </Section>
        )}

        <Section title="Exercises">
          <div className="space-y-2">
            {view.exercises.map((e, ei) => {
              const cols = columnsFor(e.tracking, s.unit, s.distanceUnit);
              return (
                <Card key={e.uid} className="p-3">
                  <Link to={`/exercises/${e.exerciseId}`} className="font-semibold text-accent">{e.name}</Link>
                  <div className="mt-1 space-y-1">
                    {e.sets.map((x, si) => edit ? (
                      <div key={x.id} className="grid items-center gap-1.5" style={{ gridTemplateColumns: `32px ${cols.map(() => '1fr').join(' ')} 44px` }}>
                        <span className="text-center text-sm text-muted">{x.type === 'warmup' ? 'W' : si + 1}</span>
                        {cols.map((c) => <NumInput key={c.key} label={c.label} decimal={c.decimal} value={toCol(c, x, e.tracking, s.unit, s.distanceUnit)} onCommit={(n) => { const nx = structuredClone(edit); (nx.exercises[ei].sets[si] as unknown as Record<string, unknown>)[c.key] = fromCol(c, n, e.tracking, s.unit, s.distanceUnit); setEdit(nx); }} />)}
                        <button type="button" aria-label="Delete set" className="flex h-11 items-center justify-center text-danger" onClick={() => { const nx = structuredClone(edit); nx.exercises[ei].sets.splice(si, 1); setEdit(nx); }}><Trash2 size={18} /></button>
                      </div>
                    ) : (
                      <div key={x.id} className="tnum flex gap-3 text-sm"><span className="w-6 text-muted">{x.type === 'warmup' ? 'W' : x.type === 'drop' ? 'D' : x.type === 'failure' ? 'F' : x.type === 'backoff' ? 'B' : si + 1}</span>
                        <span>{cols.map((c) => { const v = toCol(c, x, e.tracking, s.unit, s.distanceUnit); return v == null ? '–' : `${fmtNum(v)} ${c.label === 'Reps' ? 'reps' : c.label}`; }).join(' × ')}{x.rpe ? ` @ RPE ${x.rpe}` : ''}</span></div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </Section>

        <Section title="Notes">
          {edit ? <textarea className={`${inputCls} h-24 py-2`} value={edit.notes ?? ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value.slice(0, 2000) })} />
            : <p className="text-sm text-muted">{w.notes || 'No notes.'}</p>}
        </Section>

        {!edit && (
          <div className="grid gap-2">
            {isNew && <Button variant="primary" size="lg" onClick={() => nav('/')}><HomeIcon size={18} />Done</Button>}
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={async () => { const r = await createRoutine(w.name, routineFromWorkout(w)); toast('Saved as routine'); nav(`/routines/${r.id}`); }}><Save size={18} />Save as routine</Button>
              <Button onClick={() => void exportImage(w, s.unit, prs.length)}><Download size={18} />Summary image</Button>
            </div>
            <Button variant="danger" onClick={() => setDel(true)}><Trash2 size={18} />Delete workout</Button>
          </div>
        )}
      </Page>
      <Confirm open={del} onClose={() => setDel(false)} danger title="Delete this workout?" confirmLabel="Delete" body="This permanently removes the workout. Personal records will be recalculated from your remaining history."
        onConfirm={async () => { await db.transaction('rw', db.workouts, db.tombstones, async () => { await db.workouts.delete(w.id); await markDeleted('workouts', w.id); }); nav('/history', { replace: true }); }} />
    </>
  );
}

export function fmtRecord(kind: string, v: number, unit: 'kg' | 'lb') {
  if (kind === 'max_reps') return `${v} reps`;
  if (kind === 'longest_duration') return fmtDuration(v);
  if (kind === 'longest_distance') return `${fmtNum(v)} m`;
  return `${fmtNum(toDisplay(v, unit) ?? 0)} ${unit}`;
}

async function exportImage(w: Workout, unit: 'kg' | 'lb', prCount: number) {
  const st = workoutStats(w);
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#080909'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#C4F84C'; g.fillRect(80, 80, 120, 12);
  g.font = '700 44px Inter, system-ui, sans-serif'; g.fillStyle = '#F5F7F6'; g.fillText('REPFORM', 80, 160);
  g.font = '800 72px Inter, system-ui, sans-serif'; g.fillText(w.name.slice(0, 24), 80, 280);
  g.font = '400 36px Inter, system-ui, sans-serif'; g.fillStyle = '#9CA3A0'; g.fillText(new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }), 80, 340);
  const tiles: [string, string][] = [['Duration', fmtDurationLong(w.durationSec)], ['Sets', String(st.sets)], ['Reps', String(st.reps)], [`Volume (${unit})`, fmtNum(toDisplay(st.volume, unit) ?? 0, 0)], ['Exercises', String(st.exercises)], ['Records', String(prCount)]];
  tiles.forEach(([l, v], i) => {
    const x = 80 + (i % 2) * 470, y = 420 + Math.floor(i / 2) * 200;
    g.fillStyle = '#121414'; g.beginPath(); g.roundRect(x, y, 450, 170, 28); g.fill();
    g.fillStyle = '#9CA3A0'; g.font = '400 32px Inter, system-ui, sans-serif'; g.fillText(l, x + 36, y + 60);
    g.fillStyle = '#F5F7F6'; g.font = '800 64px Inter, system-ui, sans-serif'; g.fillText(v, x + 36, y + 135);
  });
  g.font = '500 32px Inter, system-ui, sans-serif'; g.fillStyle = '#F5F7F6';
  w.exercises.slice(0, 5).forEach((e, i) => g.fillText(`${e.sets.length} × ${e.name}`.slice(0, 44), 80, 1080 + i * 46));
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
  download(`repform-${w.localDate}.png`, blob);
}
