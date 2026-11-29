import { AI_LABEL, AiAction, MenuItem, useStore, pathOf, WELCOME_ID } from './store';
import { FONTS, FontKey } from './theme/fonts';
import { IconName } from './components/Icon';
import { copyRich, copyText, exportFile, exportPDF, shareText } from './lib/exporter';
import { fileBrowser, isDesktop, isWeb, showKeys } from './lib/platform';
import { absPath, revealFile, revealRoot } from './lib/desktop';

const S = () => useStore.getState();
const curFile = () => { const s = S(); return s.files[s.cur]; };

/* ---------- export ---------- */
const fail = () => S().toast('That didn’t work. Try again.');
const done = (ok: unknown) => { if (isDesktop && ok) S().toast('Exported'); };
export function exportCurrent(kind: 'source' | 'html' | 'pdf') {
  const f = curFile(); if (!f) return;
  (kind === 'pdf' ? exportPDF(f) : exportFile(f, kind)).then(done, fail);
}

/* ---------- menus ---------- */
export function shareMenu(): MenuItem[] {
  const f = curFile(); if (!f) return [];
  return [
    { label: 'Copy as Markdown', run: async () => S().toast((await copyText(f.content)) ? 'Markdown copied' : 'Copy isn’t available here') },
    ...(f.ext === 'md' ? [{ label: 'Copy as Rich Text', run: async () => S().toast((await copyRich(f)) ? 'Copied as rich text, ready to paste into Mail or Docs' : 'Copy isn’t available here') }] : []),
    isDesktop
      ? { label: `Show in ${fileBrowser}`, run: () => { revealFile(f.id); } }
      : { label: isWeb ? 'Share…' : 'Share Text…', run: async () => { const r = await shareText(f); if (r === 'copied') S().toast('Sharing isn’t available here, so the text was copied'); } },
    '-',
    { label: `Export ${f.name}…`, run: () => exportCurrent('source') },
    { label: 'Export as HTML…', run: () => exportCurrent('html') },
    { label: 'Export as PDF…', run: () => exportCurrent('pdf') },
  ];
}

export function fileMenu(id: string): MenuItem[] {
  const s = S(); const f = s.files[id]; if (!f) return [];
  const pinned = s.pinned.includes(id);
  return [
    { label: pinned ? 'Unpin' : 'Pin to Sidebar', run: () => S().togglePin(id) },
    { label: 'Rename', run: () => { S().setDrawer(true); S().startRename(id); } },
    ...(isDesktop ? [{ label: `Show in ${fileBrowser}`, run: () => { revealFile(id); } }] : []),
    { label: 'Copy Path', run: async () => S().toast((await copyText((isDesktop && absPath(id)) || pathOf(s.projects, s.files, id))) ? 'Path copied' : 'Copy isn’t available here') },
    '-',
    { label: 'Move to Trash', run: () => S().trashFile(id) },
  ];
}

export function modelMenu(assistant: string): MenuItem[] {
  return [
    { header: 'Model' },
    { label: assistant, check: true, sc: 'On device', run: () => {} },
    '-',
    { header: 'Connect a model' },
    ...['OpenAI-compatible endpoint', 'Anthropic', 'Google', 'Ollama (local)', 'LM Studio (local)'].map(n => ({ label: n, tag: 'Soon' })),
    '-',
    { label: 'Intelligence Settings…', run: () => S().openSettings('ai') },
  ];
}

/* ---------- command bar ---------- */
export interface Cmd { label: string; kbd?: string; icon: IconName; sub?: string; run: () => void }

