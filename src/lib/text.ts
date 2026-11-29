/* Text utilities, ported from the original prototype. */

export type Ext = 'md' | 'txt' | 'json' | 'csv';

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const unesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
export const countWords = (t: string) =>
  (t.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`~|\[\]()\-]/g, ' ').match(/[\p{L}\p{N}][\p{L}\p{N}'’.,]*/gu) || []).length;
export const fmt = (n: number) => n.toLocaleString('en-US');
export const strip = (s: string) => s.replace(/[*_`]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
export const sentences = (s: string) => (s.match(/[^.!?]+[.!?]+["”’)]?/g) || [s]).map(x => x.trim()).filter(Boolean);
export const listJoin = (a: string[]) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export const num = (v: unknown) => parseFloat(String(v).replace(/[$,\s]/g, ''));
export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
export const readMins = (w: number) => Math.max(1, Math.round(w / 230));
export const extOf = (n: string): Ext => {
  const m = n.match(/\.([a-z0-9]+)$/i);
  const e = m ? m[1].toLowerCase() : 'txt';
  return e === 'md' || e === 'markdown' ? 'md' : e === 'json' ? 'json' : e === 'csv' ? 'csv' : 'txt';
};
/** A name that is safe as a file or folder name on Windows, macOS and Linux. */
export const cleanName = (n: string) => {
  let v = n.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(v)) v = '_' + v;
  return v.slice(0, 120);
};
/** Adds " 2", " 3"… before the extension until the name is free (case-insensitive, like Windows). */
export const uniqueName = (name: string, taken: string[]) => {
  const low = new Set(taken.map(t => t.toLowerCase())); if (!low.has(name.toLowerCase())) return name;
  const m = name.match(/^(.*?)(\.[a-z0-9]+)?$/i)!; let n = 2;
  while (low.has(`${m[1]} ${n}${m[2] || ''}`.toLowerCase())) n++;
  return `${m[1]} ${n}${m[2] || ''}`;
};
export const TYPE_LABEL: Record<Ext, string> = { md: 'Markdown', txt: 'Plain Text', json: 'JSON', csv: 'CSV' };

/** Line index → character offset of that line's start. */
export const lineStart = (text: string, n: number) => { const L = text.split('\n'); let p = 0; for (let i = 0; i < n && i < L.length; i++) p += L[i].length + 1; return p; };
export const lineAt = (text: string, pos: number) => text.slice(0, pos).split('\n').length;

/** The paragraph (run of non-blank lines) around a character offset, as [firstLine, lastLine]. */
export function paraAround(v: string, s: number): [number, number] {
  const lines = v.split('\n'); let pos = 0, li = 0;
  for (; li < lines.length; li++) { if (pos + lines[li].length >= s) break; pos += lines[li].length + 1; }
  let a = li, b = li;
  while (a > 0 && lines[a - 1].trim()) a--;
  while (b < lines.length - 1 && lines[b + 1].trim()) b++;
  return [a, b];
}

/* ---------- CSV ---------- */
export function splitCSVLine(line: string) {
  const cells: string[] = []; let c = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { if (q && line[i + 1] === '"') { c += '"'; i++; } else q = !q; }
    else if (ch === ',' && !q) { cells.push(c); c = ''; }
    else c += ch;
  }
  cells.push(c); return cells;
}
export const parseCSV = (t: string) => t.split('\n').filter(l => l.trim()).map(splitCSVLine);

/* ---------- JSON ---------- */
export type JsonCheck = { ok: true; o: any } | { ok: false; line: number | null; msg: string };
export function jsonCheck(t: string): JsonCheck {
  try { return { ok: true, o: JSON.parse(t) }; }
  catch (e: any) {
    const msg = String(e?.message || e); let line: number | null = null;
    const lm = msg.match(/line (\d+)/i), pm = msg.match(/position (\d+)/i);
    if (lm) line = +lm[1]; else if (pm) line = t.slice(0, +pm[1]).split('\n').length;
    const clean = msg.replace(/^JSON\.parse:\s*/, '').replace(/ in JSON at position \d+.*$/, '').replace(/\s*\(line \d+ column \d+\)$/, '').replace(/ at line \d+ column \d+ of the JSON data$/, '');
    return { ok: false, line, msg: clean };
  }
}

/* ---------- Syntax highlighting for the editor ----------
   Colour only (plus faux-bold text shadow on web), so glyph widths never change and the
   highlight layer lines up exactly with the text being typed. The regexes are the original's;
   they emit a tiny HTML subset that `toSegments` flattens into styled runs. */

function hlInline(s: string) {
  const parts: string[] = [];
  s = s.replace(/(`+)([^`]+?)\1/g, (_m, a, b) => { parts.push(`<span class="mk">${a}</span><span class="c">${b}</span><span class="mk">${a}</span>`); return `\u0000${parts.length - 1}\u0000`; });
  s = s.replace(/(\*\*|__)(?=\S)(.+?)(\1)/g, '<span class="mk">$1</span><span class="b">$2</span><span class="mk">$3</span>');
  s = s.replace(/(^|[^*\w])(\*|_)(?=\S)([^*_]+?)(\2)(?![*\w])/g, '$1<span class="mk">$2</span><span class="it">$3</span><span class="mk">$4</span>');
  s = s.replace(/(~~)(.+?)(~~)/g, '<span class="mk">$1</span><span class="st">$2</span><span class="mk">$3</span>');
  s = s.replace(/(!?\[)([^\]]*)(\]\()([^)]*)(\))/g, '<span class="mk">$1</span><span class="l">$2</span><span class="mk">$3$4$5</span>');
  return s.replace(/\u0000(\d+)\u0000/g, (_m, i) => parts[+i]);
}
function hlMarkdownLines(text: string) {
  const out: string[] = []; let inCode = false;
  for (const raw of text.split('\n')) {
    let m: RegExpMatchArray | null;
    if (/^\s*(```|~~~)/.test(raw)) { inCode = !inCode; out.push(`<span class="mk">${esc(raw)}</span>`); continue; }
    if (inCode) { out.push(`<span class="c">${esc(raw)}</span>`); continue; }
    if ((m = raw.match(/^(#{1,6}\s)(.*)$/))) { out.push(`<span class="mk">${esc(m[1])}</span><span class="h">${hlInline(esc(m[2]))}</span>`); continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(raw)) { out.push(`<span class="mk">${esc(raw)}</span>`); continue; }
    if ((m = raw.match(/^(\s*>\s?)(.*)$/))) { out.push(`<span class="mk">${esc(m[1])}</span><span class="q">${hlInline(esc(m[2]))}</span>`); continue; }
    if ((m = raw.match(/^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s)?(.*)$/))) {
      const done = m[4] && /x/i.test(m[4]);
      out.push(`${m[1]}<span class="li">${esc(m[2])}</span>${m[3]}${m[4] ? `<span class="mk">${esc(m[4])}</span>` : ''}<span class="${done ? 'done' : ''}">${hlInline(esc(m[5]))}</span>`); continue;
    }
    if (/^\s*\|/.test(raw)) { out.push(esc(raw).replace(/\|/g, '<span class="mk">|</span>').replace(/(:?-{3,}:?)/g, '<span class="mk">$1</span>')); continue; }
    out.push(hlInline(esc(raw)));
  }
  return out;
}
export function hlJSON(t: string) {
  let out = '', last = 0, m: RegExpExecArray | null;
  const re = /("(?:\\.|[^"\\\n])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  while ((m = re.exec(t))) {
    out += esc(t.slice(last, m.index));
    if (m[1]) out += m[2] ? `<span class="k">${esc(m[1])}</span>${esc(m[2])}` : `<span class="str">${esc(m[1])}</span>`;
    else if (m[3]) out += `<span class="kw">${m[3]}</span>`; else out += `<span class="num">${m[4]}</span>`;
    last = re.lastIndex;
  }
  return out + esc(t.slice(last));
}
function hlCSVLines(t: string) {
  return t.split('\n').map(line => {
    const parts: string[] = []; let c = '', q = false;
    for (const ch of line) { if (ch === '"') q = !q; if (ch === ',' && !q) { parts.push(c); c = ''; } else c += ch; }
    parts.push(c);
    return parts.map((p, i) => `<span class="c${i % 5}">${esc(p)}</span>`).join('<span class="mk">,</span>');
  });
}

export function highlightLines(text: string, ext: Ext): string[] {
  if (ext === 'md') return hlMarkdownLines(text);
  if (ext === 'json') return hlJSON(text).split('\n');
  if (ext === 'csv') return hlCSVLines(text);
  return text.split('\n').map(esc);
}

/** A run of text plus the highlight classes that apply to it, innermost last. */
export interface Seg { text: string; cls: string[] }

/** Flattens the `<span class>` subset produced above into styled runs. */
export function toSegments(html: string, base: string[] = []): Seg[] {
  const out: Seg[] = []; const stack: string[] = [...base];
  const re = /<span class="([^"]*)">|<\/span>/g; let last = 0, m: RegExpExecArray | null;
  const push = (s: string) => { if (!s) return; const t = unesc(s); const prev = out[out.length - 1]; const cls = stack.filter(Boolean); if (prev && prev.cls.join() === cls.join()) prev.text += t; else out.push({ text: t, cls }); };
  while ((m = re.exec(html))) {
    push(html.slice(last, m.index));
    if (m[1] !== undefined) stack.push(m[1]); else stack.pop();
    last = re.lastIndex;
  }
  push(html.slice(last));
  return out;
}

/** Whole-document segments with optional paragraph dimming for Focus mode. */
export function highlightSegments(text: string, ext: Ext, dimOutside?: [number, number] | null): Seg[] {
  const lines = highlightLines(text, ext);
  const segs: Seg[] = [];
  lines.forEach((l, i) => {
    const dim = dimOutside && (i < dimOutside[0] || i > dimOutside[1]);
    const ls = toSegments(l, dim ? ['dim'] : []);
    if (i < lines.length - 1) ls.push({ text: '\n', cls: dim ? ['dim'] : [] });
    for (const s of ls) { const prev = segs[segs.length - 1]; if (prev && prev.cls.join() === s.cls.join()) prev.text += s.text; else segs.push({ ...s }); }
  });
  return segs;
}
