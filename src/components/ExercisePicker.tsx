import { useDeferredValue, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus, Search, Star } from 'lucide-react';
import { db } from '../db/db';
import type { Equipment, Exercise, Muscle } from '../db/types';
import { EQUIPMENT_LABEL, EXERCISES, MUSCLE_LABEL, normalize, searchIndex } from '../data/exercises';
import { Button, Chip, Sheet, inputCls } from './ui';
import { CustomExerciseForm } from './CustomExerciseForm';

const MUSCLE_FILTERS: Muscle[] = ['chest', 'lats', 'upper_back', 'front_delts', 'side_delts', 'rear_delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'obliques', 'traps', 'lower_back', 'forearms', 'adductors', 'cardio'];
const EQUIP_FILTERS: Equipment[] = ['barbell', 'dumbbell', 'machine', 'cable', 'smith', 'bodyweight', 'weighted_bodyweight', 'assisted', 'kettlebell', 'band', 'ez_bar', 'trap_bar', 'cardio', 'other'];

const indexCache = new Map<string, string>();
const idx = (e: Exercise) => { let v = indexCache.get(e.id); if (!v) { v = searchIndex(e); indexCache.set(e.id, v); } return v; };

export function useExerciseList() {
  const custom = useLiveQuery(() => db.customExercises.toArray(), [], []);
  const meta = useLiveQuery(() => db.exerciseMeta.toArray(), [], []);
  return useMemo(() => {
    const fav = new Set(meta.filter((m) => m.favorite).map((m) => m.id));
    return { list: [...custom, ...EXERCISES], fav };
  }, [custom, meta]);
}

export function filterExercises(list: Exercise[], q: string, muscles: Muscle[], equip: Equipment[], fav: Set<string>, favOnly = false) {
  const terms = normalize(q).split(' ').filter(Boolean);
  return list
    .filter((e) => (!favOnly || fav.has(e.id))
      && (!muscles.length || muscles.some((m) => e.primary.includes(m)))
      && (!equip.length || equip.includes(e.equipment))
      && terms.every((t) => idx(e).includes(t)))
    .sort((a, b) => {
      if (terms.length) {
        const an = normalize(a.name).startsWith(terms[0]) ? 0 : 1, bn = normalize(b.name).startsWith(terms[0]) ? 0 : 1;
        if (an !== bn) return an - bn;
      }
      const fa = fav.has(a.id) ? 0 : 1, fb = fav.has(b.id) ? 0 : 1;
      return fa - fb || a.name.localeCompare(b.name);
    });
}

export function ExerciseFilters({ q, setQ, muscles, setMuscles, equip, setEquip, favOnly, setFavOnly }: {
  q: string; setQ: (s: string) => void; muscles: Muscle[]; setMuscles: (m: Muscle[]) => void; equip: Equipment[]; setEquip: (e: Equipment[]) => void; favOnly: boolean; setFavOnly: (b: boolean) => void;
}) {
  const tog = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} pl-10`} placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
      </div>
      <div className="scroll-x flex gap-2 pb-1">
        <Chip active={favOnly} onClick={() => setFavOnly(!favOnly)}><Star size={14} className="mr-1 inline" />Favorites</Chip>
        {MUSCLE_FILTERS.map((m) => <Chip key={m} active={muscles.includes(m)} onClick={() => setMuscles(tog(muscles, m))}>{MUSCLE_LABEL[m]}</Chip>)}
      </div>
      <div className="scroll-x flex gap-2 pb-1">
        {EQUIP_FILTERS.map((e) => <Chip key={e} active={equip.includes(e)} onClick={() => setEquip(tog(equip, e))}>{EQUIPMENT_LABEL[e]}</Chip>)}
      </div>
    </div>
  );
}

export function ExercisePicker({ open, onClose, onPick, multi = true, title = 'Add exercises' }: { open: boolean; onClose: () => void; onPick: (ids: string[]) => void; multi?: boolean; title?: string }) {
  const { list, fav } = useExerciseList();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const [muscles, setMuscles] = useState<Muscle[]>([]);
  const [equip, setEquip] = useState<Equipment[]>([]);
  const [favOnly, setFavOnly] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const results = useMemo(() => filterExercises(list, dq, muscles, equip, fav, favOnly), [list, dq, muscles, equip, fav, favOnly]);
  const shown = results.slice(0, 150);
  const close = () => { setSel([]); setQ(''); onClose(); };
  const pick = (id: string) => {
    if (!multi) { onPick([id]); close(); return; }
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };
  return (
    <>
      <Sheet open={open && !creating} onClose={close} title={title} full footer={multi ? (
        <div className="flex gap-2"><Button onClick={() => setCreating(true)}><Plus size={18} />Custom</Button>
          <Button variant="primary" className="flex-1" disabled={!sel.length} onClick={() => { onPick(sel); close(); }}>Add {sel.length || ''}</Button></div>
      ) : <Button className="w-full" onClick={() => setCreating(true)}><Plus size={18} />Create custom exercise</Button>}>
        <div className="sticky top-0 z-10 -mx-4 bg-surface px-4 pb-2">
          <ExerciseFilters {...{ q, setQ, muscles, setMuscles, equip, setEquip, favOnly, setFavOnly }} />
          <div className="mt-1 text-xs text-muted">{results.length} exercises</div>
        </div>
        <ul className="divide-y divide-line">
          {shown.map((e) => {
            const on = sel.includes(e.id);
            return (
              <li key={e.id}>
                <button type="button" onClick={() => pick(e.id)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{e.name}{fav.has(e.id) && <Star size={12} className="ml-1 inline fill-accent text-accent" />}{e.custom && <span className="ml-2 rounded bg-elevated px-1.5 text-[10px] text-muted">CUSTOM</span>}</div>
                    <div className="truncate text-xs text-muted">{e.primary.map((m) => MUSCLE_LABEL[m]).join(', ')} · {EQUIPMENT_LABEL[e.equipment]}</div>
                  </div>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${on ? 'border-accent bg-accent text-accent-ink' : 'border-line'}`}>{on && <Check size={16} />}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {results.length > shown.length && <div className="py-3 text-center text-xs text-muted">Refine your search to see more.</div>}
        {!results.length && <div className="py-8 text-center text-sm text-muted">No matches. Try fewer filters or create a custom exercise.</div>}
      </Sheet>
      <CustomExerciseForm open={creating} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); if (multi) setSel((s) => [...s, id]); else { onPick([id]); close(); } }} />
    </>
  );
}
