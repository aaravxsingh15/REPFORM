import { useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, LayoutList, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { db } from '../db/db';
import { Button, Card, Empty, Header, Page, Section } from '../components/ui';
import { makeWorkoutExercise, useWorkout } from '../store/workout';
import type { Workout, WorkoutExercise } from '../db/types';
import { useEffect } from 'react';

export default function Start() {
  const nav = useNavigate();
  const draft = useWorkout((s) => s.draft);
  const start = useWorkout((s) => s.start);
  useEffect(() => { if (draft) nav('/workout', { replace: true }); }, [draft, nav]);
  const routines = useLiveQuery(() => db.routines.orderBy('order').filter((r) => !r.archived).toArray(), [], []);
  const recent = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().limit(5).toArray(), [], []);
  const go = async (opts: Parameters<typeof start>[0]) => { await start(opts); nav('/workout', { replace: true }); };
  const repeat = async (w: Workout) => {
    const exs = (await Promise.all(w.exercises.map((e) => makeWorkoutExercise(e.exerciseId, e.sets.map((s) => ({ type: s.type, weight: s.weight, repsLo: s.reps, repsHi: s.reps, duration: s.duration, distance: s.distance })), e.restSec, { groupId: e.groupId, groupType: e.groupType, notes: e.notes })))).filter((x): x is WorkoutExercise => !!x);
    await go({ name: w.name, exercises: exs });
  };
  return (
    <>
      <Header title="Start workout" back />
      <Page>
        <Button variant="primary" size="lg" className="mb-6 w-full" onClick={() => void go({})}><Plus size={22} />Empty workout</Button>
        <Section title="From a routine" action={<button className="text-sm text-accent" onClick={() => nav('/routines/new')}>New routine</button>}>
          {routines.length ? (
            <Card className="divide-y divide-line">
              {routines.slice(0, 30).map((r) => (
                <button key={r.id} type="button" disabled={!r.exercises.length} onClick={() => void go({ routine: r })} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left disabled:opacity-50">
                  <div className="min-w-0 flex-1"><div className="truncate font-medium">{r.name}</div><div className="truncate text-xs text-muted">{r.exercises.length ? `${r.exercises.length} exercises` : 'Empty — add exercises first'}</div></div>
                  <ChevronRight size={18} className="text-muted" />
                </button>
              ))}
            </Card>
          ) : <Empty title="No routines yet" body="Create a routine, import a program, or use the plan builder." action={<div className="flex gap-2"><Button onClick={() => nav('/programs')}><LayoutList size={18} />Programs</Button><Button onClick={() => nav('/builder')}><Sparkles size={18} />Builder</Button></div>} />}
        </Section>
        {recent.length > 0 && (
          <Section title="Repeat a previous workout">
            <Card className="divide-y divide-line">
              {recent.map((w) => (
                <button key={w.id} type="button" onClick={() => void repeat(w)} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left">
                  <RotateCcw size={18} className="text-muted" />
                  <div className="min-w-0 flex-1"><div className="truncate font-medium">{w.name}</div><div className="truncate text-xs text-muted">{new Date(w.startedAt).toLocaleDateString()} · {w.exercises.length} exercises</div></div>
                </button>
              ))}
            </Card>
          </Section>
        )}
      </Page>
    </>
  );
}
