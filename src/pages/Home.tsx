import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Calculator, ChevronRight, Dumbbell, Flame, LayoutList, Play, Ruler, Sparkles, Timer, Trophy, Zap } from 'lucide-react';
import { db } from '../db/db';
import type { Routine } from '../db/types';
import { Button, Card, Empty, Header, Page, Section, Stat } from '../components/ui';
import { useSettings } from '../hooks';
import { useWorkout } from '../store/workout';
import { workoutStats } from '../lib/calc';
import { fmtDurationLong, fmtNum, toDisplay } from '../lib/units';
import { localDate, startOfWeek } from '../lib/id';
import { suggestNextRoutine } from '../lib/routines';
import { detectPRs, RECORD_LABEL, type PREvent } from '../lib/records';

export default function Home() {
  const s = useSettings();
  const nav = useNavigate();
  const draft = useWorkout((x) => x.draft);
  const start = useWorkout((x) => x.start);
  const workouts = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().toArray(), [], undefined);
  const [next, setNext] = useState<Routine | undefined>();
  useEffect(() => { void suggestNextRoutine().then(setNext); }, [workouts?.length]);
  useEffect(() => { if (s.updatedAt === 0 && !s.onboarded) { void db.settings.get('settings').then((x) => { if (!x) nav('/onboarding', { replace: true }); }); } }, [s.updatedAt, s.onboarded, nav]);

  const week = useMemo(() => {
    const sow = startOfWeek();
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(sow); d.setDate(d.getDate() + i); return localDate(d.getTime()); });
    const inWeek = (workouts ?? []).filter((w) => w.localDate >= days[0] && w.localDate <= days[6]);
    const stats = inWeek.reduce((a, w) => { const st = workoutStats(w); return { sessions: a.sessions + 1, duration: a.duration + w.durationSec, volume: a.volume + st.volume, sets: a.sets + st.sets }; }, { sessions: 0, duration: 0, volume: 0, sets: 0 });
    return { days, trained: new Set(inWeek.map((w) => w.localDate)), ...stats };
  }, [workouts]);

  const recentPRs = useMemo(() => {
    if (!workouts?.length) return [] as (PREvent & { date: number })[];
    const out: (PREvent & { date: number })[] = [];
    for (const w of workouts.slice(0, 10)) { for (const p of detectPRs(w, workouts)) if (['max_load', 'e1rm', 'max_reps', 'max_added_load', 'least_assistance'].includes(p.kind)) out.push({ ...p, date: w.startedAt }); if (out.length >= 5) break; }
    return out.slice(0, 5);
  }, [workouts]);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const today = localDate();
  const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <>
      <Header title={<span className="flex items-center gap-2"><Logo />REPFORM</span>} right={<Link to="/history" className="px-3 text-sm text-muted hover:text-text">History</Link>} />
      <Page>
        <div className="mb-4">
          <div className="text-sm text-muted">{greet}{s.displayName ? ',' : ''}</div>
          <div className="text-2xl font-bold tracking-tight">{s.displayName || 'Ready to train?'}</div>
        </div>

        {draft ? (
          <Card className="mb-6 flex items-center gap-3 border-accent/40 p-4">
            <div className="min-w-0 flex-1"><div className="text-xs font-semibold uppercase tracking-wider text-accent">In progress</div><div className="truncate font-semibold">{draft.workout.name}</div></div>
            <Button variant="primary" onClick={() => nav('/workout')}><Play size={18} fill="currentColor" />Resume</Button>
          </Card>
        ) : (
          <div className="mb-6 grid gap-2">
            {next && (
              <Card className="p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted">Suggested next</div>
                <div className="mt-0.5 truncate text-lg font-semibold">{next.name}</div>
                <div className="truncate text-sm text-muted">{next.exercises.length} exercises</div>
                <Button variant="primary" className="mt-3 w-full" onClick={async () => { await start({ routine: next }); nav('/workout'); }}><Play size={18} fill="currentColor" />Start {next.name}</Button>
              </Card>
            )}
            <Button variant={next ? 'secondary' : 'primary'} size="lg" onClick={() => nav('/start')}><Zap size={20} />Start workout</Button>
          </div>
        )}

        <Section title="This week">
          <Card className="p-4">
            <div className="mb-4 grid grid-cols-7 gap-1.5">
              {week.days.map((d, i) => (
                <div key={d} className="flex flex-col items-center gap-1">
                  <span className="text-[11px] text-muted">{dayNames[i]}</span>
                  <span aria-label={`${d}${week.trained.has(d) ? ' trained' : ''}`} className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${week.trained.has(d) ? 'bg-accent text-accent-ink' : d === today ? 'border border-accent text-text' : 'bg-elevated text-muted'}`}>{Number(d.slice(8))}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Sessions" value={week.sessions} />
              <Stat label="Time" value={week.duration ? fmtDurationLong(week.duration) : '0m'} />
              <Stat label={`Volume (${s.unit})`} value={fmtNum(toDisplay(week.volume, s.unit) ?? 0, 0)} />
            </div>
          </Card>
        </Section>

        {!workouts ? null : workouts.length === 0 ? (
          <Section title="Get started">
            <Empty icon={<Dumbbell size={32} />} title="No workouts yet" body="Log your first session, import a proven program, or let the builder create a plan for you."
              action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => nav('/programs')}><LayoutList size={18} />Programs</Button><Button onClick={() => nav('/builder')}><Sparkles size={18} />Build a plan</Button></div>} />
          </Section>
        ) : (
          <>
            {recentPRs.length > 0 && (
              <Section title="Recent records">
                <Card className="divide-y divide-line">
                  {recentPRs.map((p, i) => (
                    <Link key={i} to={`/exercises/${p.exerciseId}`} className="flex items-center gap-3 px-4 py-3">
                      <Trophy size={18} className="shrink-0 text-accent" />
                      <div className="min-w-0 flex-1"><div className="truncate font-medium">{p.name}</div><div className="truncate text-xs text-muted">{RECORD_LABEL[p.kind]} · {new Date(p.date).toLocaleDateString()}</div></div>
                      <div className="tnum text-sm font-semibold">{p.kind === 'max_reps' ? `${p.value} reps` : `${fmtNum(toDisplay(p.value, s.unit) ?? 0)} ${s.unit}`}</div>
                    </Link>
                  ))}
                </Card>
              </Section>
            )}
            <Section title="Recent workouts" action={<Link to="/history" className="text-sm text-accent">See all</Link>}>
              <Card className="divide-y divide-line">
                {workouts.slice(0, 4).map((w) => { const st = workoutStats(w); return (
                  <Link key={w.id} to={`/workout/${w.id}`} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1"><div className="truncate font-medium">{w.name}</div><div className="truncate text-xs text-muted">{new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · {fmtDurationLong(w.durationSec)} · {st.sets} sets</div></div>
                    <ChevronRight size={18} className="text-muted" />
                  </Link>); })}
              </Card>
            </Section>
          </>
        )}

        <Section title="Gym tools">
          <div className="grid grid-cols-4 gap-2">
            {[{ to: '/tools/plates', icon: <Calculator size={20} />, l: 'Plates' }, { to: '/tools/timer', icon: <Timer size={20} />, l: 'Timer' }, { to: '/challenge', icon: <Flame size={20} />, l: 'Challenge' }, { to: '/measurements', icon: <Ruler size={20} />, l: 'Body' }].map((t) => (
              <Link key={t.to} to={t.to} className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface py-3 text-xs font-medium">{t.icon}{t.l}</Link>
            ))}
          </div>
          <Link to="/tools" className="mt-2 block text-center text-sm text-accent">All tools</Link>
        </Section>
      </Page>
    </>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="var(--accent)" />
      <path d="M18 46V18h15c6.5 0 10.5 3.7 10.5 9.2 0 4.1-2.3 7.1-6 8.4L45 46h-8.2l-6.6-9.8H25.4V46H18Zm7.4-16h7c2.4 0 3.8-1.2 3.8-3.2s-1.4-3.2-3.8-3.2h-7V30Z" fill="var(--accent-ink)" />
    </svg>
  );
}
