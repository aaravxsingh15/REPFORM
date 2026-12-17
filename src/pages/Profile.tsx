import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, Cloud, Database, Download, FileJson, FileSpreadsheet, Flame, LayoutList, Library, Ruler, Shield, Smartphone, Trash2, Upload, Wrench } from 'lucide-react';
import { db, saveSettings } from '../db/db';
import { Button, Card, Confirm, Field, Header, Page, Section, Segmented, Toggle, inputCls, toast } from '../components/ui';
import { useSettings } from '../hooks';
import { createBackup, deleteAllLocalData, download, restoreBackup, validateBackup, workoutsCsv, type Backup } from '../lib/backup';
import { NumInput } from '../components/SetInputs';
import { fromDisplay, toDisplay } from '../lib/units';
import { cloudEnabled } from '../lib/supabase';
import { useSync } from '../lib/sync';
import { localDate } from '../lib/id';
import { isNative } from '../platform/native';

export const APP_VERSION = __APP_VERSION__;

export default function Profile() {
  const s = useSettings();
  const nav = useNavigate();
  const counts = useLiveQuery(async () => ({ w: await db.workouts.count(), r: await db.routines.count() }), [], { w: 0, r: 0 });
  const sync = useSync();
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [delAll, setDelAll] = useState(false);
  const [storage, setStorage] = useState<string>('');
  void navigator.storage?.estimate?.().then((e) => setStorage(e.usage != null ? `${(e.usage / 1048576).toFixed(1)} MB used` : '')).catch(() => undefined);

  const exportJson = async () => { download(`repform-backup-${localDate()}.json`, JSON.stringify(await createBackup())); };
  const exportCsv = async () => { download(`repform-workouts-${localDate()}.csv`, await workoutsCsv(), 'text/csv'); };
  const onFile = async (f: File) => {
    if (f.size > 50 * 1048576) { toast('File too large (max 50 MB).'); return; }
    const r = validateBackup(await f.text());
    if (!r.ok) { toast(r.error); return; }
    setPending(r.backup);
  };
  const notifPerm = async (v: boolean) => {
    if (v && !isNative() && 'Notification' in window) { const p = await Notification.requestPermission(); if (p !== 'granted') { toast('Notifications were not allowed.'); return; } }
    await saveSettings({ notifications: v });
  };

  return (
    <>
      <Header title="Profile" />
      <Page>
        <Card className="mb-6 p-4">
          <Field label="Display name"><input className={inputCls} value={s.displayName ?? ''} maxLength={40} onChange={(e) => void saveSettings({ displayName: e.target.value.slice(0, 40) })} placeholder="Optional" /></Field>
          <div className="mt-3 text-sm text-muted">{counts.w} workouts · {counts.r} routines{storage ? ` · ${storage}` : ''}</div>
        </Card>

        <Section title="Training">
          <Card className="divide-y divide-line">
            {[{ to: '/exercises', icon: <Library size={18} />, l: 'Exercise library' }, { to: '/programs', icon: <LayoutList size={18} />, l: 'Programs' }, { to: '/measurements', icon: <Ruler size={18} />, l: 'Body measurements' }, { to: '/challenge', icon: <Flame size={18} />, l: 'Challenge mode' }, { to: '/tools', icon: <Wrench size={18} />, l: 'Gym tools' }, { to: '/history', icon: <Database size={18} />, l: 'Workout history' }].map((x) => (
              <Link key={x.to} to={x.to} className="flex min-h-12 items-center gap-3 px-4">{x.icon}<span className="flex-1">{x.l}</span><ChevronRight size={18} className="text-muted" /></Link>
            ))}
          </Card>
        </Section>

        <Section title="Preferences">
          <Card className="space-y-3 p-4">
            <Field label="Weight unit"><Segmented value={s.unit} onChange={(v) => void saveSettings({ unit: v })} options={[{ value: 'kg', label: 'Kilograms' }, { value: 'lb', label: 'Pounds' }]} /></Field>
            <Field label="Distance unit"><Segmented value={s.distanceUnit} onChange={(v) => void saveSettings({ distanceUnit: v })} options={[{ value: 'km', label: 'Kilometres' }, { value: 'mi', label: 'Miles' }]} /></Field>
            <Field label="Theme"><Segmented value={s.theme} onChange={(v) => void saveSettings({ theme: v })} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'system', label: 'System' }]} /></Field>
            <Field label={`Bodyweight (${s.unit})`} hint="Optional. Used for context only; never shared."><NumInput label="Bodyweight" decimal value={toDisplay(s.bodyweightKg, s.unit)} onCommit={(n) => void saveSettings({ bodyweightKg: fromDisplay(n, s.unit) })} className="text-left px-3" /></Field>
            <Field label="Default rest timer"><select className={inputCls} value={s.defaultRestSec} onChange={(e) => void saveSettings({ defaultRestSec: Number(e.target.value) })}>{[30, 45, 60, 90, 120, 150, 180, 240, 300].map((v) => <option key={v} value={v}>{Math.floor(v / 60)}:{String(v % 60).padStart(2, '0')}</option>)}</select></Field>
            <div className="divide-y divide-line">
              <Toggle label="Rest timer sound" checked={s.sound} onChange={(v) => void saveSettings({ sound: v })} />
              <Toggle label="Haptic feedback" desc="Vibration on set completion where supported" checked={s.haptics} onChange={(v) => void saveSettings({ haptics: v })} />
              <Toggle label="Rest notifications" desc={isNative() ? 'Notify when rest ends, even in the background' : 'Web browsers may not deliver alerts while the app is in the background. Install the Android app for reliable background alerts.'} checked={s.notifications} onChange={(v) => void notifPerm(v)} />
              <Toggle label="Progression suggestions" desc="Suggest load increases in routines (never automatic)" checked={s.progressionEnabled} onChange={(v) => void saveSettings({ progressionEnabled: v })} />
            </div>
          </Card>
        </Section>

        <Section title="Account & sync">
          <Card className="p-4">
            {cloudEnabled ? (
              <Link to="/account" className="flex items-center gap-3"><Cloud size={18} /><div className="flex-1"><div>Cloud backup & sync</div><div className="text-xs text-muted">{sync.status === 'syncing' ? 'Syncing…' : sync.status === 'error' ? `Error: ${sync.error}` : sync.status === 'offline' ? 'Offline — changes are queued locally' : sync.lastSync ? `Last synced ${new Date(sync.lastSync).toLocaleString()}` : 'Optional — sign in to back up'}</div></div><ChevronRight size={18} className="text-muted" /></Link>
            ) : <div className="flex gap-3 text-sm text-muted"><Cloud size={18} className="shrink-0" />Guest mode. All data is stored only on this device. Cloud sync is not configured in this build — use JSON backups to keep a copy.</div>}
          </Card>
        </Section>

        <Section title="Your data">
          <Card className="space-y-2 p-4">
            <p className="text-sm text-muted">Data lives in this browser/app's local storage. Clearing site data, uninstalling the app, or using private browsing can erase it. Export a backup regularly.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => void exportJson()}><FileJson size={18} />Backup (JSON)</Button>
              <Button onClick={() => void exportCsv()}><FileSpreadsheet size={18} />Export CSV</Button>
            </div>
            <Button className="w-full" onClick={() => file.current?.click()}><Upload size={18} />Restore from backup</Button>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ''; }} />
            <Button variant="danger" className="w-full" onClick={() => setDelAll(true)}><Trash2 size={18} />Delete all local data</Button>
          </Card>
        </Section>

        <Section title="About">
          <Card className="divide-y divide-line">
            {[{ to: '/download', icon: <Smartphone size={18} />, l: 'Install & download' }, { to: '/legal/privacy', icon: <Shield size={18} />, l: 'Privacy policy' }, { to: '/legal/terms', icon: <Shield size={18} />, l: 'Terms of use' }, { to: '/legal/disclaimer', icon: <Shield size={18} />, l: 'Fitness disclaimer' }, { to: '/legal/licenses', icon: <Download size={18} />, l: 'Content & licenses' }].map((x) => (
              <Link key={x.to} to={x.to} className="flex min-h-12 items-center gap-3 px-4">{x.icon}<span className="flex-1">{x.l}</span><ChevronRight size={18} className="text-muted" /></Link>
            ))}
          </Card>
          <p className="mt-3 text-center text-xs text-muted">REPFORM v{APP_VERSION} · No ads · No trackers</p>
        </Section>
      </Page>

      <Confirm open={!!pending} onClose={() => setPending(null)} title="Restore backup?" confirmLabel="Replace my data" danger
        body={pending ? <>This backup has {pending.data.workouts.length} workouts and {pending.data.routines.length} routines from {new Date(pending.exportedAt).toLocaleString()}. Your current data will be replaced. A recovery snapshot is saved first.<div className="mt-3"><Button className="w-full" onClick={async () => { await restoreBackup(pending, 'merge'); setPending(null); toast('Backup merged'); }}>Merge instead (keep newest of each)</Button></div></> : null}
        onConfirm={async () => { if (pending) { await restoreBackup(pending, 'replace'); toast('Backup restored'); } }} />
      <Confirm open={delAll} onClose={() => setDelAll(false)} danger title="Delete all local data?" confirmLabel="Delete everything"
        body="All workouts, routines, measurements and settings on this device will be permanently erased. Export a backup first if you want to keep anything. Cloud data (if any) is managed from the Account page."
        onConfirm={async () => { await deleteAllLocalData(); localStorage.clear(); toast('Local data deleted'); nav('/onboarding'); }} />
    </>
  );
}
