import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { blocksHTML, documentHTML, parseMarkdown } from './markdown';
import { esc } from './text';
import type { FileDoc } from '../store';
import { desktop } from './platform';

const isWeb = Platform.OS === 'web';

export function fileHTML(f: FileDoc) {
  const body = f.ext === 'md' ? blocksHTML(parseMarkdown(f.content)) : `<pre>${esc(f.content)}</pre>`;
  return documentHTML(f.name.replace(/\.\w+$/, ''), body);
}

export async function copyText(text: string) {
  try { return await Clipboard.setStringAsync(text); } catch { return false; }
}
export async function copyRich(f: FileDoc) {
  const body = f.ext === 'md' ? blocksHTML(parseMarkdown(f.content)) : `<pre>${esc(f.content)}</pre>`;
  try { return await Clipboard.setStringAsync(body, { inputFormat: Clipboard.StringFormat.HTML }); } catch { return false; }
}

/** Opens the system share sheet with the note's text. Falls back to copying on the web. */
export async function shareText(f: FileDoc): Promise<'shared' | 'copied' | 'failed'> {
  if (isWeb) {
    const nav: any = navigator;
    if (nav.share) { try { await nav.share({ title: f.name, text: f.content }); return 'shared'; } catch { return 'failed'; } }
    return (await copyText(f.content)) ? 'copied' : 'failed';
  }
  try { await Share.share({ message: f.content, title: f.name }); return 'shared'; } catch { return 'failed'; }
}

function download(name: string, data: string, type: string) {
  const blob = new Blob([data], { type }); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function shareFile(name: string, data: string, mimeType: string, UTI: string) {
  // expo-file-system is native-only, so it is loaded lazily and never touched on the web.
  const { File, Paths } = await import('expo-file-system');
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create(); file.write(data);
  await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle: name });
}

/** Saves the note as a file: a download on the web, the share sheet ("Save to Files", etc.) on devices. */
export async function exportFile(f: FileDoc, as: 'source' | 'html') {
  const base = f.name.replace(/\.\w+$/, '');
  const [name, data, mime, uti] = as === 'html'
    ? [base + '.html', fileHTML(f), 'text/html', 'public.html']
    : [f.name, f.content, f.ext === 'json' ? 'application/json' : f.ext === 'csv' ? 'text/csv' : 'text/markdown', 'public.plain-text'];
  if (desktop) return desktop.saveFile(name, data);
  if (isWeb) { download(name, data, mime + ';charset=utf-8'); return; }
  await shareFile(name, data, mime, uti);
}

export async function exportPDF(f: FileDoc) {
  const html = fileHTML(f);
  if (desktop) return desktop.exportPDF(html, f.name.replace(/\.\w+$/, '') + '.pdf');
  if (isWeb) {
    // Print just this note in a hidden frame; the browser's dialog offers "Save as PDF".
    const frame = document.createElement('iframe');
    Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
    document.body.appendChild(frame);
    const d = frame.contentWindow!.document; d.open(); d.write(html); d.close();
    setTimeout(() => { frame.contentWindow!.focus(); frame.contentWindow!.print(); setTimeout(() => frame.remove(), 1000); }, 250);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: f.name.replace(/\.\w+$/, '') + '.pdf' });
}
