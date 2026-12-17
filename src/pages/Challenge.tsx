import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Flame, Pause, Play, Square, Trophy, Undo2 } from 'lucide-react';
import { db } from '../db/db';
import type { ChallengeType } from '../db/types';
import { Button, Card, Chip, Confirm, Field, Header, Page, Section, inputCls, toast } from '../components/ui';
import { NumInput } from '../components/SetInputs';
import { useNow, useSettings } from '../hooks';
import { counter, type CounterState } from '../lib/challenge';
import { fmtDuration, fmtNum } from '../lib/units';
import { localDate, uid } from '../lib/id';
import { beep, haptic, unlockAudio } from '../platform/native';

const TYPES: { value: ChallengeType; label: string; desc: string }[] = [
  { value: 'amrap', label: 'AMRAP', desc: 'As many reps as possible within a time cap.' },
  { value: 'emom', label: 'EMOM', desc: 'Every minute on the minute: do your reps, rest the remainder.' },
  { value: 'timed_reps', label: 'Timed reps', desc: 'Count reps in a fixed time window.' },
  { value: 'intervals', label: 'Intervals', desc: 'Work/rest rounds with rep counting.' },
  { value: 'max_reps', label: 'Max reps', desc: 'One untimed set. Stop whenever you need to.' },
  { value: 'custom', label: 'Custom', desc: 'Any duration, any movement.' },
];

interface Active { id: string; type: ChallengeType; name: string; durationSec: number; work: number; rest: number; start: number; pausedAt: number | null; pausedMs: number; c: CounterState }
const KEY = 'repform.challenge.active';
const load = (): Active | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };

