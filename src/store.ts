import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Dimensions } from 'react-native';
import { AccentKey, EditorTheme, GlassLevel, PROJ_COLORS, ThemeName } from './theme/tokens';
import { FontKey } from './theme/fonts';
import { Ext, cleanName, countWords, extOf, fmt, lineStart, paraAround, uniqueName } from './lib/text';
import { Issue, answer, continueFor, findIssues, keyPoints, summary, tighten, titlesFor } from './lib/assistant';
import { assistantName, kbd } from './lib/platform';
import * as Seed from './data/seed';

/* ---------- types ---------- */
export interface FileDoc { id: string; name: string; ext: Ext; content: string; mtime: number }
export interface Folder { folder: string; id: string; open: boolean; items: Item[] }
export type Item = string | Folder;
export interface Project { id: string; name: string; color: string; open: boolean; items: Item[] }
export type Mode = 'write' | 'split' | 'read';
export type ITab = 'ai' | 'info';
export type SettingsTab = 'general' | 'appearance' | 'editor' | 'ai' | 'files';
export interface Sel { start: number; end: number }

export interface Settings {
  theme: ThemeName; accent: AccentKey; font: FontKey; pfont: FontKey; wsize: number; psize: number; measure: number;
  glass: GlassLevel; ed: EditorTheme; autopair: boolean; lists: boolean; smartq: boolean; spell: boolean;
  typewriter: boolean; hideTb: boolean; dim: boolean; recentsOn: boolean; launch: 'last' | 'new'; newExt: 'md' | 'txt';
}
export const DEF: Settings = {
  theme: 'auto', accent: 'ink', font: 'newsreader', pfont: 'sans', wsize: 17, psize: 16, measure: 68, glass: 'full', ed: 'default',
  autopair: true, lists: true, smartq: true, spell: true, typewriter: false, hideTb: true, dim: true, recentsOn: true, launch: 'last', newExt: 'md',
};

export type MenuItem = '-' | { header: string } | { label: string; run?: () => void; sc?: string; check?: boolean; tag?: string };
export interface MenuState { items: MenuItem[]; x: number; y: number; width?: number; above?: boolean; n: number }
export interface ToastState { msg: string; action?: { label: string; run: () => void }; n: number }

export type AiBody =
  | { k: 'text'; text: string; quote: boolean; primary: boolean }
  | { k: 'list'; items: string[] }
  | { k: 'issues'; issues: Issue[]; fixed: boolean[]; all: boolean }
  | { k: 'note'; text: string }
  | { k: 'concise'; out: string; cut: number; from: string; replaced: boolean }
  | { k: 'continue'; text: string }
  | { k: 'title'; opts: string[] };
export type AiMsg = { id: number; role: 'user'; text: string } | { id: number; role: 'ai'; pending: boolean; body: AiBody };
export type AiAction = 'summarize' | 'keypoints' | 'proofread' | 'concise' | 'continue' | 'title';
export const AI_LABEL: Record<AiAction, string> = { summarize: 'Summarize', keypoints: 'Key points', proofread: 'Proofread', concise: 'Make concise', continue: 'Continue writing', title: 'Suggest a title' };

interface Snap { content: string; sel: Sel }
interface Hist { past: Snap[]; future: Snap[]; t: number }

