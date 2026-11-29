/* Desktop (Electron) integration: notes live as plain files in Documents/Mark My Words.

   Layout on disk:  <Project>/<file>  and  <Project>/<Folder>/<file>
   The folder is the source of truth. It is read on launch and whenever the window regains
   focus, so changes made in other apps show up. Edits in the app are written back a moment
   after you stop typing. Renames move the file, and Move to Trash sends it to the system Trash. */
import { FileDoc, Folder, Item, Project, WELCOME_ID, useStore, walk } from '../store';
import { exportCurrent } from '../actions';
import { PROJ_COLORS } from '../theme/tokens';
import { cleanName, extOf } from './text';
import { desktop } from './platform';

type Disk = Record<string, { rel: string; content: string }>; // file id → what is on disk
let written: Disk = {};
let root = '', sep = '\\';
let queue: Promise<unknown> = Promise.resolve();
let timer: ReturnType<typeof setTimeout> | undefined;
let applying = false;
let started = false;
let seq = 0;

const enqueue = (fn: () => Promise<unknown>) => (queue = queue.then(fn).catch(e => {
  console.warn('[desktop sync]', e);
  useStore.getState().toast(String(e?.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''));
}));

/** Where each file should live, from the current projects tree. */
function desired(): { files: Disk; dirs: string[] } {
  const s = useStore.getState(); const files: Disk = {}; const dirs: string[] = []; const claimed = new Set<string>();
  for (const p of s.projects) {
    const pdir = cleanName(p.name) || 'Untitled Project'; dirs.push(pdir);
    const add = (items: Item[], base: string) => {
      for (const it of items) {
        if (typeof it === 'string') {
          const f = s.files[it]; if (!f) continue;
          const rel = `${base}/${cleanName(f.name) || 'Untitled.md'}`;
          if (claimed.has(rel.toLowerCase())) continue; // never let two notes share one file
          claimed.add(rel.toLowerCase()); files[it] = { rel, content: f.content };
        } else { const d = `${base}/${cleanName(it.folder) || 'Folder'}`; dirs.push(d); add(it.items, d); }
      }
    };
    add(p.items, pdir);
  }
  return { files, dirs };
}

/** Writes app changes to disk: new files, edits, renames and deletions. */
function flush() {
  return enqueue(async () => {
    if (!desktop) return;
    const want = desired();
    const inTree = new Set<string>(); useStore.getState().projects.forEach(p => walk(p.items, id => inTree.add(id)));
    for (const d of want.dirs) await desktop.mkdir(d);
    for (const [id, prev] of Object.entries(written)) {
      if (!inTree.has(id)) { await desktop.trash(prev.rel); delete written[id]; } // moved to Trash in the app
    }
    for (const [id, w] of Object.entries(want.files)) {
      const prev = written[id];
      if (prev && prev.rel !== w.rel) { await desktop.rename(prev.rel, w.rel); written[id] = { rel: w.rel, content: prev.content }; }
      if (!written[id] || written[id].content !== w.content) { await desktop.write(w.rel, w.content); written[id] = { ...w }; }
    }
  });
}
function schedule() { clearTimeout(timer); timer = setTimeout(flush, 400); }

