import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button, Card, Field, Header, Page, Section, Segmented, inputCls } from '../components/ui';
import { NumInput } from '../components/SetInputs';
import { useNow, useSettings } from '../hooks';
import { epley, percentOf, plateCalc } from '../lib/calc';
import { fmtDuration, fmtNum, kgToLb, lbToKg, round } from '../lib/units';
import { saveSettings } from '../db/db';
import { beep, haptic, unlockAudio } from '../platform/native';

const TOOLS = [{ value: 'plates', label: 'Plates' }, { value: '1rm', label: '1RM' }, { value: 'percent', label: '%' }, { value: 'convert', label: 'kg/lb' }, { value: 'volume', label: 'Volume' }, { value: 'stopwatch', label: 'Stopwatch' }, { value: 'timer', label: 'Timer' }, { value: 'interval', label: 'Interval' }];

export default function Tools() {
  const { tool = 'plates' } = useParams();
  const nav = useNavigate();
  return (
    <>
      <Header title="Gym tools" back />
      <Page>
        <Segmented className="mb-4" value={tool} onChange={(v) => nav(`/tools/${v}`, { replace: true })} options={TOOLS} />
        {tool === 'plates' && <Plates />}
        {tool === '1rm' && <OneRm />}
        {tool === 'percent' && <Percent />}
        {tool === 'convert' && <Convert />}
        {tool === 'volume' && <Volume />}
        {tool === 'stopwatch' && <Stopwatch />}
        {tool === 'timer' && <CountdownTool />}
        {tool === 'interval' && <IntervalTool />}
      </Page>
    </>
  );
}

const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];
const LB_PLATES = [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25];
const PLATE_COLOR: Record<string, string> = { 25: 'bg-red-500', 20: 'bg-blue-500', 15: 'bg-yellow-400', 10: 'bg-green-500', 45: 'bg-blue-500', 35: 'bg-yellow-400', 55: 'bg-red-500' };

function Plates() {
  const s = useSettings();
  const [unit, setUnit] = useState<'kg' | 'lb'>(s.unit);
  const [target, setTarget] = useState<number | undefined>(unit === 'kg' ? 100 : 225);
  const [bar, setBar] = useState<number | undefined>(unit === 'kg' ? s.barKg : 45);
  const inv = unit === 'kg' ? s.plateInventoryKg : s.plateInventoryLb;
  const all = unit === 'kg' ? KG_PLATES : LB_PLATES;
  const res = useMemo(() => (target != null && bar != null ? plateCalc(target, bar, inv.map((size) => ({ size }))) : null), [target, bar, inv]);
  const toggle = (p: number) => void saveSettings(unit === 'kg' ? { plateInventoryKg: inv.includes(p) ? inv.filter((x) => x !== p) : [...inv, p].sort((a, b) => b - a) } : { plateInventoryLb: inv.includes(p) ? inv.filter((x) => x !== p) : [...inv, p].sort((a, b) => b - a) });
  const Stack = ({ plates }: { plates: number[] }) => (
    <div className="flex h-28 items-center gap-1 overflow-x-auto py-2">
      <div className="h-3 w-10 shrink-0 rounded-l bg-muted/60" />
      {plates.map((p, i) => <div key={i} className={`flex shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-black ${PLATE_COLOR[p] ?? 'bg-zinc-300'}`} style={{ height: `${Math.max(36, Math.min(100, p * (unit === 'kg' ? 4 : 1.8)))}px`, width: 22 }}>{p}</div>)}
    </div>
  );
  return (
    <>
      <Segmented className="mb-3" value={unit} onChange={(u) => { setUnit(u); setTarget(u === 'kg' ? 100 : 225); setBar(u === 'kg' ? s.barKg : 45); }} options={[{ value: 'kg', label: 'Metric (kg)' }, { value: 'lb', label: 'Imperial (lb)' }]} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Target (${unit})`}><NumInput label="Target weight" decimal value={target} onCommit={setTarget} /></Field>
        <Field label={`Bar (${unit})`}><NumInput label="Bar weight" decimal value={bar} onCommit={(n) => { setBar(n); if (unit === 'kg' && n != null) void saveSettings({ barKg: n }); }} /></Field>
      </div>
      <Card className="mt-4 p-4">
        {!res ? <p className="text-sm text-muted">Enter a target and bar weight.</p> : res.exact ? (
          <><div className="text-sm text-muted">Per side</div><div className="tnum text-xl font-bold">{res.perSide.length ? res.perSide.join(' + ') : 'Empty bar'}</div><Stack plates={res.perSide} /></>
        ) : (
          <>
            <div className="font-semibold text-danger">{res.error ?? `${fmtNum(target!)} ${unit} can't be loaded exactly with your plates.`}</div>
            {res.below && res.below.total >= (bar ?? 0) && <div className="mt-3"><div className="text-sm text-muted">Nearest below: <b className="text-text">{fmtNum(res.below.total)} {unit}</b></div><div className="tnum">{res.below.perSide.join(' + ') || 'Empty bar'} per side</div></div>}
            {res.above && <div className="mt-3"><div className="text-sm text-muted">Nearest above: <b className="text-text">{fmtNum(res.above.total)} {unit}</b></div><div className="tnum">{res.above.perSide.join(' + ') || 'Empty bar'} per side</div></div>}
          </>
        )}
      </Card>
      <Section title="Available plates (pairs)">
        <div className="flex flex-wrap gap-2">{all.map((p) => <button key={p} type="button" aria-pressed={inv.includes(p)} onClick={() => toggle(p)} className={`tnum h-11 min-w-14 rounded-xl border px-3 font-semibold ${inv.includes(p) ? 'border-accent bg-accent/15' : 'border-line text-muted'}`}>{p}</button>)}</div>
      </Section>
    </>
  );
}

