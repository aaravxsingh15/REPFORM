import { beforeEach, describe, expect, it } from 'vitest';
import { db, markDeleted } from '../db/db';
import { syncWith } from './sync';

// Minimal in-memory stand-in for the Supabase table API, enforcing per-user isolation like RLS.
function fakeClient(server: Map<string, Record<string, unknown>>, userId: string) {
  let clock = 0;
  const visible = () => [...server.values()].filter((r) => r.user_id === userId);
  const q = (rows: Record<string, unknown>[]) => {
    const b = {
      rows,
      select() { return b; },
      in(col: string, vals: string[]) { b.rows = b.rows.filter((r) => vals.includes(r[col] as string)); return b; },
      gt(col: string, v: string) { b.rows = b.rows.filter((r) => (r[col] as string) > v); return b; },
      order(col: string) { b.rows = [...b.rows].sort((x, y) => String(x[col]).localeCompare(String(y[col]))); return b; },
      range(a: number, z: number) { return Promise.resolve({ data: b.rows.slice(a, z + 1), error: null }); },
      then(res: (v: unknown) => void) { res({ data: b.rows, error: null }); },
    };
    return b;
  };
  return {
    from: () => ({
      select: () => q(visible()),
      upsert: (rows: Record<string, unknown>[]) => {
        for (const r of rows) {
          if (r.user_id !== userId) return Promise.resolve({ error: new Error('RLS violation') });
          server.set(`${r.user_id}:${r.table_name}:${r.id}`, { ...r, server_updated_at: new Date(Date.UTC(2026, 0, 1, 0, 0, ++clock)).toISOString() });
        }
        return Promise.resolve({ error: null });
      },
    }),
  } as never;
}
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const tick = () => new Promise((r) => setTimeout(r, 5));
const R = (id: string, updatedAt: number, name = id) => ({ id, name, order: 0, archived: false, exercises: [], createdAt: 1, updatedAt });

beforeEach(async () => { await db.delete(); await db.open(); });

describe('sync', () => {
  it('pushes, pulls to a second device, resolves conflicts by newest and syncs deletions', async () => {
    const server = new Map<string, Record<string, unknown>>();
    const devA = mem(), devB = mem();
    await db.routines.add(R('r1', Date.now(), 'A original'));
    await syncWith(fakeClient(server, 'u1'), 'u1', devA);
    expect(server.size).toBe(1);

    // device B (fresh local DB) pulls
    await db.delete(); await db.open();
    await syncWith(fakeClient(server, 'u1'), 'u1', devB);
    expect((await db.routines.get('r1'))!.name).toBe('A original');

    // B edits newer; server copy is older -> B wins
    await tick(); const bEdit = Date.now();
    await db.routines.put(R('r1', bEdit, 'B edit'));
    await syncWith(fakeClient(server, 'u1'), 'u1', devB);
    expect([...server.values()][0].updated_at).toBe(bEdit);

    // stale write from another device is rejected as a conflict
    await db.routines.put(R('r1', bEdit - 3, 'stale'));
    const r = await syncWith(fakeClient(server, 'u1'), 'u1', { getItem: () => null, setItem: () => {} });
    expect(r.conflicts).toBeGreaterThan(0);
    expect([...server.values()][0].updated_at).toBe(bEdit);

    // deletion propagates
    await tick(); await db.routines.delete('r1'); await markDeleted('routines', 'r1');
    await syncWith(fakeClient(server, 'u1'), 'u1', devB);
    expect([...server.values()][0].deleted).toBe(true);
  });

  it('isolates accounts', async () => {
    const server = new Map<string, Record<string, unknown>>();
    await db.routines.add(R('secret', Date.now()));
    await syncWith(fakeClient(server, 'u1'), 'u1', mem());
    await db.delete(); await db.open();
    await syncWith(fakeClient(server, 'u2'), 'u2', mem());
    expect(await db.routines.count()).toBe(0);
  });
});
