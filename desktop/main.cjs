/* Mark My Words: Electron main process.
   Serves the Expo web build from a private app:// scheme, keeps notes as plain files in
   Documents/Mark My Words, and provides native save dialogs, PDF export and menus. */
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const fss = require('node:fs');
const { pathToFileURL } = require('node:url');

const DEV_URL = process.env.MMW_DEV_URL; // e.g. http://localhost:8081 while developing
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'web');
const ICON = path.join(__dirname, 'build', 'icon.png');
const NOTE_EXT = /\.(md|markdown|txt|json|csv)$/i;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
let ROOT = '';

/* ---------- window state ---------- */
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadBounds() { try { return JSON.parse(fss.readFileSync(stateFile(), 'utf8')); } catch { return null; } }
function saveBounds() {
  if (!win) return;
  try { fss.writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() })); } catch {}
}

/* ---------- notes library (plain files) ---------- */
function safe(rel) {
  const abs = path.resolve(ROOT, rel || '.');
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) throw new Error('Path is outside the notes folder');
  return abs;
}
const exists = p => fs.access(p).then(() => true, () => false);

async function loadLibrary() {
  await fs.mkdir(ROOT, { recursive: true });
  const entries = [], dirs = [];
  async function walk(rel, depth) {
    let items = [];
    try { items = await fs.readdir(safe(rel), { withFileTypes: true }); } catch { return; }
    for (const d of items) {
      if (d.name.startsWith('.') || d.name === 'node_modules') continue;
      const r = rel ? `${rel}/${d.name}` : d.name;
      if (d.isDirectory()) { if (depth < 2) { dirs.push(r); await walk(r, depth + 1); } }
      else if (d.isFile() && depth >= 1 && NOTE_EXT.test(d.name)) {
        const abs = safe(r); const st = await fs.stat(abs);
        if (st.size > 5 * 1024 * 1024) continue;
        entries.push({ rel: r, content: (await fs.readFile(abs, 'utf8')).replace(/\r\n?/g, '\n'), mtime: st.mtimeMs });
      }
    }
  }
  await walk('', 0);
  return { root: ROOT, sep: path.sep, entries, dirs };
}

async function writeNote(rel, content) {
  const abs = safe(rel); await fs.mkdir(path.dirname(abs), { recursive: true });
  const tmp = `${abs}.${process.pid}.tmp`;
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, abs);
}
async function renameNote(from, to) {
  const a = safe(from), b = safe(to);
  if (!(await exists(a))) return false;
  if (a.toLowerCase() !== b.toLowerCase() && (await exists(b))) throw new Error('A file with that name already exists');
  await fs.mkdir(path.dirname(b), { recursive: true });
  await fs.rename(a, b);
  return true;
}
async function trashNote(rel) {
  const abs = safe(rel);
  if (await exists(abs)) await shell.trashItem(abs);
}

ipcMain.handle('lib:load', () => loadLibrary());
ipcMain.handle('lib:write', (_e, rel, content) => writeNote(rel, content));
ipcMain.handle('lib:rename', (_e, from, to) => renameNote(from, to));
ipcMain.handle('lib:trash', (_e, rel) => trashNote(rel));
ipcMain.handle('lib:mkdir', (_e, rel) => fs.mkdir(safe(rel), { recursive: true }));
ipcMain.handle('lib:reveal', async (_e, rel) => {
  const abs = safe(rel);
  if (rel && (await exists(abs))) shell.showItemInFolder(abs); else await shell.openPath(ROOT);
});

/* ---------- export ---------- */
const FILTERS = { md: 'Markdown', txt: 'Plain Text', json: 'JSON', csv: 'CSV', html: 'Web Page', pdf: 'PDF' };
async function askSavePath(name) {
  const ext = path.extname(name).slice(1).toLowerCase();
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), name),
    filters: [{ name: FILTERS[ext] || ext.toUpperCase(), extensions: [ext] }, { name: 'All Files', extensions: ['*'] }],
  });
  return canceled ? null : filePath;
}
ipcMain.handle('export:file', async (_e, name, data) => {
  const p = await askSavePath(name); if (!p) return false;
  await fs.writeFile(p, data, 'utf8'); return true;
});
ipcMain.handle('export:pdf', async (_e, html, name) => {
  const p = await askSavePath(name); if (!p) return false;
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    const pdf = await w.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
    await fs.writeFile(p, pdf);
  } finally { w.destroy(); }
  return true;
});

