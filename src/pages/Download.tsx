import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import QRCode from 'qrcode';
import { Download as DownloadIcon, Globe, Share, Smartphone, SquarePlus, WifiOff, Lock, Trophy, Timer, BarChart3 } from 'lucide-react';
import { Logo } from './Home';
import { RELEASE_NOTES } from '../data/release';

const APP_URL = ((import.meta.env.VITE_PUBLIC_APP_URL as string | undefined) || window.location.origin).replace(/\/$/, '');
const APK_URL = (import.meta.env.VITE_APK_URL as string | undefined) || '/downloads/repform.apk';
const PLAY_URL = import.meta.env.VITE_PLAY_STORE_URL as string | undefined;
const SUPPORT = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined;
const SHOTS = ['home', 'workout', 'progress', 'routines'];

export default function Download() {
  const [qr, setQr] = useState('');
  const [apk, setApk] = useState<{ size?: string } | null>(null);
  const [shots, setShots] = useState<string[]>([]);
  const target = `${APP_URL}/download`;
  useEffect(() => { void QRCode.toDataURL(target, { margin: 1, width: 360, color: { dark: '#080909', light: '#FFFFFF' } }).then(setQr); }, [target]);
  // Only show the APK button if the file really exists on the server.
  useEffect(() => {
    void fetch(APK_URL, { method: 'HEAD', cache: 'no-store' }).then((r) => {
      const type = r.headers.get('content-type') ?? '';
      if (r.ok && !type.includes('text/html')) { const len = Number(r.headers.get('content-length')); setApk({ size: len ? `${(len / 1048576).toFixed(1)} MB` : undefined }); }
    }).catch(() => undefined);
    void Promise.all(SHOTS.map(async (s) => { const r = await fetch(`/screenshots/${s}.png`, { method: 'HEAD' }).catch(() => null); return r?.ok && !(r.headers.get('content-type') ?? '').includes('html') ? s : null; })).then((l) => setShots(l.filter((x): x is string => !!x)));
  }, []);
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
  const android = /Android/.test(ua);
  const rel = RELEASE_NOTES[0];

  return (
    <div className="min-h-full bg-bg">
      <main className="safe-top mx-auto max-w-4xl px-5 pb-16 pt-8">
        <nav className="flex items-center justify-between"><div className="flex items-center gap-2 text-lg font-bold"><Logo size={28} />REPFORM</div><Link to="/" className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">Open web app</Link></nav>
        <section className="mt-12 grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">The strength log that stays out of your way.</h1>
            <p className="mt-4 text-lg text-muted">Fast set logging, real progress tracking and smart rest timers. Free, private and works offline. No ads, no subscriptions, no account needed.</p>
            <div className="mt-6 flex flex-wrap gap-2 text-sm text-muted"><span className="rounded-full border border-line px-3 py-1">Version {rel.version}</span><span className="rounded-full border border-line px-3 py-1">Public beta</span></div>
          </div>
          {qr && <div className="mx-auto w-fit rounded-3xl bg-white p-4 text-center"><img src={qr} width={220} height={220} alt={`QR code linking to ${target}`} /><div className="mt-1 text-xs text-zinc-600">Scan on your phone</div></div>}
        </section>

        <section className="mt-12 grid gap-3 sm:grid-cols-2">
          {PLAY_URL && <a href={PLAY_URL} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4" rel="noopener"><Smartphone /><div><div className="font-semibold">Get it on Google Play</div><div className="text-sm text-muted">Android 7.0+</div></div></a>}
          {apk && <a href={APK_URL} download className={`flex items-center gap-3 rounded-2xl border bg-surface p-4 ${android ? 'border-accent' : 'border-line'}`}><DownloadIcon /><div><div className="font-semibold">Download Android APK</div><div className="text-sm text-muted">Direct install{apk.size ? ` · ${apk.size}` : ''} · v{rel.version}</div></div></a>}
          <Link to="/" className={`flex items-center gap-3 rounded-2xl border bg-surface p-4 ${!android && !ios ? 'border-accent' : 'border-line'}`}><Globe /><div><div className="font-semibold">Launch web app</div><div className="text-sm text-muted">Works in any modern browser, installable</div></div></Link>
        </section>

        <section className={`mt-6 rounded-2xl border bg-surface p-5 ${ios ? 'border-accent' : 'border-line'}`}>
          <h2 className="flex items-center gap-2 text-lg font-bold"><SquarePlus size={20} />Install on iPhone or iPad</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
            <li>Open <b>{APP_URL.replace(/^https?:\/\//, '')}</b> in <b>Safari</b>.</li>
            <li>Tap the <Share size={14} className="inline" /> <b>Share</b> button.</li>
            <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
            <li>Open REPFORM from your home screen. It runs full-screen and offline.</li>
          </ol>
          <p className="mt-3 text-xs text-muted">An App Store version is not available yet. iOS does not allow installing apps from a direct download.</p>
        </section>
        {apk && (
          <section className="mt-4 rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-lg font-bold">Installing the Android APK</h2>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm"><li>Tap <b>Download Android APK</b> above.</li><li>Open the downloaded file. If prompted, allow your browser to install unknown apps.</li><li>Tap <b>Install</b>. Updates are installed the same way, and your data is kept.</li></ol>
            <p className="mt-3 text-xs text-muted">Only download the APK from this page. The app is signed by the REPFORM developer.</p>
          </section>
        )}

        {shots.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-2xl font-bold">Screenshots</h2>
            <div className="scroll-x flex gap-4">{shots.map((s) => <img key={s} src={`/screenshots/${s}.png`} alt={`REPFORM ${s} screen`} loading="lazy" className="h-[480px] w-auto shrink-0 rounded-3xl border border-line" />)}</div>
          </section>
        )}

        <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[{ i: <WifiOff />, t: 'Offline first', d: 'Every feature works without internet. Workouts survive refreshes and restarts.' }, { i: <Timer />, t: 'Reliable rest timer', d: 'Deadline-based timer that stays accurate after locking your phone.' }, { i: <Trophy />, t: 'Personal records', d: 'Heaviest weight, best reps, estimated 1RM, volume and more, per exercise.' }, { i: <BarChart3 />, t: 'Real analytics', d: 'Weekly volume, muscle distribution, strength trends and consistency.' }, { i: <Smartphone />, t: '300+ exercises', d: 'Curated library, 19 programs and an offline plan builder.' }, { i: <Lock />, t: 'Private by design', d: 'No ads. No trackers. Your data stays on your device unless you choose cloud backup.' }].map((f) => (
            <div key={f.t} className="rounded-2xl border border-line bg-surface p-5"><div className="text-accent">{f.i}</div><div className="mt-3 font-semibold">{f.t}</div><p className="mt-1 text-sm text-muted">{f.d}</p></div>
          ))}
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold">Release notes</h2>
          {RELEASE_NOTES.map((r) => <div key={r.version} className="mt-3"><div className="font-semibold">v{r.version} · {r.date}</div><ul className="mt-1 list-disc pl-5 text-sm text-muted">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul></div>)}
        </section>

        <footer className="mt-16 flex flex-wrap gap-4 border-t border-line pt-6 text-sm text-muted">
          <Link to="/legal/privacy">Privacy policy</Link><Link to="/legal/terms">Terms</Link><Link to="/legal/disclaimer">Fitness disclaimer</Link>
          {SUPPORT && <a href={`mailto:${SUPPORT}`}>Support: {SUPPORT}</a>}
        </footer>
      </main>
    </div>
  );
}
