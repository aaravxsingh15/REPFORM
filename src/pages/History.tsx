import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, History as HistoryIcon } from 'lucide-react';
import { db } from '../db/db';
import { Card, Empty, Header, Page } from '../components/ui';
import { workoutStats } from '../lib/calc';
import { fmtDurationLong, fmtNum, toDisplay } from '../lib/units';
import { useSettings } from '../hooks';
import { useState } from 'react';

export default function History() {
  const s = useSettings();
  const [limit, setLimit] = useState(50);
  const ws = useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().limit(limit).toArray(), [limit], undefined);
  const total = useLiveQuery(() => db.workouts.count(), [], 0);
  const groups = new Map<string, NonNullable<typeof ws>>();
  for (const w of ws ?? []) { const k = new Date(w.startedAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); groups.set(k, [...(groups.get(k) ?? []), w]); }
  return (
    <>
      <Header title="History" back sub={`${total} workouts`} />
      <Page>
        {ws && !ws.length && <Empty icon={<HistoryIcon size={32} />} title="No workouts logged" body="Completed workouts appear here." />}
        {[...groups].map(([month, list]) => (
          <div key={month} className="mb-5">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">{month}</h2>
            <Card className="divide-y divide-line">
              {list.map((w) => { const st = workoutStats(w); return (
                <Link key={w.id} to={`/workout/${w.id}`} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1"><div className="truncate font-medium">{w.name}</div>
                    <div className="truncate text-xs text-muted">{new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })} · {fmtDurationLong(w.durationSec)} · {st.sets} sets · {fmtNum(toDisplay(st.volume, s.unit) ?? 0, 0)} {s.unit}</div></div>
                  <ChevronRight size={18} className="text-muted" />
                </Link>); })}
            </Card>
          </div>
        ))}
        {ws && ws.length < total && <button className="w-full py-3 text-sm text-accent" onClick={() => setLimit(limit + 50)}>Load more</button>}
      </Page>
    </>
  );
}
