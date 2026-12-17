import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Plus, Star } from 'lucide-react';
import type { Equipment, Muscle } from '../db/types';
import { Header, IconButton, Page } from '../components/ui';
import { ExerciseFilters, filterExercises, useExerciseList } from '../components/ExercisePicker';
import { CustomExerciseForm } from '../components/CustomExerciseForm';
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '../data/exercises';

export default function Exercises() {
  const { list, fav } = useExerciseList();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const [muscles, setMuscles] = useState<Muscle[]>([]);
  const [equip, setEquip] = useState<Equipment[]>([]);
  const [favOnly, setFavOnly] = useState(false);
  const [limit, setLimit] = useState(80);
  const [creating, setCreating] = useState(false);
  const results = useMemo(() => filterExercises(list, dq, muscles, equip, fav, favOnly), [list, dq, muscles, equip, fav, favOnly]);
  return (
    <>
      <Header title="Exercise library" back sub={`${list.length} exercises`} right={<IconButton label="Create custom exercise" onClick={() => setCreating(true)}><Plus size={22} /></IconButton>} />
      <Page>
        <ExerciseFilters {...{ q, setQ, muscles, setMuscles, equip, setEquip, favOnly, setFavOnly }} />
        <div className="mb-1 mt-2 text-xs text-muted">{results.length} results</div>
        <ul className="divide-y divide-line">
          {results.slice(0, limit).map((e) => (
            <li key={e.id}><Link to={`/exercises/${e.id}`} className="flex min-h-14 items-center gap-3 py-2">
              <div className="min-w-0 flex-1"><div className="truncate font-medium">{e.name}{fav.has(e.id) && <Star size={12} className="ml-1 inline fill-accent text-accent" />}</div>
                <div className="truncate text-xs text-muted">{e.primary.map((m) => MUSCLE_LABEL[m]).join(', ')} · {EQUIPMENT_LABEL[e.equipment]}</div></div>
            </Link></li>
          ))}
        </ul>
        {results.length > limit && <button className="w-full py-3 text-sm text-accent" onClick={() => setLimit(limit + 100)}>Show more</button>}
      </Page>
      <CustomExerciseForm open={creating} onClose={() => setCreating(false)} onCreated={() => setCreating(false)} />
    </>
  );
}