function OneRm() {
  const s = useSettings();
  const [w, setW] = useState<number | undefined>(100);
  const [r, setR] = useState<number | undefined>(5);
  const e = w != null && r != null ? epley(w, r) : undefined;
  return (
    <>
      <div className="grid grid-cols-2 gap-3"><Field label={`Weight (${s.unit})`}><NumInput label="Weight" decimal value={w} onCommit={setW} /></Field><Field label="Reps"><NumInput label="Reps" decimal={false} value={r} onCommit={setR} /></Field></div>
      <Card className="mt-4 p-4">
        {e ? <><div className="text-sm text-muted">Estimated 1RM (Epley)</div><div className="tnum text-3xl font-bold">{fmtNum(e)} {s.unit}</div>
          <div className="tnum mt-3 grid grid-cols-3 gap-2 text-sm">{[95, 90, 85, 80, 75, 70, 65, 60, 50].map((p) => <div key={p} className="rounded-lg bg-elevated px-2 py-1.5"><span className="text-muted">{p}%</span> {fmtNum(percentOf(e, p), 1)}</div>)}</div></>
          : <p className="text-sm text-muted">Enter a weight and 1–12 reps. Estimates are less reliable above 10 reps and are not calculated above 12.</p>}
        <p className="mt-3 text-xs text-muted">Formula: weight × (1 + reps ÷ 30). A single rep returns the actual weight lifted. This is an estimate, not a recommendation to attempt a maximal lift.</p>
      </Card>
    </>
  );
}

function Percent() {
  const s = useSettings();
  const [max, setMax] = useState<number | undefined>(100);
  const [pct, setPct] = useState<number | undefined>(80);
  return (
    <>
      <div className="grid grid-cols-2 gap-3"><Field label={`Reference max (${s.unit})`}><NumInput label="Reference max" decimal value={max} onCommit={setMax} /></Field><Field label="Percentage"><NumInput label="Percentage" decimal value={pct} onCommit={setPct} /></Field></div>
      <Card className="mt-4 p-4"><div className="text-sm text-muted">Result</div><div className="tnum text-3xl font-bold">{max != null && pct != null ? `${fmtNum(percentOf(max, pct))} ${s.unit}` : '–'}</div></Card>
    </>
  );
}

function Convert() {
  const [kg, setKg] = useState<number | undefined>(100);
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Kilograms"><NumInput label="Kilograms" decimal value={kg != null ? round(kg, 2) : undefined} onCommit={setKg} /></Field>
      <Field label="Pounds"><NumInput label="Pounds" decimal value={kg != null ? round(kgToLb(kg), 2) : undefined} onCommit={(n) => setKg(n != null ? lbToKg(n) : undefined)} /></Field>
      <p className="col-span-2 text-xs text-muted">1 lb = 0.45359237 kg exactly.</p>
    </div>
  );
}