interface Persisted {
  settings: Settings;
  mode: Mode; sidebar: boolean; insp: boolean; itab: ITab;
  files: Record<string, FileDoc>; projects: Project[]; pinned: string[]; recents: string[];
  secOpen: { pinned: boolean; recents: boolean; projects: boolean };
  cur: string; fseq: number; onboarded: boolean;
}
interface Transient {
  hydrated: boolean;
  focus: boolean; drawer: boolean; focusHint: number;
  sel: Sel; forcedSel: (Sel & { n: number }) | null; editorFocused: boolean; typing: boolean; saved: boolean; statMode: 0 | 1;
  renaming: string | null; csvSort: { col: number; dir: 1 | -1 };
  palette: boolean; np: boolean; hud: boolean; settingsOpen: boolean; settingsTab: SettingsTab; welcome: boolean;
  menu: MenuState | null; notice: ToastState | null;
  ai: AiMsg[]; jump: { line: number; n: number } | null;
  history: Record<string, Hist>;
}
interface Actions {
  setS: (p: Partial<Settings>) => void;
  openFile: (id: string, opts?: { keepDrawer?: boolean }) => void;
  setMode: (m: Mode) => void;
  toggleSidebar: (v?: boolean) => void; setDrawer: (v: boolean) => void;
  toggleInspector: (v?: boolean) => void; setITab: (t: ITab) => void; toggleFocus: (v?: boolean) => void;
  typed: (text: string) => void; setSel: (s: Sel) => void; setEditorFocused: (v: boolean) => void; setTyping: (v: boolean) => void;
  edit: (start: number, end: number, text: string, sel?: Sel) => void;
  replaceAll: (content: string, sel?: Sel) => void;
  wrapSel: (a: string, b?: string) => void; toggleTaskLine: () => void; toggleTaskAt: (line: number) => void; indent: (out?: boolean) => void;
  undo: () => void; redo: () => void;
  newNote: (projId?: string | null, name?: string) => void;
  createProject: (name: string, color: string, readme: boolean) => void;
  startRename: (id: string) => void; commitRename: (v: string) => void; cancelRename: () => void;
  trashFile: (id: string) => void; togglePin: (id: string) => void;
  toggleSec: (k: keyof Persisted['secOpen']) => void; toggleProject: (id: string) => void; toggleFolder: (id: string) => void;
  toast: (msg: string, action?: ToastState['action']) => void; hideToast: () => void;
  showMenu: (items: MenuItem[], x: number, y: number, width?: number, above?: boolean) => void; closeMenu: () => void;
  setOverlay: (k: 'palette' | 'np' | 'hud' | 'welcome', v: boolean) => void;
  openSettings: (tab?: SettingsTab) => void; closeSettings: () => void;
  startWriting: (instant?: boolean) => void;
  aiRun: (a: AiAction) => void; aiAsk: (q: string) => void; aiFix: (msg: number, i: number) => void; aiFixAll: (msg: number) => void;
  aiReplace: (msg: number) => void; aiUseTitle: (t: string) => void; insertBelow: (md: string) => void; insertAtCursor: (text: string) => void;
  jumpToLine: (n: number) => void; setCsvSort: (col: number) => void; setStatMode: () => void;
  resetAll: () => void;
}
export type Store = Persisted & Transient & Actions;

/* ---------- seed ---------- */
function seedState(): Persisted {
  const files: Record<string, FileDoc> = {}; let fseq = 0;
  const today = new Date(); today.setHours(9, 0, 0, 0);
  const F = (name: string, content: string) => { const id = 'f' + (++fseq); files[id] = { id, name, ext: extOf(name), content, mtime: today.getTime() + (10 + fseq * 3) * 60000 }; return id; };
  const projects: Project[] = [
    { id: 'p1', name: 'Getting Started', color: '#3654D6', open: true, items: [F('Welcome.md', kbd(Seed.DOC_WELCOME))] },
    { id: 'p2', name: 'The Lighthouse Keeper', color: '#D2416A', open: true, items: [
      { folder: 'Chapters', id: 'fo1', open: true, items: [F('01 Arrival.md', Seed.DOC_CH1), F('02 The Lamp.md', Seed.DOC_CH2)] },
      F('Characters.md', Seed.DOC_CHARS), F('ideas.txt', Seed.DOC_IDEAS)] },
    { id: 'p3', name: 'Aurora Launch', color: '#14936F', open: true, items: [F('Plan.md', Seed.DOC_PLAN), F('Meeting notes.md', Seed.DOC_MEET), F('budget.csv', Seed.DOC_CSV), F('config.json', Seed.DOC_JSON)] },
  ];
  const compact = Dimensions.get('window').width < 760;
  return {
    settings: { ...DEF },
    mode: compact ? 'write' : 'split', sidebar: true, insp: false, itab: 'ai',
    files, projects, pinned: ['f1', 'f6'], recents: ['f6', 'f2', 'f8'],
    secOpen: { pinned: true, recents: false, projects: true },
    cur: WELCOME_ID, fseq, onboarded: false,
  };
}
export const WELCOME_ID = 'f1';

