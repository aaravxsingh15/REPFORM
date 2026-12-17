import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Star, Trash2 } from 'lucide-react';
import { db, markDeleted } from '../db/db';
import type { Exercise } from '../db/types';
import { Button, Card, Confirm, Empty, Header, IconButton, Page, Section, Segmented, inputCls } from '../components/ui';
import { EQUIPMENT_LABEL, EXERCISE_MAP, MUSCLE_LABEL, PATTERN_LABEL, TRACKING_LABEL } from '../data/exercises';
import { getExercise } from '../lib/exerciseRepo';
import { computeRecords, RECORD_LABEL } from '../lib/records';
import { epley, isWorking } from '../lib/calc';
import { useSettings } from '../hooks';
import { fmtNum, toDisplay } from '../lib/units';
import { fmtRecord } from './Summary';

const TrendChart = lazy(() => import('../components/TrendChart'));

export default function ExerciseDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const s = useSettings();
  const [ex, setEx] = useState<Exercise | null | undefined>(undefined);
  const [tab, setTab] = useState<'about' | 'history' | 'records'>('about');
  const [del, setDel] = useState(false);
  useEffect(() => { void getExercise(id).then((e) => setEx(e ?? null)); }, [id]);
  const meta = useLiveQuery(() => db.exerciseMeta.get(id), [id]);
  const workouts = useLiveQuery(() => db.workouts.orderBy('startedAt').toArray(), [], []);
  const [notes, setNotes] = useState<string | null>(null);

  const mine = useMemo(() => workouts.filter((w) => w.exercises.some((e) => e.exerciseId === id)), [workouts, id]);
  const records = useMemo(() => [...computeRecords(mine).entries()].filter(([k]) => k.startsWith(id + '|')).map(([, v]) => v), [mine, id]);
  const trend = useMemo(() => mine.map((w) => {
    const sets = w.exercises.filter((e) => e.exerciseId === id).flatMap((e) => e.sets.filter(isWorking));
    const best = Math.max(0, ...sets.map((x) => epley(x.weight ?? 0, x.reps ?? 0) ?? 0));
    const top = Math.max(0, ...sets.map((x) => x.weight ?? 0));
    const reps = Math.max(0, ...sets.map((x) => x.reps ?? 0));
    return { date: w.startedAt, e1rm: toDisplay(best, s.unit) ?? 0, top: toDisplay(top, s.unit) ?? 0, reps };
  }), [mine, id, s.unit]);

  if (ex === undefined) return <div className="p-8 text-center text-muted">Loading…</div>;
  if (ex === null) return (<><Header title="Exercise" back /><Page><Empty title="Exercise not found" /></Page></>);
  const toggleFav = () => db.exerciseMeta.put({ id, notes: meta?.notes, favorite: !meta?.favorite, updatedAt: Date.now() });
  const weighted = ex.tracking === 'weight_reps';

  return (
    <>
      <Header title={ex.name} back right={<IconButton label={meta?.favorite ? 'Remove favorite' : 'Add favorite'} onClick={() => void toggleFav()}><Star size={22} className={meta?.favorite ? 'fill-accent text-accent' : ''} /></IconButton>} />
      <Page>
        <div className="mb-4 flex flex-wrap gap-1.5 text-xs">
          {[EQUIPMENT_LABEL[ex.equipment], PATTERN_LABEL[ex.pattern], TRACKING_LABEL[ex.tracking], ex.unilateral ? 'Unilateral' : 'Bilateral'].map((t) => <span key={t} className="rounded-full bg-elevated px-2.5 py-1 text-muted">{t}</span>)}
        </div>
        <Segmented className="mb-4" value={tab} onChange={setTab} options={[{ value: 'about', label: 'About' }, { value: 'history', label: 'History' }, { value: 'records', label: 'Records' }]} />
        {tab === 'about' && (
          <>
            <Section title="Muscles"><p className="text-sm"><span className="font-medium">Primary:</span> {ex.primary.map((m) => MUSCLE_LABEL[m]).join(', ')}{ex.secondary.length > 0 && <><br /><span className="font-medium">Secondary:</span> <span className="text-muted">{ex.secondary.map((m) => MUSCLE_LABEL[m]).join(', ')}</span></>}</p></Section>
            {ex.instructions.length > 0 && <Section title="How to perform"><ol className="list-decimal space-y-1.5 pl-5 text-sm">{ex.instructions.map((x, i) => <li key={i}>{x}</li>)}</ol></Section>}
            {ex.mistakes.length > 0 && <Section title="Common mistakes"><ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">{ex.mistakes.map((x, i) => <li key={i}>{x}</li>)}</ul></Section>}
            {ex.alternatives.length > 0 && <Section title="Alternatives"><div className="flex flex-wrap gap-2">{ex.alternatives.map((a) => <Link key={a} to={`/exercises/${a}`} className="rounded-full border border-line px-3 py-1.5 text-sm">{EXERCISE_MAP.get(a)?.name}</Link>)}</div></Section>}
            <Section title="My notes">
              <textarea className={`${inputCls} h-24 py-2 text-sm`} value={notes ?? meta?.notes ?? ''} onChange={(e) => setNotes(e.target.value.slice(0, 1000))} onBlur={() => { if (notes != null) void db.exerciseMeta.put({ id, favorite: meta?.favorite, notes, updatedAt: Date.now() }); }} placeholder="Seat height, grip, cues…" />
            </Section>
            <p className="text-xs text-muted">Written guidance only; no video or images are shown. Stop if you feel pain and consult a qualified professional.</p>
            {ex.custom && <Button variant="danger" className="mt-4 w-full" onClick={() => setDel(true)}><Trash2 size={18} />Delete custom exercise</Button>}
          </>
        )}
        {tab === 'history' && (mine.length ? (
          <>
            {weighted && trend.length > 0 && <Card className="mb-4 p-3"><div className="mb-2 text-sm font-semibold">Estimated 1RM ({s.unit}) <span className="font-normal text-muted">· Epley, sets of 1–12 reps</span></div><Suspense fallback={<div className="h-48" />}><TrendChart data={trend} dataKey="e1rm" unit={s.unit} /></Suspense></Card>}
            <div className="space-y-2">
              {[...mine].reverse().slice(0, 50).map((w) => (
                <Card key={w.id} className="p-3">
                  <Link to={`/workout/${w.id}`} className="text-sm font-semibold">{new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} · {w.name}</Link>
                  {w.exercises.filter((e) => e.exerciseId === id).flatMap((e) => e.sets).map((x, i) => (
                    <div key={i} className="tnum text-sm text-muted">{x.type === 'warmup' ? 'W' : i + 1}. {x.weight != null ? `${fmtNum(toDisplay(x.weight, s.unit) ?? 0)} ${s.unit} × ` : ''}{x.reps ?? ''}{x.reps != null ? ' reps' : ''}{x.duration != null ? `${x.duration}s` : ''}{x.distance != null ? ` ${fmtNum(x.distance)} m` : ''}</div>
                  ))}
                </Card>
              ))}
            </div>
          </>
        ) : <Empty title="No history yet" body="Sets you complete for this exercise will show here." />)}
        {tab === 'records' && (records.length ? records.map((r) => (
          <Card key={r.tracking} className="mb-3 divide-y divide-line">
            {Object.values(r.records).map((rec) => rec && (
              <div key={rec.kind} className="flex items-center justify-between px-4 py-3"><div><div className="text-sm">{RECORD_LABEL[rec.kind]}</div><div className="text-xs text-muted">{new Date(rec.date).toLocaleDateString()}{rec.reps && rec.weight != null && rec.kind !== 'max_reps' ? ` · ${fmtNum(toDisplay(rec.weight, s.unit) ?? 0)} × ${rec.reps}` : ''}</div></div><div className="tnum font-semibold">{fmtRecord(rec.kind, rec.value, s.unit)}</div></div>
            ))}
            {Object.keys(r.repsAtLoad).length > 0 && (
              <details className="px-4 py-3"><summary className="cursor-pointer text-sm">Best reps at each weight</summary>
                <div className="tnum mt-2 grid grid-cols-2 gap-1 text-sm text-muted">{Object.entries(r.repsAtLoad).sort((a, b) => Number(b[0]) - Number(a[0])).slice(0, 30).map(([l, v]) => <div key={l}>{fmtNum(toDisplay(Number(l), s.unit) ?? 0)} {s.unit}: {v.reps}</div>)}</div>
              </details>
            )}
          </Card>
        )) : <Empty title="No records yet" body="Records are calculated from completed working sets. Warm-ups are excluded." />)}
      </Page>
      <Confirm open={del} onClose={() => setDel(false)} danger title="Delete custom exercise?" confirmLabel="Delete" body="Past workouts keep their copy of this exercise's name." onConfirm={async () => { await db.customExercises.delete(id); await markDeleted('customExercises', id); nav(-1); }} />
    </>
  );
}