function Volume() {
  const s = useSettings();
  const [rows, setRows] = useState<{ w?: number; r?: number; n?: number }[]>([{ w: 100, r: 5, n: 3 }]);
  const total = rows.reduce((a, x) => a + (x.w ?? 0) * (x.r ?? 0) * (x.n ?? 0), 0);
  return (
    <>
      <div className="mb-1 grid grid-cols-3 gap-2 text-xs text-muted"><span>Weight ({s.unit})</span><span>Reps</span><span>Sets</span></div>
      {rows.map((x, i) => (
        <div key={i} className="mb-2 grid grid-cols-3 gap-2">
          <NumInput label="Weight" decimal value={x.w} onCommit={(n) => setRows(rows.map((y, j) => (j === i ? { ...y, w: n } : y)))} />
          <NumInput label="Reps" decimal={false} value={x.r} onCommit={(n) => setRows(rows.map((y, j) => (j === i ? { ...y, r: n } : y)))} />
          <NumInput label="Sets" decimal={false} value={x.n} onCommit={(n) => setRows(rows.map((y, j) => (j === i ? { ...y, n } : y)))} />
        </div>
      ))}
      <div className="grid grid-cols-2 gap-2"><Button onClick={() => setRows([...rows, {}])}>Add row</Button><Button onClick={() => setRows(rows.slice(0, -1))} disabled={rows.length < 2}>Remove row</Button></div>
      <Card className="mt-4 p-4"><div className="text-sm text-muted">Total volume</div><div className="tnum text-3xl font-bold">{fmtNum(round(total, 2))} {s.unit}</div></Card>
    </>
  );
}

// Timestamp-based timers persisted in localStorage so they survive reloads and backgrounding.
function usePersisted<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => { try { const x = localStorage.getItem(key); return x ? (JSON.parse(x) as T) : init; } catch { return init; } });
  return [v, (n: T) => { setV(n); localStorage.setItem(key, JSON.stringify(n)); }];
}

function Stopwatch() {
  const [st, setSt] = usePersisted<{ start: number | null; acc: number; laps: number[] }>('repform.stopwatch', { start: null, acc: 0, laps: [] });
  const now = useNow(100, st.start != null);
  const ms = st.acc + (st.start != null ? now - st.start : 0);
  const fmt = (m: number) => `${fmtDuration(Math.floor(m / 1000))}.${String(Math.floor((m % 1000) / 100))}`;
  return (
    <Card className="p-6 text-center">
      <div className="tnum text-6xl font-bold">{fmt(ms)}</div>
      <div className="mt-6 grid grid-cols-3 gap-2">
        <Button onClick={() => setSt({ start: null, acc: 0, laps: [] })}><RotateCcw size={18} />Reset</Button>
        <Button variant="primary" onClick={() => setSt(st.start != null ? { ...st, start: null, acc: ms } : { ...st, start: Date.now() })}>{st.start != null ? <><Pause size={18} />Pause</> : <><Play size={18} />Start</>}</Button>
        <Button disabled={st.start == null} onClick={() => setSt({ ...st, laps: [ms, ...st.laps].slice(0, 50) })}>Lap</Button>
      </div>
      {st.laps.length > 0 && <div className="tnum mt-4 space-y-1 text-left text-sm">{st.laps.map((l, i) => <div key={i} className="flex justify-between border-b border-line py-1"><span className="text-muted">Lap {st.laps.length - i}</span><span>{fmt(l)}</span></div>)}</div>}
    </Card>
  );
}

function useAlarm(active: boolean, endsAt: number | null, onDone: () => void) {
  const s = useSettings();
  const now = useNow(250, active);
  useEffect(() => {
    if (active && endsAt && now >= endsAt) { if (s.sound) beep(); if (s.haptics) void haptic('success'); onDone(); }
  }, [active, endsAt, now, s.sound, s.haptics, onDone]);
  return now;
}

