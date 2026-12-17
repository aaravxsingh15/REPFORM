import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, ArchiveRestore, ChevronDown, ChevronUp, Copy, Folder, FolderPlus, LayoutList, MoreVertical, Pencil, Play, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { db, markDeleted } from '../db/db';
import type { Routine } from '../db/types';
import { Button, Card, Confirm, Empty, Header, IconButton, Page, Section, Sheet, Toggle, inputCls, toast } from '../components/ui';
import { MenuItem } from './Workout';
import { deleteRoutine, duplicateRoutine } from '../lib/routines';
import { useWorkout } from '../store/workout';
import { uid } from '../lib/id';
import { EXERCISE_MAP } from '../data/exercises';

export default function Routines() {
  const nav = useNavigate();
  const routines = useLiveQuery(() => db.routines.orderBy('order').toArray(), [], undefined);
  const folders = useLiveQuery(() => db.folders.orderBy('order').toArray(), [], []);
  const [q, setQ] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [menu, setMenu] = useState<Routine | null>(null);
  const [confirmDel, setConfirmDel] = useState<Routine | null>(null);
  const [folderEdit, setFolderEdit] = useState<{ id?: string; name: string } | null>(null);
  const [moveFor, setMoveFor] = useState<Routine | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const start = useWorkout((s) => s.start);
  const draft = useWorkout((s) => s.draft);

  const filtered = useMemo(() => (routines ?? []).filter((r) => r.archived === showArchived && (!q || r.name.toLowerCase().includes(q.toLowerCase()) || r.exercises.some((e) => EXERCISE_MAP.get(e.exerciseId)?.name.toLowerCase().includes(q.toLowerCase())))), [routines, q, showArchived]);
  const groups: { id: string | null; name: string }[] = [...folders.map((f) => ({ id: f.id, name: f.name })), { id: null, name: 'My routines' }];

  const move = async (r: Routine, dir: -1 | 1) => {
    const list = filtered.filter((x) => (x.folderId ?? null) === (r.folderId ?? null));
    const i = list.findIndex((x) => x.id === r.id); const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const a = list[i], b = list[j]; const now = Date.now();
    await db.transaction('rw', db.routines, async () => { await db.routines.update(a.id, { order: b.order, updatedAt: now }); await db.routines.update(b.id, { order: a.order, updatedAt: now }); });
  };
  const startRoutine = async (r: Routine) => {
    if (draft) { toast('Finish or discard your current workout first.'); nav('/workout'); return; }
    if (!r.exercises.length) { toast('Add exercises to this routine first.'); return; }
    await start({ routine: r }); nav('/workout');
  };

  return (
    <>
      <Header title="Routines" right={<><IconButton label="New folder" onClick={() => setFolderEdit({ name: '' })}><FolderPlus size={20} /></IconButton><IconButton label="New routine" onClick={() => nav('/routines/new')}><Plus size={22} /></IconButton></>} />
      <Page>
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Button onClick={() => nav('/programs')}><LayoutList size={18} />Programs</Button>
          <Button onClick={() => nav('/builder')}><Sparkles size={18} />Plan builder</Button>
        </div>
        <div className="relative mb-2"><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className={`${inputCls} pl-10`} placeholder="Search routines" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search routines" /></div>
        <Toggle label="Show archived" checked={showArchived} onChange={setShowArchived} />
        {routines && !routines.length && <Empty icon={<LayoutList size={32} />} title="No routines yet" body="Create your own, import a program, or generate one with the builder." action={<Button variant="primary" onClick={() => nav('/routines/new')}><Plus size={18} />New routine</Button>} />}
        {groups.map((g) => {
          const list = filtered.filter((r) => (r.folderId ?? null) === g.id);
          if (!list.length && (g.id === null || q)) return null;
          const key = g.id ?? 'none';
          return (
            <Section key={key} title={g.name} action={<div className="flex items-center">
              {g.id && <IconButton label={`Rename ${g.name}`} onClick={() => setFolderEdit({ id: g.id!, name: g.name })}><Pencil size={16} /></IconButton>}
              <IconButton label={collapsed[key] ? 'Expand' : 'Collapse'} onClick={() => setCollapsed({ ...collapsed, [key]: !collapsed[key] })}>{collapsed[key] ? <ChevronDown size={18} /> : <ChevronUp size={18} />}</IconButton></div>}>
              {!collapsed[key] && (list.length ? (
                <div className="space-y-2">
                  {list.map((r) => (
                    <Card key={r.id} className="p-3">
                      <div className="flex items-start gap-2">
                        <Link to={`/routines/${r.id}`} className="min-w-0 flex-1 py-1">
                          <div className="truncate font-semibold">{r.name}</div>
                          <div className="line-clamp-2 text-xs text-muted">{r.exercises.map((e) => EXERCISE_MAP.get(e.exerciseId)?.name ?? 'Custom exercise').join(', ') || 'No exercises'}</div>
                        </Link>
                        <IconButton label={`Options for ${r.name}`} onClick={() => setMenu(r)}><MoreVertical size={20} /></IconButton>
                      </div>
                      {!r.archived && <Button variant="primary" size="sm" className="mt-2 w-full" onClick={() => void startRoutine(r)}><Play size={16} fill="currentColor" />Start</Button>}
                    </Card>
                  ))}
                </div>
              ) : <div className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Empty folder</div>)}
            </Section>
          );
        })}
      </Page>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name}>
        {menu && <div className="grid gap-1">
          <MenuItem icon={<Pencil size={18} />} label="Edit" to={`/routines/${menu.id}`} />
          <MenuItem icon={<Copy size={18} />} label="Duplicate" onClick={async () => { await duplicateRoutine(menu.id); setMenu(null); toast('Routine duplicated'); }} />
          <MenuItem icon={<Folder size={18} />} label="Move to folder" onClick={() => { setMoveFor(menu); setMenu(null); }} />
          <MenuItem icon={<ChevronUp size={18} />} label="Move up" onClick={() => { void move(menu, -1); setMenu(null); }} />
          <MenuItem icon={<ChevronDown size={18} />} label="Move down" onClick={() => { void move(menu, 1); setMenu(null); }} />
          <MenuItem icon={menu.archived ? <ArchiveRestore size={18} /> : <Archive size={18} />} label={menu.archived ? 'Unarchive' : 'Archive'} onClick={async () => { await db.routines.update(menu.id, { archived: !menu.archived, updatedAt: Date.now() }); setMenu(null); }} />
          <MenuItem icon={<Trash2 size={18} />} label="Delete" danger onClick={() => { setConfirmDel(menu); setMenu(null); }} />
        </div>}
      </Sheet>
      <Confirm open={!!confirmDel} onClose={() => setConfirmDel(null)} danger title={`Delete ${confirmDel?.name}?`} confirmLabel="Delete" body="Past workouts that used this routine keep their own copy and are not affected." onConfirm={() => { if (confirmDel) void deleteRoutine(confirmDel.id); }} />
      <Sheet open={!!moveFor} onClose={() => setMoveFor(null)} title="Move to folder">
        <div className="grid gap-1">
          {[{ id: null as string | null, name: 'No folder' }, ...folders].map((f) => <MenuItem key={f.id ?? 'none'} icon={<Folder size={18} />} label={f.name} onClick={async () => { if (moveFor) await db.routines.update(moveFor.id, { folderId: f.id, updatedAt: Date.now() }); setMoveFor(null); }} />)}
        </div>
      </Sheet>
      <FolderSheet edit={folderEdit} onClose={() => setFolderEdit(null)} />
    </>
  );
}

