/* Exposes a small, explicit API to the web app. No Node access reaches the page. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mmw', {
  platform: process.platform,
  loadLibrary: () => ipcRenderer.invoke('lib:load'),
  write: (rel, content) => ipcRenderer.invoke('lib:write', rel, content),
  rename: (from, to) => ipcRenderer.invoke('lib:rename', from, to),
  trash: rel => ipcRenderer.invoke('lib:trash', rel),
  mkdir: rel => ipcRenderer.invoke('lib:mkdir', rel),
  reveal: rel => ipcRenderer.invoke('lib:reveal', rel),
  saveFile: (name, data) => ipcRenderer.invoke('export:file', name, data),
  exportPDF: (html, name) => ipcRenderer.invoke('export:pdf', html, name),
  setTitleBar: symbolColor => ipcRenderer.send('titlebar', symbolColor),
  showMenu: (x, y) => ipcRenderer.send('menu:popup', x, y),
  onCommand: cb => {
    const h = (_e, cmd) => cb(cmd);
    ipcRenderer.on('command', h);
    return () => ipcRenderer.removeListener('command', h);
  },
});