/* ---------- tree helpers ---------- */
export function walk(items: Item[], fn: (id: string, parent?: Folder) => void, parent?: Folder) {
  for (const it of items) { if (typeof it === 'string') fn(it, parent); else walk(it.items, fn, it); }
}
export function projOf(projects: Project[], fid: string): { p: Project; folder?: Folder } | null {
  for (const p of projects) { let hit: { p: Project; folder?: Folder } | null = null; walk(p.items, (id, par) => { if (id === fid) hit = { p, folder: par }; }); if (hit) return hit; }
  return null;
}
export const pathOf = (projects: Project[], files: Record<string, FileDoc>, fid: string) => {
  const h = projOf(projects, fid); const f = files[fid]; if (!f) return '';
  return h ? `Mark My Words/${h.p.name}${h.folder ? '/' + h.folder.folder : ''}/${f.name}` : f.name;
};
export const countFiles = (items: Item[]) => { let n = 0; walk(items, () => n++); return n; };
const cloneProjects = (ps: Project[]): Project[] => JSON.parse(JSON.stringify(ps));
function findFolder(projects: Project[], id: string): Folder | null {
  let hit: Folder | null = null;
  const rec = (items: Item[]) => { for (const it of items) if (typeof it !== 'string') { if (it.id === id) hit = it; rec(it.items); } };
  projects.forEach(p => rec(p.items)); return hit;
}

/* ---------- storage: debounced so typing doesn't write on every keystroke ---------- */
const pending: Record<string, string> = {}; let flushT: ReturnType<typeof setTimeout> | undefined;
export const flushStorage = () => { const e = Object.entries(pending); e.forEach(([k]) => delete pending[k]); return Promise.all(e.map(([k, v]) => AsyncStorage.setItem(k, v))); };
const storage: StateStorage = {
  getItem: k => AsyncStorage.getItem(k),
  setItem: (k, v) => { pending[k] = v; clearTimeout(flushT); flushT = setTimeout(flushStorage, 500); },
  removeItem: k => AsyncStorage.removeItem(k),
};

const PAIRS: Record<string, string> = { '*': '*', '_': '_', '`': '`', '(': ')', '[': ']', '"': '"', '~': '~' };
let saveT: ReturnType<typeof setTimeout> | undefined;
let aiSeq = 0;