function FolderSheet({ edit, onClose }: { edit: { id?: string; name: string } | null; onClose: () => void }) {
  const [name, setName] = useState('');
  const [confirm, setConfirm] = useState(false);
  const open = !!edit;
  if (open && name === '' && edit.name) setName(edit.name);
  const close = () => { setName(''); onClose(); };
  const save = async () => {
    const n = name.trim().slice(0, 60); if (!n) return;
    const now = Date.now();
    if (edit?.id) await db.folders.update(edit.id, { name: n, updatedAt: now });
    else await db.folders.add({ id: uid(), name: n, order: (await db.folders.count()) + 1, createdAt: now, updatedAt: now });
    close();
  };
  return (
    <>
      <Sheet open={open} onClose={close} title={edit?.id ? 'Rename folder' : 'New folder'} footer={<div className="flex gap-2">{edit?.id && <Button variant="danger" onClick={() => setConfirm(true)}><Trash2 size={18} /></Button>}<Button variant="primary" className="flex-1" onClick={save}>Save</Button></div>}>
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Folder name" autoFocus maxLength={60} />
      </Sheet>
      <Confirm open={confirm} onClose={() => setConfirm(false)} danger title="Delete folder?" confirmLabel="Delete folder" body="Routines inside will be kept and moved out of the folder."
        onConfirm={async () => { const id = edit!.id!; await db.transaction('rw', db.folders, db.routines, db.tombstones, async () => { await db.routines.where('folderId').equals(id).modify({ folderId: null, updatedAt: Date.now() }); await db.folders.delete(id); await markDeleted('folders', id); }); close(); }} />
    </>
  );
}