function CountdownTool() {
  const [st, setSt] = usePersisted<{ endsAt: number | null; dur: number; paused: number | null }>('repform.countdown', { endsAt: null, dur: 90, paused: null });
  const done = () => setSt({ ...st, endsAt: null, paused: null });
  const now = useAlarm(st.endsAt != null, st.endsAt, done);
  const rem = st.paused != null ? st.paused : st.endsAt ? Math.max(0, st.endsAt - now) : st.dur * 1000;
  return (
    <Card className="p-6 text-center" onPointerDown={unlockAudio}>
      <div className="tnum text-6xl font-bold">{fmtDuration(Math.ceil(rem / 1000))}</div>
      <div className="mt-4 grid grid-cols-4 gap-2">{[30, 60, 90, 120, 180, 240, 300, 600].map((d) => <Button key={d} size="sm" variant={st.dur === d ? 'primary' : 'secondary'} onClick={() => setSt({ endsAt: null, dur: d, paused: null })}>{fmtDuration(d)}</Button>)}</div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        <Button onClick={() => st.endsAt ? setSt({ ...st, endsAt: Math.max(Date.now(), st.endsAt - 15000) }) : setSt({ ...st, dur: Math.max(5, st.dur - 15) })}>−15</Button>
        <Button variant="primary" className="col-span-2" onClick={() => st.endsAt ? setSt({ ...st, endsAt: null, paused: rem }) : setSt({ ...st, endsAt: Date.now() + rem, paused: null })}>{st.endsAt ? 'Pause' : st.paused != null ? 'Resume' : 'Start'}</Button>
        <Button onClick={() => st.endsAt ? setSt({ ...st, endsAt: st.endsAt + 15000 }) : setSt({ ...st, dur: st.dur + 15 })}>+15</Button>
      </div>
      {(st.endsAt || st.paused != null) && <Button variant="ghost" className="mt-2 w-full" onClick={done}>Skip / reset</Button>}
      <p className="mt-3 text-xs text-muted">Web browsers may pause sounds while the screen is locked. The remaining time is always recalculated when you return.</p>
    </Card>
  );
}

function IntervalTool() {
  const [cfg, setCfg] = usePersisted('repform.interval.cfg', { work: 40, rest: 20, rounds: 8 });
  const [st, setSt] = usePersisted<{ start: number | null; pausedAt: number | null; pausedMs: number }>('repform.interval', { start: null, pausedAt: null, pausedMs: 0 });
  const running = st.start != null && st.pausedAt == null;
  const now = useNow(200, running);
  const s = useSettings();
  const total = cfg.rounds * (cfg.work + cfg.rest) - cfg.rest;
  const el = st.start ? ((st.pausedAt ?? now) - st.start - st.pausedMs) / 1000 : 0;
  const cycle = cfg.work + cfg.rest;
  const round_ = Math.min(cfg.rounds, Math.floor(el / cycle) + 1);
  const inCycle = el % cycle;
  const phase = el >= total ? 'done' : inCycle < cfg.work ? 'work' : 'rest';
  const left = phase === 'done' ? 0 : phase === 'work' ? cfg.work - inCycle : cycle - inCycle;
  const [lastPhase, setLastPhase] = useState('');
  useEffect(() => { const k = `${round_}-${phase}`; if (st.start && k !== lastPhase) { if (lastPhase) { if (s.sound) beep(); if (s.haptics) void haptic(); } setLastPhase(k); } }, [round_, phase, st.start, lastPhase, s.sound, s.haptics]);
  return (
    <Card className="p-6 text-center" onPointerDown={unlockAudio}>
      {!st.start ? (
        <div className="grid grid-cols-3 gap-3 text-left">
          <Field label="Work (s)"><NumInput label="Work seconds" decimal={false} value={cfg.work} onCommit={(n) => n && setCfg({ ...cfg, work: n })} /></Field>
          <Field label="Rest (s)"><NumInput label="Rest seconds" decimal={false} value={cfg.rest} onCommit={(n) => n != null && setCfg({ ...cfg, rest: n })} /></Field>
          <Field label="Rounds"><NumInput label="Rounds" decimal={false} value={cfg.rounds} onCommit={(n) => n && setCfg({ ...cfg, rounds: Math.min(100, n) })} /></Field>
        </div>
      ) : (
        <>
          <div className={`text-sm font-bold uppercase tracking-widest ${phase === 'work' ? 'text-accent' : 'text-muted'}`}>{phase === 'done' ? 'Complete' : phase}</div>
          <div className="tnum text-7xl font-bold">{fmtDuration(Math.ceil(left))}</div>
          <div className="tnum text-muted">Round {round_} / {cfg.rounds}</div>
        </>
      )}
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button onClick={() => { setSt({ start: null, pausedAt: null, pausedMs: 0 }); setLastPhase(''); }}><RotateCcw size={18} />Reset</Button>
        <Button variant="primary" disabled={phase === 'done' && !!st.start} onClick={() => { if (!st.start) setSt({ start: Date.now(), pausedAt: null, pausedMs: 0 }); else if (st.pausedAt) setSt({ ...st, pausedMs: st.pausedMs + Date.now() - st.pausedAt, pausedAt: null }); else setSt({ ...st, pausedAt: Date.now() }); }}>{!st.start ? 'Start' : st.pausedAt ? 'Resume' : 'Pause'}</Button>
      </div>
      <input type="hidden" className={inputCls} />
    </Card>
  );
}
