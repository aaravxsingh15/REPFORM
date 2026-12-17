import { Link } from 'react-router';
import { ChevronRight, Sparkles } from 'lucide-react';
import { PROGRAMS } from '../data/programs';
import { Card, Header, Page } from '../components/ui';

export default function Programs() {
  return (
    <>
      <Header title="Programs" back />
      <Page>
        <Link to="/builder" className="mb-4 flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4">
          <Sparkles className="text-accent" /><div className="flex-1"><div className="font-semibold">Custom split (1–7 days)</div><div className="text-sm text-muted">Build a plan from your goal, equipment and schedule.</div></div><ChevronRight size={18} />
        </Link>
        <Card className="divide-y divide-line">
          {PROGRAMS.map((p) => (
            <Link key={p.id} to={`/programs/${p.id}`} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1"><div className="truncate font-medium">{p.name}</div><div className="truncate text-xs capitalize text-muted">{p.level} · {p.goal} · ~{p.minutes} min</div></div>
              <ChevronRight size={18} className="text-muted" />
            </Link>
          ))}
        </Card>
        <p className="mt-4 text-xs text-muted">Programs are general templates, not individual prescriptions. They are pending review by a qualified coach. Adjust loads to your ability and stop if you feel pain.</p>
      </Page>
    </>
  );
}