export default function Challenge() {
  const s = useSettings();
  const [active, setActiveState] = useState<Active | null>(load);
  const setActive = useCallback((a: Active | null) => { setActiveState(a); if (a) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); }, []);
  const [type, setType] = useState<ChallengeType>('amrap');
  const [name, setName] = useState('Push-ups');
  const [mins, setMins] = useState<number | undefined>(5);
  const [work, setWork] = useState<number | undefined>(40);
  const [rest, setRest] = useState<number | undefined>(20);
  const [stop, setStop] = useState(false);
  const history = useLiveQuery(() => db.challenges.orderBy('startedAt').reverse().limit(50).toArray(), [], []);
  const running = !!active && active.pausedAt == null;
  const now = useNow(200, running);
  const [incs, setIncs] = useState([1, 5, 10]);

  const elapsed = active ? ((active.pausedAt ?? now) - active.start - active.pausedMs) / 1000 : 0;
  const timed = active && active.type !== 'max_reps';
  const remaining = timed ? Math.max(0, active!.durationSec - elapsed) : 0;
  const cycle = active ? (active.type === 'emom' ? 60 : active.work + active.rest) : 0;
  const roundNow = active && (active.type === 'emom' || active.type === 'intervals') ? Math.floor(elapsed / cycle) + 1 : 0;
  const phase = active?.type === 'intervals' ? (elapsed % cycle < active.work ? 'Work' : 'Rest') : '';

  const pb = useMemo(() => {
    if (!active) return null;
    const same = history.filter((h) => h.type === active.type && h.name.toLowerCase() === active.name.toLowerCase() && h.durationSec === active.durationSec);
    return same.length ? Math.max(...same.map((h) => h.reps)) : null;
  }, [history, active]);

  const finish = useCallback(async (a: Active) => {
    const el = Math.round(((a.pausedAt ?? Date.now()) - a.start - a.pausedMs) / 1000);
    const now2 = Date.now();
    await db.challenges.put({ id: a.id, type: a.type, name: a.name, startedAt: a.start, durationSec: a.type === 'max_reps' ? el : a.durationSec, reps: a.c.reps, rounds: a.type === 'emom' || a.type === 'intervals' ? Math.max(1, Math.min(Math.ceil(el / (a.type === 'emom' ? 60 : a.work + a.rest)), Math.ceil(a.durationSec / (a.type === 'emom' ? 60 : a.work + a.rest)))) : a.c.rounds, config: { work: a.work, rest: a.rest, elapsed: el }, localDate: localDate(a.start), createdAt: now2, updatedAt: now2 });
    setActive(null); toast(`Saved: ${a.c.reps} reps`);
  }, [setActive]);

  // Time cap reached
  useEffect(() => { if (active && timed && remaining <= 0 && active.pausedAt == null) { if (s.sound) beep(); if (s.haptics) void haptic('success'); void finish(active); } }, [active, timed, remaining, finish, s.sound, s.haptics]);
  // Round change cue
  const [lastRound, setLastRound] = useState(0);
  useEffect(() => { if (roundNow > lastRound) { if (lastRound > 0 && s.sound) beep(); setLastRound(roundNow); } }, [roundNow, lastRound, s.sound]);

  const startNew = () => {
    unlockAudio();
    const dur = type === 'max_reps' ? 0 : type === 'intervals' ? Math.max(1, Math.round(((mins ?? 5) * 60) / ((work ?? 40) + (rest ?? 20)))) * ((work ?? 40) + (rest ?? 20)) : Math.round((mins ?? 5) * 60);
    if (type !== 'max_reps' && dur < 10) { toast('Duration is too short.'); return; }
    setLastRound(0);
    setActive({ id: uid(), type, name: name.trim().slice(0, 60) || 'Challenge', durationSec: dur, work: work ?? 40, rest: rest ?? 20, start: Date.now(), pausedAt: null, pausedMs: 0, c: { reps: 0, undo: [], rounds: 0 } });
  };
  const dispatch = (a: Parameters<typeof counter>[1]) => { if (!active) return; setActive({ ...active, c: counter(active.c, a) }); if (s.haptics && a.type === 'add') void haptic(); };

  if (active) return (
    <>
      <Header title={active.name} sub={TYPES.find((t) => t.value === active.type)?.label} />
      <main className="mx-auto flex max-w-xl flex-col px-4 pb-nav pt-4" onPointerDown={unlockAudio}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-elevated py-2"><div className="text-xs text-muted">{timed ? 'Remaining' : 'Elapsed'}</div><div className="tnum text-xl font-bold">{fmtDuration(Math.ceil(timed ? remaining : elapsed))}</div></div>
          <div className="rounded-2xl bg-elevated py-2"><div className="text-xs text-muted">{roundNow ? `Round${phase ? ' · ' + phase : ''}` : 'Rounds'}</div><div className="tnum text-xl font-bold">{roundNow || active.c.rounds}</div></div>
          <div className="rounded-2xl bg-elevated py-2"><div className="text-xs text-muted">Best</div><div className="tnum text-xl font-bold">{pb ?? '–'}</div></div>
        </div>
        <button type="button" onClick={() => dispatch({ type: 'add', n: incs[0] })} aria-label={`Add ${incs[0]} rep`} className="my-4 flex aspect-square w-full max-w-sm items-center justify-center self-center rounded-full border-4 border-accent/50 bg-surface active:scale-[0.98] transition">
          <span className="tnum text-[clamp(56px,22vw,120px)] font-black leading-none">{fmtNum(active.c.reps, 0)}</span>
        </button>
        <div className="grid grid-cols-3 gap-2">{incs.map((n) => <Button key={n} size="lg" variant="primary" onClick={() => dispatch({ type: 'add', n })}>+{n}</Button>)}</div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Button onClick={() => dispatch({ type: 'undo' })} disabled={!active.c.undo.length}><Undo2 size={18} />Undo</Button>
          <Button onClick={() => setActive(active.pausedAt ? { ...active, pausedMs: active.pausedMs + Date.now() - active.pausedAt, pausedAt: null } : { ...active, pausedAt: Date.now() })}>{active.pausedAt ? <><Play size={18} />Resume</> : <><Pause size={18} />Pause</>}</Button>
          {!roundNow ? <Button onClick={() => dispatch({ type: 'round' })}>+ Round</Button> : <Button variant="danger" onClick={() => setStop(true)}><Square size={18} />Stop</Button>}
        </div>
        {!roundNow && <Button variant="danger" className="mt-2" onClick={() => setStop(true)}><Square size={18} />Stop</Button>}
        <p className="mt-4 text-center text-xs text-muted">Stop immediately if you feel pain, dizziness or unusual discomfort. Records are never worth an injury.</p>
      </main>
      <Confirm open={stop} onClose={() => setStop(false)} title="End challenge?" confirmLabel="Save result" body={<>Save {active.c.reps} reps?<div className="mt-3"><Button variant="danger" className="w-full" onClick={() => { setActive(null); setStop(false); }}>Discard without saving</Button></div></>} onConfirm={() => void finish(active)} />
    </>
  );

  return (
    <>
      <Header title="Challenge mode" back />
      <Page>
        <div className="mb-4 flex flex-wrap gap-2">{TYPES.map((t) => <Chip key={t.value} active={type === t.value} onClick={() => setType(t.value)}>{t.label}</Chip>)}</div>
        <p className="mb-4 text-sm text-muted">{TYPES.find((t) => t.value === type)?.desc}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Movement"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
          {type !== 'max_reps' && <Field label="Minutes"><NumInput label="Minutes" decimal value={mins} onCommit={setMins} /></Field>}
          {type === 'intervals' && <><Field label="Work (s)"><NumInput label="Work" decimal={false} value={work} onCommit={setWork} /></Field><Field label="Rest (s)"><NumInput label="Rest" decimal={false} value={rest} onCommit={setRest} /></Field></>}
        </div>
        <Field label="Counter buttons"><div className="mt-1 flex gap-2">{[[1, 5, 10], [1, 2, 5], [5, 10, 25], [10, 25, 50]].map((p) => <Chip key={p.join()} active={incs.join() === p.join()} onClick={() => setIncs(p)}>+{p.join(' / +')}</Chip>)}</div></Field>
        <Button variant="primary" size="lg" className="mt-6 w-full" onClick={startNew}><Flame size={20} />Start</Button>
        <Section title="History">
          {history.length ? <Card className="divide-y divide-line">{history.map((h) => (
            <div key={h.id} className="flex items-center gap-3 px-4 py-3"><Trophy size={16} className="text-muted" /><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{h.name} · {TYPES.find((t) => t.value === h.type)?.label}</div><div className="text-xs text-muted">{new Date(h.startedAt).toLocaleDateString()} · {fmtDuration(h.durationSec)}{h.rounds ? ` · ${h.rounds} rounds` : ''}</div></div><span className="tnum font-semibold">{fmtNum(h.reps, 0)}</span></div>
          ))}</Card> : <p className="text-sm text-muted">No challenges yet.</p>}
        </Section>
      </Page>
    </>
  );
}