/** Rebuilds projects and files from the folder, keeping ids, colours and open state where it can. */
async function loadFromDisk(first: boolean) {
  if (!desktop) return;
  const lib = await desktop.loadLibrary(); root = lib.root; sep = lib.sep;
  const s = useStore.getState();

  if (first && lib.entries.length === 0) { written = {}; await flush(); return; } // empty folder: save the samples

  const byRel = new Map<string, string>(); // lower-case rel → existing id
  for (const [id, w] of Object.entries({ ...desired().files, ...written })) byRel.set(w.rel.toLowerCase(), id);
  const files: Record<string, FileDoc> = {}; const nextWritten: Disk = {};
  const take = (rel: string): string | null => {
    const e = lib.entries.find(x => x.rel === rel); if (!e) return null;
    const old = byRel.get(rel.toLowerCase());
    const id = old && s.files[old] ? old : `d${++seq}_${Date.now().toString(36)}`;
    const local = s.files[id]; const unsynced = local && written[id] && local.content !== written[id].content;
    const name = rel.split('/').pop()!;
    files[id] = { id, name, ext: extOf(name), content: unsynced ? local.content : e.content, mtime: e.mtime };
    nextWritten[id] = { rel, content: e.content };
    return id;
  };
  const order = <T,>(names: string[], known: T[], key: (t: T) => string) => {
    const pos = new Map(known.map((k, i) => [key(k).toLowerCase(), i]));
    return [...names].sort((a, b) => (pos.get(a.toLowerCase()) ?? 1e6) - (pos.get(b.toLowerCase()) ?? 1e6) || a.localeCompare(b));
  };

  const topDirs = lib.dirs.filter(d => !d.includes('/'));
  const projects: Project[] = order(topDirs, s.projects, p => cleanName(p.name)).map((dir, i) => {
    const old = s.projects.find(p => cleanName(p.name).toLowerCase() === dir.toLowerCase());
    const oldItems = old?.items || [];
    const oldName = (it: Item) => (typeof it === 'string' ? s.files[it]?.name || '' : it.folder);
    const folders = lib.dirs.filter(d => d.startsWith(dir + '/'));
    const loose = lib.entries.filter(e => e.rel.startsWith(dir + '/') && e.rel.split('/').length === 2).map(e => e.rel.split('/')[1]);
    const names = order([...folders.map(f => f.split('/')[1] + '/'), ...loose], oldItems, it => oldName(it) + (typeof it === 'string' ? '' : '/'));
    const items: Item[] = names.map(n => {
      if (!n.endsWith('/')) return take(`${dir}/${n}`);
      const fname = n.slice(0, -1);
      const of = oldItems.find((it): it is Folder => typeof it !== 'string' && it.folder.toLowerCase() === fname.toLowerCase());
      const inner = lib.entries.filter(e => e.rel.startsWith(`${dir}/${fname}/`)).map(e => e.rel.split('/')[2]);
      const fItems = order(inner, of?.items || [], it => oldName(it)).map(x => take(`${dir}/${fname}/${x}`)).filter((x): x is string => !!x);
      return { folder: fname, id: of?.id || `fo${++seq}_${Date.now().toString(36)}`, open: of?.open ?? true, items: fItems } as Folder;
    }).filter((x): x is Item => !!x);
    return { id: old?.id || `p${++seq}_${Date.now().toString(36)}`, name: old?.name || dir, color: old?.color || PROJ_COLORS[i % PROJ_COLORS.length], open: old?.open ?? true, items };
  });

  const ids = new Set(Object.keys(files));
  let cur = s.cur;
  if (!ids.has(cur)) { cur = ''; projects.forEach(p => walk(p.items, x => { if (!cur) cur = x; })); }
  const unchanged = s.files[s.cur]?.content === files[s.cur]?.content && JSON.stringify(s.projects) === JSON.stringify(projects) && Object.keys(s.files).length === ids.size;
  written = nextWritten;
  if (unchanged && !first) return;
  applying = true;
  useStore.setState({
    projects, files, cur: cur || s.cur,
    pinned: s.pinned.filter(x => ids.has(x)), recents: s.recents.filter(x => ids.has(x)),
    ...(cur !== s.cur ? { sel: { start: 0, end: 0 }, forcedSel: { start: 0, end: 0, n: Date.now() } } : {}),
  });
  applying = false;
  schedule(); // write back any edits made locally that were newer than the disk copy
}

/** Starts file sync. Call once after the persisted state has loaded. */
export async function startDesktop() {
  if (!desktop || started) return; started = true;
  try { await loadFromDisk(true); } catch (e) { console.warn('[desktop] load failed', e); }
  let prev = useStore.getState();
  useStore.subscribe(s => {
    if (applying) { prev = s; return; }
    if (s.files !== prev.files || s.projects !== prev.projects) schedule();
    prev = s;
  });
  window.addEventListener('focus', () => { clearTimeout(timer); flush(); enqueue(() => loadFromDisk(false)); });
  window.addEventListener('beforeunload', () => { clearTimeout(timer); flush(); });
  desktop.onCommand(runCommand);
}

export const notesRoot = () => root;
export const absPath = (id: string) => { const w = written[id]; return w ? root + sep + w.rel.split('/').join(sep) : ''; };
export const revealFile = (id: string) => desktop?.reveal(written[id]?.rel || '');
export const revealRoot = () => desktop?.reveal('');

/* ---------- menu commands from the main process ---------- */
function runCommand(cmd: string) {
  const s = useStore.getState();
  const map: Record<string, () => void> = {
    newNote: () => s.newNote(), newProject: () => s.setOverlay('np', true), palette: () => s.setOverlay('palette', true),
    exportSource: () => exportCurrent('source'), exportHtml: () => exportCurrent('html'), exportPdf: () => exportCurrent('pdf'),
    revealRoot: () => { revealRoot(); },
    undo: s.undo, redo: s.redo, bold: () => s.wrapSel('**'), italic: () => s.wrapSel('*'), task: s.toggleTaskLine,
    write: () => s.setMode('write'), split: () => s.setMode('split'), read: () => s.setMode('read'),
    sidebar: () => s.toggleSidebar(), assistant: () => s.toggleInspector(), focus: () => s.toggleFocus(),
    light: () => s.setS({ theme: 'light' }), dark: () => s.setS({ theme: 'dark' }), auto: () => s.setS({ theme: 'auto' }),
    settings: () => s.openSettings(), shortcuts: () => s.setOverlay('hud', true), welcome: () => s.setOverlay('welcome', true),
    guide: () => { const id = Object.values(s.files).find(f => f.name === 'Welcome.md')?.id || WELCOME_ID; s.openFile(id); }, about: () => s.toast('Mark My Words 1.0 · free and open source'),
  };
  map[cmd]?.();
}
