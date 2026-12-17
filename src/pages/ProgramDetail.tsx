import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Download } from 'lucide-react';
import { PROGRAM_MAP } from '../data/programs';
import { EQUIPMENT_LABEL, EXERCISE_MAP } from '../data/exercises';
import { Button, Card, Empty, Header, Page, Section, toast } from '../components/ui';
import { importProgram } from '../lib/routines';
import { fmtDuration } from '../lib/units';

export default function ProgramDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const p = PROGRAM_MAP.get(id);
  const [busy, setBusy] = useState(false);
  if (!p) return (<><Header title="Program" back /><Page><Empty title="Program not found" /></Page></>);
  return (
    <>
      <Header title={p.name} back />
      <Page>
        <div className="mb-4 flex flex-wrap gap-1.5 text-xs capitalize">{[p.level, p.goal, `${p.daysPerWeek} days/week`, `~${p.minutes} min`].map((t) => <span key={t} className="rounded-full bg-elevated px-2.5 py-1 text-muted">{t}</span>)}</div>
        <Section title="Overview"><p className="text-sm">{p.overview}</p></Section>
        <Section title="Schedule"><p className="text-sm">{p.schedule}</p></Section>
        <Section title="Equipment"><p className="text-sm">{p.equipment.map((e) => EQUIPMENT_LABEL[e]).join(', ')}</p></Section>
        {p.days.map((d, i) => (
          <Section key={i} title={d.name}>
            <Card className="divide-y divide-line">
              {d.exercises.map(([eid, sets, reps, rest], j) => (
                <div key={j} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <div className="min-w-0 flex-1 truncate">{EXERCISE_MAP.get(eid)?.name}</div>
                  <div className="tnum shrink-0 text-muted">{sets} × {reps} · {fmtDuration(rest)}</div>
                </div>
              ))}
            </Card>
          </Section>
        ))}
        <Section title="Progression"><p className="text-sm">{p.progression}</p></Section>
        <Section title="Substitutions"><p className="text-sm">{p.substitutions}</p></Section>
        <Section title="Recovery"><p className="text-sm">{p.recovery}</p></Section>
        <p className="mb-4 text-xs text-muted">General guidance only, pending qualified review. Not medical advice.</p>
        <Button variant="primary" size="lg" className="w-full" disabled={busy} onClick={async () => { setBusy(true); await importProgram(p); toast(`Imported ${p.days.length} routines`); nav('/routines'); }}><Download size={20} />Import as editable routines</Button>
      </Page>
    </>
  );
}