/* ---------- menus ---------- */
const send = cmd => () => win && win.webContents.send('command', cmd);
const item = (label, cmd, accelerator) => ({ label, click: send(cmd), accelerator, registerAccelerator: false });
function appMenu() {
  return Menu.buildFromTemplate([
    item('New Note', 'newNote', 'Ctrl+N'),
    item('New Project…', 'newProject', 'Ctrl+Shift+N'),
    item('Open Quickly…', 'palette', 'Ctrl+K'),
    { type: 'separator' },
    { label: 'Export', submenu: [item('Export File…', 'exportSource'), item('Export as HTML…', 'exportHtml'), item('Export as PDF…', 'exportPdf')] },
    item('Show Notes Folder', 'revealRoot'),
    { type: 'separator' },
    { label: 'Edit', submenu: [item('Undo', 'undo', 'Ctrl+Z'), item('Redo', 'redo', 'Ctrl+Shift+Z'), { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }, { type: 'separator' },
      item('Bold', 'bold', 'Ctrl+B'), item('Italic', 'italic', 'Ctrl+I'), item('Toggle Task', 'task', 'Ctrl+Shift+T')] },
    { label: 'View', submenu: [item('Write', 'write', 'Ctrl+1'), item('Split', 'split', 'Ctrl+2'), item('Read', 'read', 'Ctrl+3'), { type: 'separator' },
      item('Toggle Sidebar', 'sidebar', 'Ctrl+\\'), item('Toggle Assistant', 'assistant', 'Ctrl+Shift+I'), item('Focus Mode', 'focus', 'Ctrl+.'), { type: 'separator' },
      { label: 'Appearance', submenu: [item('Light', 'light'), item('Dark', 'dark'), item('Match System', 'auto')] },
      { type: 'separator' }, { role: 'togglefullscreen' }] },
    item('Settings…', 'settings', 'Ctrl+,'),
    { label: 'Help', submenu: [item('Welcome to Mark My Words', 'welcome'), item('Markdown Guide', 'guide'), item('Keyboard Shortcuts', 'shortcuts', 'Ctrl+/'), { type: 'separator' }, item('About Mark My Words', 'about')] },
    { type: 'separator' },
    { role: 'quit', label: 'Exit' },
  ]);
}
ipcMain.on('menu:popup', (_e, x, y) => { if (win) appMenu().popup({ window: win, x: Math.round(x), y: Math.round(y) }); });
ipcMain.on('titlebar', (_e, symbolColor) => {
  if (win && process.platform !== 'darwin') try { win.setTitleBarOverlay({ color: '#00000000', symbolColor, height: 34 }); } catch {}
});

/* Spelling suggestions and cut/copy/paste on right-click. */
function contextMenu(params) {
  const t = [];
  for (const s of params.dictionarySuggestions.slice(0, 5)) t.push({ label: s, click: () => win.webContents.replaceMisspelling(s) });
  if (params.misspelledWord) t.push({ label: 'Add to Dictionary', click: () => win.webContents.session.addWordToSpellCheckerDictionary(params.misspelledWord) }, { type: 'separator' });
  if (params.isEditable) t.push({ role: 'cut', enabled: params.editFlags.canCut }, { role: 'copy', enabled: params.editFlags.canCopy }, { role: 'paste', enabled: params.editFlags.canPaste }, { type: 'separator' }, { role: 'selectAll' });
  else if (params.selectionText) t.push({ role: 'copy' });
  if (t.length) Menu.buildFromTemplate(t).popup({ window: win });
}

/* ---------- window ---------- */
function createWindow() {
  const b = loadBounds();
  win = new BrowserWindow({
    width: b?.width || 1280, height: b?.height || 820, x: b?.x, y: b?.y, minWidth: 720, minHeight: 520,
    show: false, backgroundColor: '#213565', title: 'Mark My Words', icon: ICON,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    titleBarOverlay: process.platform === 'darwin' ? undefined : { color: '#00000000', symbolColor: '#FFFFFF', height: 34 },
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true },
  });
  if (b?.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', saveBounds);
  win.on('closed', () => { win = null; });

  const wc = win.webContents;
  wc.setWindowOpenHandler(({ url }) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('app://') && !(DEV_URL && url.startsWith(DEV_URL))) { e.preventDefault(); if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); } });
  wc.on('context-menu', (_e, params) => contextMenu(params));
  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F12' && (!app.isPackaged || DEV_URL)) { wc.toggleDevTools(); e.preventDefault(); }
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });

  win.loadURL(DEV_URL || 'app://mmw/index.html');
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (!win) createWindow(); });

// Optional overrides (used for testing): a different notes folder and settings folder.
if (process.env.MMW_USER_DATA) app.setPath('userData', path.resolve(process.env.MMW_USER_DATA));

app.whenReady().then(() => {
  ROOT = process.env.MMW_NOTES_DIR ? path.resolve(process.env.MMW_NOTES_DIR) : path.join(app.getPath('documents'), 'Mark My Words');
  app.setAppUserModelId('app.markmywords');
  Menu.setApplicationMenu(process.platform === 'darwin' ? appMenu() : null);

  protocol.handle('app', async req => {
    let rel = decodeURIComponent(new URL(req.url).pathname);
    if (!rel || rel === '/') rel = '/index.html';
    const abs = path.normalize(path.join(WEB, rel));
    if (abs !== WEB && !abs.startsWith(WEB + path.sep)) return new Response('Not found', { status: 404 });
    const target = (await exists(abs)) ? abs : path.join(WEB, 'index.html');
    return net.fetch(pathToFileURL(target).toString());
  });

  createWindow();
});