export const useStore = create<Store>()(persist((set, get) => {
  const cur = () => get().files[get().cur];

  /** Writes new content for the current file, records undo history and schedules "Saved". */
  const commit = (content: string, sel: Sel | null, record: 'always' | 'coalesce' | 'none') => {
    const s = get(); const f = s.files[s.cur]; if (!f) return;
    const h: Hist = s.history[f.id] ? { ...s.history[f.id] } : { past: [], future: [], t: 0 };
    const now = Date.now();
    if (record === 'always' || (record === 'coalesce' && now - h.t > 1000)) {
      h.past = [...h.past.slice(-99), { content: f.content, sel: s.sel }]; h.future = [];
    }
    h.t = record === 'coalesce' ? now : 0;
    set({
      files: { ...s.files, [f.id]: { ...f, content } },
      history: { ...s.history, [f.id]: h },
      saved: false,
      ...(sel ? { forcedSel: { ...sel, n: now }, sel } : {}),
    });
    clearTimeout(saveT);
    saveT = setTimeout(() => { const st = get(); const ff = st.files[f.id]; if (ff) set({ saved: true, files: { ...st.files, [f.id]: { ...ff, mtime: Date.now() } } }); }, 900);
  };

  const target = () => {
    const s = get(), v = cur()?.content || '';
    const { start, end } = s.sel;
    if (end > start && v.slice(start, end).trim()) return { text: v.slice(start, end), s: start, e: end, sel: true };
    return { text: v, s: 0, e: v.length, sel: false };
  };

  const pushAi = (body: AiBody) => {
    const id = ++aiSeq;
    set(s => ({ ai: [...s.ai, { id, role: 'ai', pending: true, body }] }));
    setTimeout(() => set(s => ({ ai: s.ai.map(m => (m.id === id && m.role === 'ai' ? { ...m, pending: false } : m)) })), 700);
  };
  const patchAi = (id: number, fn: (b: AiBody) => AiBody) => set(s => ({ ai: s.ai.map(m => (m.id === id && m.role === 'ai' ? { ...m, body: fn(m.body) } : m)) }));
  const applyFix = (is: Issue): boolean => {
    const v = cur()?.content || ''; const at = v.indexOf(is.from, Math.max(0, is.at - 40));
    if (at < 0) return false;
    get().edit(at, at + is.from.length, is.to); return true;
  };

  return {
    ...seedState(),
    hydrated: false,
    focus: false, drawer: false, focusHint: 0,
    sel: { start: 0, end: 0 }, forcedSel: null, editorFocused: false, typing: false, saved: true, statMode: 0,
    renaming: null, csvSort: { col: -1, dir: 1 },
    palette: false, np: false, hud: false, settingsOpen: false, settingsTab: 'appearance', welcome: false,
    menu: null, notice: null, ai: [], jump: null, history: {},

    setS: p => set(s => ({ settings: { ...s.settings, ...p } })),

    openFile: (id, opts = {}) => {
      const s = get(); if (!s.files[id]) return;
      set({
        cur: id, csvSort: { col: -1, dir: 1 }, recents: [id, ...s.recents.filter(x => x !== id)].slice(0, 8),
        sel: { start: 0, end: 0 }, forcedSel: { start: 0, end: 0, n: Date.now() }, saved: true,
        drawer: opts.keepDrawer ? s.drawer : false,
      });
    },
    setMode: m => set({ mode: m }),
    toggleSidebar: v => set(s => ({ focus: false, sidebar: typeof v === 'boolean' ? v : !s.sidebar })),
    setDrawer: v => set({ drawer: v }),
    toggleInspector: v => set(s => ({ focus: false, insp: typeof v === 'boolean' ? v : !s.insp })),
    setITab: t => set({ itab: t }),
    toggleFocus: v => set(s => { const f = typeof v === 'boolean' ? v : !s.focus; return { focus: f, focusHint: f ? Date.now() : 0, drawer: false }; }),

    setSel: sel => { const s = get(); if (s.sel.start !== sel.start || s.sel.end !== sel.end) set({ sel }); },
    setEditorFocused: v => set({ editorFocused: v }),
    setTyping: v => { if (get().typing !== v) set({ typing: v }); },

    /* Typing. The change is diffed against the previous text so the same rules work on every
       platform (web keydown, iOS and Android text input): wrap a selection when a pair character
       replaces it, continue lists on Return, and smart quotes. */
    typed: text => {
      const s = get(); const f = cur(); if (!f) return;
      const prev = f.content; const S = s.settings;
      if (text === prev) return;
      let p = 0; const max = Math.min(prev.length, text.length);
      while (p < max && prev[p] === text[p]) p++;
      let q = 0; while (q < max - p && prev[prev.length - 1 - q] === text[text.length - 1 - q]) q++;
      let rl = prev.length - q - p; const insLen = text.length - q - p;
      let ins = text.slice(p, p + insLen);
      // Prefer the caret position when the diff is ambiguous (runs of identical characters).
      for (const c of [s.sel.start, s.sel.start - 1, s.sel.start - insLen]) {
        if (c >= 0 && c !== p && c <= prev.length) {
          const r = s.sel.end > s.sel.start ? s.sel.end - s.sel.start : rl;
          const cand = text.slice(c, c + insLen);
          if (prev.slice(0, c) + cand + prev.slice(c + r) === text) { p = c; rl = r; ins = cand; break; }
        }
      }
      const removed = prev.slice(p, p + rl);
      // 1. Wrap selection with a pair.
      if (S.autopair && rl > 0 && ins.length === 1 && PAIRS[ins]) {
        const out = prev.slice(0, p) + ins + removed + PAIRS[ins] + prev.slice(p + rl);
        commit(out, { start: p + 1, end: p + 1 + rl }, 'always'); return;
      }
      // 2. Continue lists and tasks on Return.
      if (S.lists && f.ext === 'md' && rl === 0 && ins === '\n') {
        const ls = prev.lastIndexOf('\n', p - 1) + 1, line = prev.slice(ls, p);
        const m = line.match(/^(\s*)([-*+]|(\d+)([.)]))(\s+)(\[[ xX]\]\s+)?/);
        if (m) {
          if (!line.slice(m[0].length).trim()) { const out = prev.slice(0, ls) + prev.slice(p); commit(out, { start: ls, end: ls }, 'always'); return; }
          const marker = m[3] ? (parseInt(m[3], 10) + 1) + m[4] : m[2];
          const add = '\n' + m[1] + marker + m[5] + (m[6] ? '[ ] ' : '');
          const out = prev.slice(0, p) + add + prev.slice(p);
          commit(out, { start: p + add.length, end: p + add.length }, 'always'); return;
        }
      }
      // 3. Smart quotes, outside inline code.
      if (S.smartq && (f.ext === 'md' || f.ext === 'txt') && rl === 0 && (ins === '"' || ins === "'")) {
        const ls = prev.lastIndexOf('\n', p - 1) + 1; const before = prev.slice(ls, p);
        const inCode = ((before.match(/`/g) || []).length % 2 === 1) || /^( {4}|\t)/.test(before);
        const fence = (prev.slice(0, ls).match(/^\s*```/gm) || []).length % 2 === 1;
        if (!inCode && !fence) {
          const pc = prev[p - 1];
          const open = !pc || /[\s([{“‘—–-]/.test(pc);
          const ch = ins === '"' ? (open ? '“' : '”') : (open ? '‘' : '’');
          const out = prev.slice(0, p) + ch + prev.slice(p);
          commit(out, { start: p + 1, end: p + 1 }, 'coalesce'); return;
        }
      }
      commit(text, null, 'coalesce');
    },

    edit: (start, end, text, sel) => {
      const v = cur()?.content ?? ''; const out = v.slice(0, start) + text + v.slice(end);
      commit(out, sel || { start: start + text.length, end: start + text.length }, 'always');
    },
    replaceAll: (content, sel) => commit(content, sel || get().sel, 'always'),

    wrapSel: (a, b = a) => {
      const { start: s, end: e } = get().sel; const v = cur()?.content ?? ''; const t = v.slice(s, e);
      get().edit(s, e, a + t + b, t ? { start: s + a.length, end: s + a.length + t.length } : { start: s + a.length, end: s + a.length });
    },
    toggleTaskLine: () => {
      const v = cur()?.content ?? ''; const s = get().sel.start;
      const ls = v.lastIndexOf('\n', s - 1) + 1; let le = v.indexOf('\n', s); if (le < 0) le = v.length;
      const line = v.slice(ls, le); let nl: string;
      if (/\[ \]/.test(line)) nl = line.replace('[ ]', '[x]');
      else if (/\[[xX]\]/.test(line)) nl = line.replace(/\[[xX]\]/, '[ ]');
      else { const m = line.match(/^(\s*)([-*+]\s+)?(.*)$/)!; nl = `${m[1]}- [ ] ${m[3]}`; }
      get().edit(ls, le, nl, { start: ls + nl.length, end: ls + nl.length });
    },
    toggleTaskAt: line => {
      const v = cur()?.content ?? ''; const L = v.split('\n'); if (L[line] == null) return;
      L[line] = /\[ \]/.test(L[line]) ? L[line].replace('[ ]', '[x]') : L[line].replace(/\[[xX]\]/, '[ ]');
      commit(L.join('\n'), null, 'always');
    },
    indent: out => { const { start, end } = get().sel; if (out) return; get().edit(start, end, '  '); },

    undo: () => {
      const s = get(); const f = cur(); if (!f) return; const h = s.history[f.id]; if (!h || !h.past.length) { get().toast('Nothing to undo'); return; }
      const snap = h.past[h.past.length - 1];
      set({ files: { ...s.files, [f.id]: { ...f, content: snap.content } }, history: { ...s.history, [f.id]: { past: h.past.slice(0, -1), future: [...h.future, { content: f.content, sel: s.sel }], t: 0 } }, forcedSel: { ...snap.sel, n: Date.now() }, sel: snap.sel });
    },
    redo: () => {
      const s = get(); const f = cur(); if (!f) return; const h = s.history[f.id]; if (!h || !h.future.length) return;
      const snap = h.future[h.future.length - 1];
      set({ files: { ...s.files, [f.id]: { ...f, content: snap.content } }, history: { ...s.history, [f.id]: { past: [...h.past, { content: f.content, sel: s.sel }], future: h.future.slice(0, -1), t: 0 } }, forcedSel: { ...snap.sel, n: Date.now() }, sel: snap.sel });
    },

    newNote: (projId, name) => {
      const s = get(); const projects = cloneProjects(s.projects);
      let p: Project; let folder: Folder | undefined;
      if (projId) p = projects.find(x => x.id === projId)!;
      else { const h = projOf(projects, s.cur); p = h ? h.p : projects[0]; folder = h?.folder; }
      if (!p) return;
      p.open = true;
      const ext = s.settings.newExt; const base = cleanName(name || '') || 'Untitled';
      const siblings = (folder ? folder.items : p.items).filter((x): x is string => typeof x === 'string').map(x => s.files[x]?.name || '');
      const nm = uniqueName(`${base}.${ext}`, siblings);
      const id = 'f' + (s.fseq + 1) + '_' + Date.now().toString(36);
      const content = name ? `# ${name}\n\n` : '';
      (folder ? folder.items : p.items).push(id);
      set({ fseq: s.fseq + 1, projects, files: { ...s.files, [id]: { id, name: nm, ext: extOf(nm), content, mtime: Date.now() } }, secOpen: { ...s.secOpen, projects: true } });
      get().openFile(id, { keepDrawer: true });
      if (get().mode === 'read') set({ mode: 'write' });
      if (!name) set({ renaming: id, drawer: true });
      else set({ forcedSel: { start: content.length, end: content.length, n: Date.now() }, sel: { start: content.length, end: content.length } });
    },
    createProject: (rawName, color, readme) => {
      const s = get(); const ext = s.settings.newExt;
      const name = uniqueName(cleanName(rawName) || 'Poems', s.projects.map(p => p.name));
      const id = 'f' + (s.fseq + 1) + '_' + Date.now().toString(36);
      const nm = readme ? 'README.md' : `Untitled.${ext}`; const content = readme ? `# ${name}\n\n` : '';
      set({
        fseq: s.fseq + 1, np: false,
        files: { ...s.files, [id]: { id, name: nm, ext: extOf(nm), content, mtime: Date.now() } },
        projects: [...s.projects, { id: 'p' + Date.now(), name, color, open: true, items: [id] }],
      });
      get().openFile(id);
      if (get().mode === 'read') set({ mode: 'write' });
      set({ forcedSel: { start: content.length, end: content.length, n: Date.now() }, sel: { start: content.length, end: content.length } });
      get().toast(`Created “${name}”`);
    },
    startRename: id => set({ renaming: id }),
    cancelRename: () => set({ renaming: null }),
    commitRename: v => {
      const s = get(); const id = s.renaming; if (!id) return; const f = s.files[id]; set({ renaming: null }); if (!f) return;
      v = cleanName(v); if (!v) return;
      if (!/\.[a-z0-9]+$/i.test(v)) v += '.' + s.settings.newExt;
      const h = projOf(s.projects, id); const list = h ? (h.folder ? h.folder.items : h.p.items) : [];
      v = uniqueName(v, list.filter((x): x is string => typeof x === 'string' && x !== id).map(x => s.files[x]?.name || ''));
      set({ files: { ...s.files, [id]: { ...f, name: v, ext: extOf(v) } } });
    },
    trashFile: id => {
      const s = get(); const projects = cloneProjects(s.projects); const h = projOf(projects, id); if (!h) return;
      const list = h.folder ? h.folder.items : h.p.items; const idx = list.indexOf(id); list.splice(idx, 1);
      const wasPinned = s.pinned.includes(id); const name = s.files[id].name;
      const parentId = h.folder ? h.folder.id : h.p.id; const isFolder = !!h.folder;
      set({ projects, pinned: s.pinned.filter(x => x !== id), recents: s.recents.filter(x => x !== id) });
      if (s.cur === id) { let next: string | null = null; projects.forEach(p => walk(p.items, x => { if (!next) next = x; })); if (next) get().openFile(next, { keepDrawer: true }); }
      get().toast(`Moved “${name}” to the Trash`, { label: 'Undo', run: () => {
        const st = get(); const ps = cloneProjects(st.projects);
        const target = isFolder ? findFolder(ps, parentId)?.items : ps.find(p => p.id === parentId)?.items;
        if (target) target.splice(Math.min(idx, target.length), 0, id); else ps[0]?.items.push(id);
        set({ projects: ps, pinned: wasPinned ? [...st.pinned, id] : st.pinned });
        get().openFile(id);
      } });
    },
    togglePin: id => set(s => ({ pinned: s.pinned.includes(id) ? s.pinned.filter(x => x !== id) : [...s.pinned, id] })),
    toggleSec: k => set(s => ({ secOpen: { ...s.secOpen, [k]: !s.secOpen[k] } })),
    toggleProject: id => set(s => ({ projects: s.projects.map(p => (p.id === id ? { ...p, open: !p.open } : p)) })),
    toggleFolder: id => { const ps = cloneProjects(get().projects); const f = findFolder(ps, id); if (f) { f.open = !f.open; set({ projects: ps }); } },

    toast: (msg, action) => set({ notice: { msg, action, n: Date.now() } }),
    hideToast: () => set({ notice: null }),
    showMenu: (items, x, y, width, above) => set({ menu: { items, x, y, width, above, n: Date.now() } }),
    closeMenu: () => set({ menu: null }),
    setOverlay: (k, v) => set({ [k]: v, menu: null } as any),
    openSettings: tab => set(s => ({ settingsOpen: true, settingsTab: tab || (s.settingsOpen ? s.settingsTab : 'appearance'), menu: null, palette: false })),
    closeSettings: () => set({ settingsOpen: false }),
    startWriting: instant => {
      const s = get();
      set({ welcome: false, onboarded: true });
      if (s.cur !== WELCOME_ID && s.files[WELCOME_ID]) get().openFile(WELCOME_ID);
      const v = get().files[get().cur]?.content || ''; const k = v.indexOf('**Your turn:**');
      if (k >= 0) { const end = v.indexOf('\n', k); const pos = end + 2; set({ forcedSel: { start: pos, end: pos, n: Date.now() }, sel: { start: pos, end: pos } }); }
      if (!instant) setTimeout(() => get().toast('Welcome.md is in Getting Started'), 380);
    },

    /* ---------- Assistant ---------- */
    aiRun: action => {
      const s = get(); const f = cur(); if (!f) return;
      if (!s.insp) set({ insp: true, focus: false });
      if (s.itab !== 'ai') set({ itab: 'ai' });
      const t = target();
      set(st => ({ ai: [...st.ai, { id: ++aiSeq, role: 'user', text: AI_LABEL[action] + (t.sel ? ' (selection)' : '') }] }));
      if (action === 'summarize') pushAi({ k: 'text', text: summary(t.text, f.name, f.ext), quote: true, primary: true });
      else if (action === 'keypoints') pushAi({ k: 'list', items: keyPoints(t.text, f.ext) });
      else if (action === 'proofread') {
        const issues = findIssues(t.text, t.s);
        pushAi(issues.length ? { k: 'issues', issues, fixed: issues.map(() => false), all: false } : { k: 'note', text: 'No spelling slips, repeated words or double spaces found.' });
      } else if (action === 'concise') {
        let from = t.text;
        if (!t.sel) { const v = f.content; const [a, b] = paraAround(v, s.sel.start); from = v.split('\n').slice(a, b + 1).join('\n'); if (!from.trim()) { pushAi({ k: 'note', text: 'Put the cursor in a paragraph, or select some text, and try again.' }); return; } }
        const out = tighten(from); const cut = countWords(from) - countWords(out);
        if (out === from || cut <= 0) pushAi({ k: 'note', text: 'This already reads tight. Nothing worth cutting.' });
        else pushAi({ k: 'concise', out, cut, from, replaced: false });
      } else if (action === 'continue') pushAi({ k: 'continue', text: continueFor(f.name, f.ext) });
      else if (action === 'title') pushAi({ k: 'title', opts: titlesFor(t.text, f.name) });
    },
    aiAsk: q => {
      const f = cur(); if (!f) return; const t = target();
      set(st => ({ ai: [...st.ai, { id: ++aiSeq, role: 'user', text: q }] }));
      pushAi({ k: 'text', text: answer(q, t.text, f.name, f.ext, assistantName), quote: false, primary: false });
    },
    aiFix: (msg, i) => {
      const m = get().ai.find(x => x.id === msg); if (!m || m.role !== 'ai' || m.body.k !== 'issues' || m.body.fixed[i]) return;
      if (applyFix(m.body.issues[i])) patchAi(msg, b => (b.k === 'issues' ? { ...b, fixed: b.fixed.map((x, j) => x || j === i) } : b));
    },
    aiFixAll: msg => {
      const m = get().ai.find(x => x.id === msg); if (!m || m.role !== 'ai' || m.body.k !== 'issues') return;
      const b = m.body; let v = cur()?.content || ''; const fixed = [...b.fixed];
      b.issues.map((is, i) => ({ is, i })).reverse().forEach(({ is, i }) => {
        if (fixed[i]) return; const at = v.indexOf(is.from, Math.max(0, is.at - 40)); if (at < 0) return;
        v = v.slice(0, at) + is.to + v.slice(at + is.from.length); fixed[i] = true;
      });
      get().replaceAll(v);
      patchAi(msg, bb => (bb.k === 'issues' ? { ...bb, fixed, all: true } : bb));
      get().toast('Fixed', { label: 'Undo', run: () => get().undo() });
    },
    aiReplace: msg => {
      const m = get().ai.find(x => x.id === msg); if (!m || m.role !== 'ai' || m.body.k !== 'concise') return;
      const b = m.body; const v = cur()?.content || ''; const at = v.indexOf(b.from);
      if (at < 0) { get().toast('The text changed since this suggestion'); return; }
      get().edit(at, at + b.from.length, b.out);
      patchAi(msg, bb => (bb.k === 'concise' ? { ...bb, replaced: true } : bb));
    },
    aiUseTitle: o => {
      const v = cur()?.content || ''; const L = v.split('\n'); const hi = L.findIndex(l => /^#\s/.test(l));
      if (hi >= 0) { const s = lineStart(v, hi); get().edit(s, s + L[hi].length, '# ' + o); }
      else get().edit(0, 0, '# ' + o + '\n\n');
      get().toast('Title updated', { label: 'Undo', run: () => get().undo() });
    },
    insertBelow: md => {
      const v = cur()?.content || ''; let at = get().sel.end; const le = v.indexOf('\n', at); at = le < 0 ? v.length : le;
      get().edit(at, at, '\n\n' + md + '\n');
      get().toast('Inserted', { label: 'Undo', run: () => get().undo() });
    },
    insertAtCursor: c => {
      const v = cur()?.content || ''; const p = get().sel.end; const pre = v.slice(0, p);
      get().edit(p, p, (pre && !pre.endsWith('\n') ? '\n\n' : '') + c);
    },

    jumpToLine: n => {
      const s = get(); const v = cur()?.content || ''; const L = v.split('\n'); if (L[n] == null) return;
      const st = lineStart(v, n);
      set({ jump: { line: n, n: Date.now() }, ...(s.mode !== 'read' ? { forcedSel: { start: st, end: st + L[n].length, n: Date.now() }, sel: { start: st, end: st + L[n].length } } : {}) });
    },
    setCsvSort: c => set(s => ({ csvSort: { col: c, dir: s.csvSort.col === c ? (-s.csvSort.dir as 1 | -1) : 1 } })),
    setStatMode: () => set(s => ({ statMode: s.statMode ? 0 : 1 })),
    resetAll: () => { set({ ...seedState(), onboarded: true, ai: [], history: {} }); get().toast('Sample projects restored'); },
  };
}, {
  name: 'mmw-state-v1',
  storage: createJSONStorage(() => storage),
  partialize: s => ({
    settings: s.settings, mode: s.mode, sidebar: s.sidebar, insp: s.insp, itab: s.itab,
    files: s.files, projects: s.projects, pinned: s.pinned, recents: s.recents, secOpen: s.secOpen,
    cur: s.cur, fseq: s.fseq, onboarded: s.onboarded,
  }),
  merge: (persisted, current) => {
    const p = (persisted || {}) as Partial<Persisted>;
    const merged = { ...current, ...p, settings: { ...DEF, ...(p.settings || {}) } } as Store;
    if (!merged.files[merged.cur]) merged.cur = Object.keys(merged.files)[0] || WELCOME_ID;
    return merged;
  },
  onRehydrateStorage: () => () => { useStore.setState({ hydrated: true }); },
}));

/* ---------- selectors ---------- */
export const useCur = () => useStore(s => s.files[s.cur]);
export const fmtWords = (n: number) => fmt(n);
export const relTime = (t: number) => {
  const d = new Date(t), now = new Date();
  const time = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
  if (now.getTime() - t < 60000) return 'Just now';
  if (d.toDateString() === now.toDateString()) return `Today, ${time}`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + time;
};
export const PROJECT_COLORS = PROJ_COLORS;
