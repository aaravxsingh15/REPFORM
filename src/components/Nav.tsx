import { NavLink, useLocation, useNavigate } from 'react-router';
import { BarChart3, Dumbbell, Home, Plus, User, Play, Timer } from 'lucide-react';
import { elapsedSec, remainingMs, useWorkout } from '../store/workout';
import { useNow } from '../hooks';
import { fmtDuration } from '../lib/units';

const item = 'flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition';

export function Nav() {
  const draft = useWorkout((s) => s.draft);
  const nav = useNavigate();
  const loc = useLocation();
  const onWorkout = loc.pathname === '/workout';
  return (
    <div className="fixed inset-x-0 bottom-0 z-30">
      {draft && !onWorkout && <ActiveBar />}
      <nav aria-label="Primary" className="safe-bottom border-t border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center px-1">
          <NavLink to="/" end className={({ isActive }) => `${item} ${isActive ? 'text-text' : 'text-muted'}`}><Home size={22} />Home</NavLink>
          <NavLink to="/routines" className={({ isActive }) => `${item} ${isActive ? 'text-text' : 'text-muted'}`}><Dumbbell size={22} />Routines</NavLink>
          <div className="flex flex-1 justify-center">
            <button type="button" aria-label={draft ? 'Resume workout' : 'Start workout'} onClick={() => nav(draft ? '/workout' : '/start')}
              className="-mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-lg shadow-black/40 ring-4 ring-bg active:scale-95 transition">
              {draft ? <Play size={24} fill="currentColor" /> : <Plus size={28} strokeWidth={2.5} />}
            </button>
          </div>
          <NavLink to="/progress" className={({ isActive }) => `${item} ${isActive ? 'text-text' : 'text-muted'}`}><BarChart3 size={22} />Progress</NavLink>
          <NavLink to="/profile" className={({ isActive }) => `${item} ${isActive ? 'text-text' : 'text-muted'}`}><User size={22} />Profile</NavLink>
        </div>
      </nav>
    </div>
  );
}

function ActiveBar() {
  const draft = useWorkout((s) => s.draft)!;
  const now = useNow(1000);
  const nav = useNavigate();
  const rest = remainingMs(draft.timer, now);
  const exs = draft.workout.exercises;
  const done = exs.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
  const total = exs.reduce((a, e) => a + e.sets.length, 0);
  const current = exs.find((e) => e.sets.some((s) => !s.done)) ?? exs[exs.length - 1];
  return (
    <button type="button" onClick={() => nav('/workout')} className="mx-auto mb-2 flex w-[calc(100%-16px)] max-w-3xl items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-2.5 text-left shadow-xl">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${draft.pausedAt ? 'bg-muted' : 'bg-accent animate-pulse'}`} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{draft.workout.name} · <span className="tnum">{fmtDuration(elapsedSec(draft, now))}</span>{draft.pausedAt ? ' · Paused' : ''}</div>
        <div className="truncate text-xs text-muted">{current ? current.name : 'No exercises yet'} · {done}/{total} sets</div>
      </div>
      {rest > 0 && <span className="tnum flex items-center gap-1 rounded-lg bg-accent/15 px-2 py-1 text-sm font-semibold text-accent"><Timer size={14} />{fmtDuration(rest / 1000)}</span>}
      <span className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink">Resume</span>
    </button>
  );
}
