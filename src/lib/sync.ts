import type { SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { db } from '../db/db';
import { supabase } from './supabase';

export const SYNC_TABLES = ['customExercises', 'exerciseMeta', 'routines', 'folders', 'workouts', 'measurements', 'challenges', 'settings'] as const;
type T = (typeof SYNC_TABLES)[number];
interface Remote { table_name: T; id: string; data: Record<string, unknown> | null; updated_at: number; deleted: boolean; server_updated_at: string }

interface SyncState { status: 'off' | 'idle' | 'syncing' | 'error' | 'offline'; lastSync: number | null; error?: string; conflicts: number }
export const useSync = create<SyncState>(() => ({ status: supabase ? 'idle' : 'off', lastSync: typeof localStorage !== 'undefined' ? Number(localStorage.getItem('repform.lastSync')) || null : null, conflicts: 0 }));

const LS_PUSH = 'repform.lastPushAt';
const LS_PULL = 'repform.lastPullServer';

type Tbl = { toArray(): Promise<{ id: string; updatedAt?: number }[]>; get(id: string): Promise<{ updatedAt?: number } | undefined>; put(x: unknown): Promise<unknown>; delete(id: string): Promise<void> };
const tbl = (t: T) => db[t] as unknown as Tbl;

/** Core sync algorithm, injectable client for tests.
 *  Push local rows changed since last push, then pull remote rows changed since last pull.
 *  Conflicts (both sides changed) resolve by newest updatedAt; deletions propagate via tombstones. */
export async function syncWith(client: SupabaseClient, userId: string, store: Pick<Storage, "getItem" | "setItem"> = globalThis.localStorage) {
  const lastPush = Number(store.getItem(LS_PUSH) || 0);
  const pushStarted = Date.now();
  const upserts: Omit<Remote, 'server_updated_at'>[] = [];
  for (const t of SYNC_TABLES) {
    for (const r of await tbl(t).toArray()) if ((r.updatedAt ?? 0) > lastPush || lastPush === 0) upserts.push({ table_name: t, id: r.id, data: r as Record<string, unknown>, updated_at: r.updatedAt ?? 0, deleted: false });
  }
  for (const tomb of await db.tombstones.toArray()) {
    if (tomb.deletedAt <= lastPush && lastPush !== 0) continue;
    if (!(SYNC_TABLES as readonly string[]).includes(tomb.table)) continue;
    upserts.push({ table_name: tomb.table as T, id: tomb.id.slice(tomb.table.length + 1), data: null, updated_at: tomb.deletedAt, deleted: true });
  }
  // Only overwrite remote rows that are older than ours (server-side check via fetch+compare in chunks).
  let conflicts = 0;
  for (let i = 0; i < upserts.length; i += 200) {
    const chunk = upserts.slice(i, i + 200);
    const { data: existing, error: e1 } = await client.from('sync_records').select('table_name,id,updated_at').in('id', chunk.map((c) => c.id));
    if (e1) throw e1;
    const remoteMap = new Map((existing ?? []).map((r: { table_name: string; id: string; updated_at: number }) => [`${r.table_name}:${r.id}`, r.updated_at]));
    const toSend = chunk.filter((c) => { const ru = remoteMap.get(`${c.table_name}:${c.id}`); if (ru != null && ru > c.updated_at) { conflicts++; return false; } return true; });
    if (toSend.length) {
      const { error } = await client.from('sync_records').upsert(toSend.map((r) => ({ ...r, user_id: userId })), { onConflict: 'user_id,table_name,id' });
      if (error) throw error;
    }
  }
  store.setItem(LS_PUSH, String(pushStarted));

  // Pull
  const lastPull = store.getItem(LS_PULL) || '1970-01-01T00:00:00Z';
  let maxServer = lastPull;
  for (let page = 0; ; page++) {
    const { data, error } = await client.from('sync_records').select('*').gt('server_updated_at', lastPull).order('server_updated_at').range(page * 500, page * 500 + 499);
    if (error) throw error;
    const rows = (data ?? []) as Remote[];
    for (const r of rows) {
      if (!(SYNC_TABLES as readonly string[]).includes(r.table_name)) continue;
      const local = await tbl(r.table_name).get(r.id);
      if (local && (local.updatedAt ?? 0) > r.updated_at) { conflicts++; continue; } // local newer wins
      if (r.deleted) await tbl(r.table_name).delete(r.id);
      else if (r.data) await tbl(r.table_name).put(r.data);
      if (r.server_updated_at > maxServer) maxServer = r.server_updated_at;
    }
    if (rows.length < 500) break;
  }
  store.setItem(LS_PULL, maxServer);
  return { pushed: upserts.length, conflicts };
}

let running: Promise<void> | null = null;
let retry = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

export async function syncNow(): Promise<void> {
  if (!supabase) return;
  if (running) return running;
  if (!navigator.onLine) { useSync.setState({ status: 'offline' }); return; }
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) { useSync.setState({ status: 'idle' }); return; }
  useSync.setState({ status: 'syncing', error: undefined });
  running = (async () => {
    try {
      const r = await syncWith(supabase!, user.id);
      const now = Date.now();
      localStorage.setItem('repform.lastSync', String(now));
      useSync.setState({ status: 'idle', lastSync: now, conflicts: r.conflicts });
      retry = 0;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Sync failed';
      useSync.setState({ status: 'error', error: msg });
      // Exponential backoff: 5s, 10s, 20s … up to 5 min
      const delay = Math.min(300_000, 5000 * 2 ** retry++);
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => void syncNow(), delay);
    } finally { running = null; }
  })();
  return running;
}

export function startAutoSync() {
  if (!supabase) return;
  window.addEventListener('online', () => void syncNow());
  window.addEventListener('offline', () => useSync.setState({ status: 'offline' }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void syncNow(); });
  supabase.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_IN') void syncNow(); });
  void syncNow();
}

export function resetSyncCursors() { localStorage.removeItem(LS_PUSH); localStorage.removeItem(LS_PULL); localStorage.removeItem('repform.lastSync'); }
