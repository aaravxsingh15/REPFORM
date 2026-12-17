import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Ruler, Trash2 } from 'lucide-react';
import { db, markDeleted } from '../db/db';
import { Button, Card, Empty, Field, Header, IconButton, Page, Section, Sheet, inputCls } from '../components/ui';
import { NumInput } from '../components/SetInputs';
import TrendChart from '../components/TrendChart';
import { useSettings } from '../hooks';
import { fmtNum, fromDisplay, round, toDisplay } from '../lib/units';
import { localDate, parseLocalDate, uid } from '../lib/id';

const SITES = ['waist', 'chest', 'hips', 'neck', 'shoulders', 'arm_l', 'arm_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'];
const SITE_LABEL: Record<string, string> = { waist: 'Waist', chest: 'Chest', hips: 'Hips', neck: 'Neck', shoulders: 'Shoulders', arm_l: 'Left arm', arm_r: 'Right arm', thigh_l: 'Left thigh', thigh_r: 'Right thigh', calf_l: 'Left calf', calf_r: 'Right calf' };

export default function Measurements() {
  const s = useSettings();
  const list = useLiveQuery(() => db.measurements.orderBy('takenAt').reverse().toArray(), [], undefined);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(localDate());
  const [bw, setBw] = useState<number | undefined>();
  const [bf, setBf] = useState<number | undefined>();
  const [vals, setVals] = useState<Record<string, number | undefined>>({});
  const [notes, setNotes] = useState('');
  const lenUnit = s.unit === 'kg' ? 'cm' : 'in';
  const toLen = (cm: number) => (lenUnit === 'cm' ? cm : round(cm / 2.54, 1));
  const fromLen = (v: number) => (lenUnit === 'cm' ? v : round(v * 2.54, 2));

  const save = async () => {
    const values: Record<string, number> = {};
    for (const [k, v] of Object.entries(vals)) if (v != null) values[k] = fromLen(v);
    if (bw == null && bf == null && !Object.keys(values).length) return;
    const now = Date.now();
    await db.measurements.add({ id: uid(), localDate: date, takenAt: parseLocalDate(date).getTime() + 12 * 3600e3, bodyweightKg: fromDisplay(bw, s.unit), bodyFat: bf, values, notes: notes || undefined, createdAt: now, updatedAt: now });
    setOpen(false); setBw(undefined); setBf(undefined); setVals({}); setNotes('');
  };
  const bwData = (list ?? []).filter((m) => m.bodyweightKg != null).map((m) => ({ date: m.takenAt, v: toDisplay(m.bodyweightKg, s.unit) ?? 0 })).reverse();

  return (
    <>
      <Header title="Body measurements" back right={<IconButton label="Add measurement" onClick={() => setOpen(true)}><Plus size={22} /></IconButton>} />
      <Page>
        {list && !list.length ? <Empty icon={<Ruler size={32} />} title="No measurements yet" body="Track bodyweight, body-fat estimates and tape measurements over time." action={<Button variant="primary" onClick={() => setOpen(true)}><Plus size={18} />Add entry</Button>} /> : (
          <>
            <Section title={`Bodyweight (${s.unit})`}><Card className="p-3">{bwData.length ? <TrendChart data={bwData} dataKey="v" unit={s.unit} /> : <p className="text-sm text-muted">No bodyweight entries.</p>}</Card></Section>
            <Section title="Entries">
              <div className="space-y-2">{(list ?? []).map((m) => (
                <Card key={m.id} className="flex items-start gap-2 p-3">
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="font-semibold">{parseLocalDate(m.localDate).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</div>
                    <div className="tnum text-muted">{[m.bodyweightKg != null && `${fmtNum(toDisplay(m.bodyweightKg, s.unit) ?? 0)} ${s.unit}`, m.bodyFat != null && `${m.bodyFat}% BF`, ...Object.entries(m.values).map(([k, v]) => `${SITE_LABEL[k] ?? k} ${fmtNum(toLen(v))} ${lenUnit}`)].filter(Boolean).join(' · ')}</div>
                    {m.notes && <div className="mt-1 text-muted">{m.notes}</div>}
                  </div>
                  <IconButton label="Delete entry" onClick={async () => { if (confirm('Delete this entry?')) { await db.measurements.delete(m.id); await markDeleted('measurements', m.id); } }}><Trash2 size={18} /></IconButton>
                </Card>
              ))}</div>
            </Section>
          </>
        )}
      </Page>
      <Sheet open={open} onClose={() => setOpen(false)} title="New measurement" footer={<Button variant="primary" className="w-full" onClick={() => void save()}>Save</Button>}>
        <div className="space-y-3">
          <Field label="Date"><input type="date" className={inputCls} value={date} max={localDate()} onChange={(e) => setDate(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Bodyweight (${s.unit})`}><NumInput label="Bodyweight" decimal value={bw} onCommit={setBw} /></Field>
            <Field label="Body fat (%)"><NumInput label="Body fat" decimal value={bf} onCommit={(n) => setBf(n != null ? Math.min(70, n) : undefined)} /></Field>
            {SITES.map((k) => <Field key={k} label={`${SITE_LABEL[k]} (${lenUnit})`}><NumInput label={SITE_LABEL[k]} decimal value={vals[k]} onCommit={(n) => setVals({ ...vals, [k]: n })} /></Field>)}
          </div>
          <Field label="Notes"><input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value.slice(0, 300))} /></Field>
        </div>
      </Sheet>
    </>
  );
}