export function commands(): Cmd[] {
  const s = S();
  const ai = (a: AiAction, label: string): Cmd => ({ label, sub: 'Assistant', icon: 'sparkle', run: () => S().aiRun(a) });
  const list: Cmd[] = [
    { label: 'New Note', kbd: '⌘N', icon: 'md', run: () => S().newNote() },
    { label: 'New Project…', kbd: '⇧⌘N', icon: 'folder', run: () => S().setOverlay('np', true) },
    { label: 'Write', kbd: '⌘1', icon: 'pencil', run: () => S().setMode('write') },
    { label: 'Split', kbd: '⌘2', icon: 'split', run: () => S().setMode('split') },
    { label: 'Read', kbd: '⌘3', icon: 'book', run: () => S().setMode('read') },
    { label: s.focus ? 'Exit Focus Mode' : 'Enter Focus Mode', kbd: '⌘.', icon: 'focus', run: () => S().toggleFocus() },
    { label: s.sidebar ? 'Hide Sidebar' : 'Show Sidebar', kbd: '⌘\\', icon: 'sidebar', run: () => S().toggleSidebar() },
    ai('summarize', 'Summarize this document'), ai('proofread', 'Proofread this document'), ai('title', 'Suggest a title'),
    ai('keypoints', 'Key points'), ai('concise', 'Make concise'), ai('continue', 'Continue writing'),
    { label: s.insp ? 'Hide Assistant' : 'Show Assistant', kbd: '⇧⌘I', icon: 'sparkle', run: () => S().toggleInspector() },
    { label: 'Bold', kbd: '⌘B', icon: 'bold', sub: 'Format', run: () => S().wrapSel('**') },
    { label: 'Italic', kbd: '⌘I', icon: 'italic', sub: 'Format', run: () => S().wrapSel('*') },
    { label: 'Inline Code', kbd: '⇧⌘C', icon: 'code', sub: 'Format', run: () => S().wrapSel('`') },
    { label: 'Toggle Task', kbd: '⇧⌘T', icon: 'task', sub: 'Format', run: () => S().toggleTaskLine() },
    { label: 'Undo', kbd: '⌘Z', icon: 'undo', sub: 'Edit', run: () => S().undo() },
    { label: 'Redo', kbd: '⇧⌘Z', icon: 'redo', sub: 'Edit', run: () => S().redo() },
    { label: 'Use Light Appearance', icon: 'half', run: () => S().setS({ theme: 'light' }) },
    { label: 'Use Dark Appearance', icon: 'half', run: () => S().setS({ theme: 'dark' }) },
    { label: 'Match System Appearance', icon: 'half', run: () => S().setS({ theme: 'auto' }) },
    ...(Object.keys(FONTS) as FontKey[]).map(k => ({ label: 'Writing font: ' + FONTS[k].name, icon: 'pencil' as IconName, run: () => S().setS({ font: k }) })),
    { label: 'Settings…', kbd: '⌘,', icon: 'gear', run: () => S().openSettings() },
    ...(showKeys ? [{ label: 'Keyboard Shortcuts', kbd: '⌘/', icon: 'cmd' as IconName, run: () => S().setOverlay('hud', true) }] : []),
    ...(isDesktop ? [{ label: `Show Notes Folder in ${fileBrowser}`, icon: 'folder' as IconName, run: () => { revealRoot(); } }] : []),
    { label: 'Markdown Guide', icon: 'book', run: () => S().openFile(Object.values(S().files).find(f => f.name === 'Welcome.md')?.id || WELCOME_ID) },
    { label: 'Show Welcome', icon: 'sparkle', run: () => S().setOverlay('welcome', true) },
    { label: 'About Mark My Words', icon: 'md', run: () => S().toast('Mark My Words 1.0 · free and open source') },
  ];
  return list;
}

export const SHORTCUTS: [string, string][] = [
  ['Command bar', '⌘K'], ['New note', '⌘N'], ['New project', '⇧⌘N'], ['Toggle sidebar', '⌘\\'], ['Write · Split · Read', '⌘1 · ⌘2 · ⌘3'],
  ['Focus mode', '⌘.'], ['Assistant', '⇧⌘I'], ['Settings', '⌘,'], ['Bold · Italic', '⌘B · ⌘I'], ['Toggle task', '⇧⌘T'],
  ['Undo · Redo', '⌘Z · ⇧⌘Z'], ['Jump to heading', '⌘K then #'], ['This list', '⌘/'],
];

export { AI_LABEL };
