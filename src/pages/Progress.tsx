import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Ruler, Trophy } from 'lucide-react';
import { db } from '../db/db';
import { Card, Empty, Field, Header, Page, Section, Segmented, Stat, inputCls } from '../components/ui';
import TrendChart from '../components/TrendChart';
import { useSettings } from '../hooks';
import { inRange, monthly, muscleSets, prTimeline, rangeStart, weekly, type Range } from '../lib/analytics';
import { epley, isWorking, workoutStats } from '../lib/calc';
import { fmtCompact, fmtDurationLong, fmtNum, toDisplay } from '../lib/units';
import { localDate } from '../lib/id';
import { MUSCLE_LABEL } from '../data/exercises';
import { RECORD_LABEL } from '../lib/records';
import { fmtRecord } from './Summary';

const RANGES: { value: Range; label: string }[] = [{ value: '7d', label: '7D' }, { value: '30d', label: '30D' }, { value: '90d', label: '90D' }, { value: '6m', label: '6M' }, { value: '1y', label: '1Y' }, { value: 'all', label: 'All' }, { value: 'custom', label: 'Custom' }];

export default function Progress() {
  const s = useSettings();
  const all = useLiveQuery(() => db.workouts.orderBy('startedAt').toArray(), [], undefined);
  const measurements = useLiveQuery(() => db.measurements.orderBy('takenAt').toArray(), [], []);
  const [range, setRange] = useState<Range>('90d');
  const [from, setFrom] = useState(localDate(Date.now() - 30 * 864e5));
  const [to, setTo] = useState(localDate());
  const [metric, setMetric] = useState<'volume' | 'sessions' | 'sets' | 'minutes'>('volume');
  const [exId, setExId] = useState('');

  const f = range === 'custom' ? from : rangeStart(range);
  const t = range === 'custom' ? to : null;
  const ws = useMemo(() => inRange(all ?? [], f, t), [all, f, t]);
  const totals = useMemo(() => ws.reduce((a, w) => { const st = workoutStats(w); return { sessions: a.sessions + 1, volume: a.volume + st.volume, sets: a.sets + st.sets, reps: a.reps + st.reps, dur: a.dur + w.durationSec }; }, { sessions: 0, volume: 0, sets: 0, reps: 0, dur: 0 }), [ws]);
  const weeks = useMemo(() => weekly(ws).map((w) => ({ ...w, volume: toDisplay(w.volume, s.unit) ?? 0 })), [ws, s.unit]);
  const months = useMemo(() => monthly(ws).map((m) => ({ ...m, volume: toDisplay(m.volume, s.unit) ?? 0 })), [ws, s.unit]);
  const muscles = useMemo(() => muscleSets(ws), [ws]);
  const prs = useMemo(() => prTimeline(all ?? [], ws).slice(0, 20), [all, ws]);
  const exerciseOptions = useMemo(() => { const m = new Map<string, string>(); (all ?? []).forEach((w) => w.exercises.forEach((e) => { if (e.tracking === 'weight_reps') m.set(e.exerciseId, e.name); })); return [...m].sort((a, b) => a[1].localeCompare(b[1])); }, [all]);
  const selEx = exId || exerciseOptions[0]?.[0] || '';
  const exTrend = useMemo(() => ws.filter((w) => w.exercises.some((e) => e.exerciseId === selEx)).map((w) => {
    const sets = w.exercises.filter((e) => e.exerciseId === selEx && e.tracking === 'weight_reps').flatMap((e) => e.sets.filter(isWorking));
    return { date: w.startedAt, e1rm: toDisplay(Math.max(0, ...sets.map((x) => epley(x.weight ?? 0, x.reps ?? 0) ?? 0)), s.unit) ?? 0, top: toDisplay(Math.max(0, ...sets.map((x) => x.weight ?? 0)), s.unit) ?? 0 };
  }).filter((x) => x.top > 0), [ws, selEx, s.unit]);
  const bw = useMemo(() => measurements.filter((m) => m.bodyweightKg != null && (!f || m.localDate >= f) && (!t || m.localDate <= t)).map((m) => ({ date: m.takenAt, bw: toDisplay(m.bodyweightKg, s.unit) ?? 0 })), [measurements, f, t, s.unit]);

  // Consistency calendar: last 18 weeks
  const cal = useMemo(() => {
    const days = new Set((all ?? []).map((w) => w.localDate));
    const end = new Date(); const start = new Date(end); start.setDate(end.getDate() - 7 * 18 + 1);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const cells: { d: string; on: boolean; future: boolean }[] = [];
    for (const d = new Date(start); cells.length < 7 * 18; d.setDate(d.getDate() + 1)) { const k = localDate(d.getTime()); cells.push({ d: k, on: days.has(k), future: d > end }); }
    return cells;
  }, [all]);

  if (!all) return null;
  const metricLabel = { volume: `Volume (${s.unit})`, sessions: 'Sessions', sets: 'Working sets', minutes: 'Minutes' }[metric];

  return (
    <>
      <Header title="Progress" right={<Link to="/measurements" className="flex items-center gap-1 px-3 text-sm text-muted hover:text-text"><Ruler size={16} />Body</Link>} />
      <Page>
        <Segmented className="mb-3" value={range} onChange={setRange} options={RANGES} />
        {range === 'custom' && <div className="mb-3 grid grid-cols-2 gap-2"><Field label="From"><input type="date" className={inputCls} value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="To"><input type="date" className={inputCls} value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field></div>}
        {all.length === 0 ? <Empty icon={<BarChart3 size={32} />} title="No data yet" body="Complete a workout to start seeing trends. Charts only use workouts you have logged." /> : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Sessions" value={totals.sessions} />
              <Stat label="Training time" value={fmtDurationLong(totals.dur)} />
              <Stat label="Working sets" value={totals.sets} />
              <Stat label={`Volume (${s.unit})`} value={fmtNum(toDisplay(totals.volume, s.unit) ?? 0, 0)} />
            </div>

            <Section title="Weekly">
              <Card className="p-3">
                <Segmented className="mb-3" value={metric} onChange={setMetric} options={[{ value: 'volume', label: 'Volume' }, { value: 'sessions', label: 'Sessions' }, { value: 'sets', label: 'Sets' }, { value: 'minutes', label: 'Time' }]} />
                <BarSeries data={weeks} dataKey={metric} label={metricLabel} />
                <p className="mt-2 text-xs text-muted">Weeks start Monday in your local time. Volume = weight × reps on completed non-warm-up sets with external load.</p>
              </Card>
            </Section>

            {months.length > 1 && <Section title="Monthly volume"><Card className="p-3"><BarSeries data={months} dataKey="volume" label={`Volume (${s.unit})`} monthly /></Card></Section>}

            <Section title="Exercise strength">
              <Card className="p-3">
                {exerciseOptions.length ? (
                  <>
                    <select className={`${inputCls} mb-3`} value={selEx} onChange={(e) => setExId(e.target.value)} aria-label="Exercise">{exerciseOptions.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
                    <div className="mb-1 text-xs text-muted">Estimated 1RM ({s.unit}) — Epley formula on sets of 1–12 reps. Estimates, not tested maxes.</div>
                    <TrendChart data={exTrend} dataKey="e1rm" unit={s.unit} />
                    <Link to={`/exercises/${selEx}`} className="mt-2 block text-sm text-accent">Full exercise history</Link>
                  </>
                ) : <p className="text-sm text-muted">Log a weighted exercise to see strength trends.</p>}
              </Card>
            </Section>

            <Section title="Muscle distribution">
              <Card className="p-3">
                {muscles.length ? <div className="space-y-2">{muscles.slice(0, 12).map((m) => (
                  <div key={m.muscle} className="flex items-center gap-2 text-sm"><span className="w-24 shrink-0 truncate">{MUSCLE_LABEL[m.muscle]}</span><div className="h-2 flex-1 rounded-full bg-elevated"><div className="h-full rounded-full bg-accent" style={{ width: `${(m.sets / muscles[0].sets) * 100}%` }} /></div><span className="tnum w-10 text-right text-muted">{m.sets}</span></div>
                ))}</div> : <p className="text-sm text-muted">No working sets in this range.</p>}
                <p className="mt-2 text-xs text-muted">Completed working sets credited to each primary muscle of the exercise.</p>
              </Card>
            </Section>

            <Section title="Consistency (18 weeks)">
              <Card className="p-3">
                <div className="grid grid-flow-col grid-rows-7 gap-1" style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}>
                  {cal.map((c) => <div key={c.d} title={c.d} aria-label={`${c.d}${c.on ? ' trained' : ''}`} className={`aspect-square rounded-[3px] ${c.future ? 'opacity-0' : c.on ? 'bg-accent' : 'bg-elevated'}`} />)}
                </div>
              </Card>
            </Section>

            <Section title="Record timeline">
              {prs.length ? <Card className="divide-y divide-line">{prs.map((p, i) => (
                <Link key={i} to={`/workout/${p.workoutId}`} className="flex items-center gap-3 px-4 py-3"><Trophy size={16} className="shrink-0 text-accent" /><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{p.name}</div><div className="truncate text-xs text-muted">{RECORD_LABEL[p.kind]} · {new Date(p.date).toLocaleDateString()}</div></div><span className="tnum text-sm font-semibold">{fmtRecord(p.kind, p.value, s.unit)}</span></Link>
              ))}</Card> : <p className="text-sm text-muted">No records in this range. Your first session for an exercise sets the baseline.</p>}
            </Section>
          </>
        )}
        <Section title="Bodyweight">
          <Card className="p-3">{bw.length ? <TrendChart data={bw} dataKey="bw" unit={s.unit} /> : <p className="text-sm text-muted">No bodyweight entries in this range. <Link to="/measurements" className="text-accent">Add one</Link>.</p>}</Card>
        </Section>
      </Page>
    </>
  );
}

function BarSeries({ data, dataKey, label, monthly: mo }: { data: Record<string, number>[]; dataKey: string; label: string; monthly?: boolean }) {
  if (!data.length) return <div className="flex h-24 items-center justify-center text-sm text-muted">No data in this range</div>;
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, mo ? { month: 'short' } : { month: 'short', day: 'numeric' })} tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line)" minTickGap={16} />
          <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line)" width={52} allowDecimals={false} tickFormatter={(v) => fmtCompact(Number(v))} />
          <Tooltip cursor={{ fill: 'var(--elevated)' }} contentStyle={{ background: 'var(--elevated)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--text)' }} labelFormatter={(d) => (mo ? new Date(Number(d)).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : `Week of ${new Date(Number(d)).toLocaleDateString()}`)} formatter={(v) => [fmtNum(Number(v), 0), label]} />
          <Bar dataKey={dataKey} fill="var(--accent)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
