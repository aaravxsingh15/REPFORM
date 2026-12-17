import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { z } from 'zod';
import { Cloud, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { Button, Card, Confirm, Empty, Field, Header, Page, Section, Segmented, inputCls, toast } from '../components/ui';
import { supabase } from '../lib/supabase';
import { resetSyncCursors, syncNow, useSync } from '../lib/sync';

const creds = z.object({ email: z.string().trim().email('Enter a valid email'), password: z.string().min(8, 'Password must be at least 8 characters').max(72) });

export default function Account() {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [del, setDel] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const sync = useSync();

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data } = supabase.auth.onAuthStateChange((ev, session) => { setUser(session?.user ?? null); if (ev === 'PASSWORD_RECOVERY') setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) return (<><Header title="Account" back /><Page><Empty icon={<Cloud size={32} />} title="Cloud sync not configured" body="This build runs in guest mode. Your data stays on this device. Use JSON backups from the Profile page." /></Page></>);

  const submit = async () => {
    setMsg('');
    const r = creds.safeParse({ email, password });
    if (!r.success) { setMsg(r.error.issues[0].message); return; }
    setBusy(true);
    const res = mode === 'signin' ? await supabase!.auth.signInWithPassword(r.data) : await supabase!.auth.signUp({ ...r.data, options: { emailRedirectTo: window.location.origin + '/account' } });
    setBusy(false);
    if (res.error) { setMsg(res.error.message); return; }
    if (mode === 'signup' && !res.data.session) setMsg('Check your email to confirm your account, then sign in.');
    else { setPassword(''); toast('Signed in. Your local data will be uploaded.'); void syncNow(); }
  };
  const reset = async () => {
    const e = z.string().email().safeParse(email.trim());
    if (!e.success) { setMsg('Enter your email first.'); return; }
    const { error } = await supabase!.auth.resetPasswordForEmail(e.data, { redirectTo: window.location.origin + '/account' });
    setMsg(error ? error.message : 'If an account exists, a reset link has been sent.');
  };

  return (
    <>
      <Header title="Account" back />
      <Page>
        {recovery && user && <Card className="mb-4 p-4"><Field label="New password"><input type="password" className={inputCls} value={password} autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} /></Field>
          <Button variant="primary" className="mt-2 w-full" onClick={async () => { if (password.length < 8) { setMsg('Min 8 characters'); return; } const { error } = await supabase!.auth.updateUser({ password }); setMsg(error ? error.message : 'Password updated.'); setRecovery(false); setPassword(''); }}>Set new password</Button></Card>}
        {user ? (
          <>
            <Card className="mb-4 p-4">
              <div className="text-sm text-muted">Signed in as</div><div className="truncate font-semibold">{user.email}</div>
              <div className="mt-3 text-sm">Status: <span className="text-muted">{sync.status === 'syncing' ? 'Syncing…' : sync.status === 'error' ? `Error — ${sync.error} (retrying automatically)` : sync.status === 'offline' ? 'Offline — changes queued on this device' : sync.lastSync ? `Up to date · ${new Date(sync.lastSync).toLocaleString()}` : 'Not yet synced'}</span></div>
              {sync.conflicts > 0 && <div className="mt-1 text-xs text-muted">{sync.conflicts} conflict(s) resolved by keeping the most recently edited version.</div>}
              <Button className="mt-3 w-full" disabled={sync.status === 'syncing'} onClick={() => void syncNow()}><RefreshCw size={18} />Sync now</Button>
            </Card>
            <Section title="Session">
              <Button className="w-full" onClick={async () => { await supabase!.auth.signOut(); resetSyncCursors(); toast('Signed out. Data remains on this device.'); }}><LogOut size={18} />Sign out</Button>
            </Section>
            <Section title="Danger zone">
              <Button variant="danger" className="w-full" onClick={() => setDel(true)}><Trash2 size={18} />Delete account & cloud data</Button>
              <p className="mt-2 text-xs text-muted">Removes your account and all cloud copies. Data on this device is kept unless you also delete it from Profile.</p>
            </Section>
          </>
        ) : (
          <Card className="p-4">
            <p className="mb-3 text-sm text-muted">Optional. An account backs up your data and syncs it across devices. Everything works without one. Existing guest data is uploaded when you sign in.</p>
            <Segmented className="mb-3" value={mode} onChange={setMode} options={[{ value: 'signin', label: 'Sign in' }, { value: 'signup', label: 'Create account' }]} />
            <div className="space-y-3">
              <Field label="Email"><input type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Password"><input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              {msg && <div className="text-sm text-muted" role="status">{msg}</div>}
              <Button variant="primary" className="w-full" disabled={busy} onClick={() => void submit()}>{mode === 'signin' ? 'Sign in' : 'Create account'}</Button>
              {mode === 'signin' && <button className="w-full py-2 text-sm text-accent" onClick={() => void reset()}>Forgot password?</button>}
            </div>
          </Card>
        )}
      </Page>
      <Confirm open={del} onClose={() => setDel(false)} danger title="Delete account?" confirmLabel="Delete permanently" body="Your account and all cloud data will be permanently deleted. This cannot be undone."
        onConfirm={async () => { const { error } = await supabase!.rpc('delete_my_account'); if (error) { toast(`Deletion failed: ${error.message}`); return; } await supabase!.auth.signOut(); resetSyncCursors(); toast('Account deleted'); }} />
    </>
  );
}
