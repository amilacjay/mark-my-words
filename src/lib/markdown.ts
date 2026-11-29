/* Markdown → block tree for the preview, following the original renderMD() rules exactly,
   plus an HTML serialiser for export. */
import { esc } from './text';

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  | { t: 'strong' | 'em' | 'del'; c: Inline[] }
  | { t: 'link'; href: string; c: Inline[] }
  | { t: 'image'; alt: string };

export interface ListItem { indent: number; line: number; task: null | { done: boolean }; c: Inline[] }
export type Block =
  | { t: 'h'; level: number; line: number; c: Inline[] }
  | { t: 'hr' }
  | { t: 'code'; lang: string; v: string }
  | { t: 'quote'; c: Block[] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'list'; ordered: boolean; start: number; tasks: boolean; items: ListItem[] }
  | { t: 'p'; c: Inline[] };

/* ---------- inline ---------- */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  const flush = () => { if (buf) { out.push({ t: 'text', v: buf }); buf = ''; } };
  let i = 0;
  const isWord = (ch: string | undefined) => !!ch && /\w/.test(ch);
  while (i < src.length) {
    const ch = src[i], rest = src.slice(i);
    let m: RegExpMatchArray | null;
    if (ch === '`' && (m = rest.match(/^`([^`]+)`/))) { flush(); out.push({ t: 'code', v: m[1] }); i += m[0].length; continue; }
    if (ch === '!' && (m = rest.match(/^!\[([^\]]*)\]\(([^)]*)\)/))) { flush(); out.push({ t: 'image', alt: m[1] }); i += m[0].length; continue; }
    if (ch === '[' && (m = rest.match(/^\[([^\]]+)\]\(([^)\s]+)\)/))) {
      flush(); const href = /^(https?:|mailto:|#)/i.test(m[2]) ? m[2] : '#';
      out.push({ t: 'link', href, c: parseInline(m[1]) }); i += m[0].length; continue;
    }
    if ((ch === '*' || ch === '_') && src[i + 1] === ch && (m = rest.match(/^(\*\*|__)(?=\S)(.+?)\1/))) { flush(); out.push({ t: 'strong', c: parseInline(m[2]) }); i += m[0].length; continue; }
    if ((ch === '*' || ch === '_') && !(src[i - 1] === '*' || isWord(src[i - 1])) && (m = rest.match(/^[*_](?=\S)([^*_]+?)[*_](?![*\w])/))) { flush(); out.push({ t: 'em', c: parseInline(m[1]) }); i += m[0].length; continue; }
    if (ch === '~' && (m = rest.match(/^~~(.+?)~~/))) { flush(); out.push({ t: 'del', c: parseInline(m[1]) }); i += m[0].length; continue; }
    buf += ch; i++;
  }
  flush();
  return out;
}

const splitRow = (r: string) => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());

/* ---------- blocks ---------- */
export function parseMarkdown(src: string, base = 0): Block[] {
  const L = src.split('\n'); let i = 0; const out: Block[] = [];
  while (i < L.length) {
    const line = L[i]; let m: RegExpMatchArray | null;
    if (/^\s*```/.test(line)) {
      const lang = line.trim().slice(3).trim(); const buf: string[] = []; i++;
      while (i < L.length && !/^\s*```/.test(L[i])) { buf.push(L[i]); i++; }
      i++; out.push({ t: 'code', lang, v: buf.join('\n') }); continue;
    }
    if (/^\s*$/.test(line)) { i++; continue; }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { out.push({ t: 'h', level: m[1].length, line: base + i, c: parseInline(m[2]) }); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push({ t: 'hr' }); i++; continue; }
    if (/^\s*>/.test(line)) {
      const buf: string[] = []; const st = i;
      while (i < L.length && /^\s*>/.test(L[i])) { buf.push(L[i].replace(/^\s*>\s?/, '')); i++; }
      out.push({ t: 'quote', c: parseMarkdown(buf.join('\n'), base + st) }); continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < L.length && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])) {
      const head = splitRow(line).map(parseInline); i += 2; const rows: Inline[][][] = [];
      while (i < L.length && /^\s*\|/.test(L[i])) { rows.push(splitRow(L[i]).map(parseInline)); i++; }
      out.push({ t: 'table', head, rows }); continue;
    }
    if ((m = line.match(/^\s*([-*+]|\d+[.)])\s+/))) {
      const ordered = /\d/.test(m[1]); const start = ordered ? parseInt(m[1], 10) : 1; const items: ListItem[] = [];
      while (i < L.length && (m = L[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/))) {
        const tm = m[3].match(/^\[([ xX])\]\s+(.*)$/);
        items.push({ indent: m[1].length, line: base + i, task: tm ? { done: tm[1] !== ' ' } : null, c: parseInline(tm ? tm[2] : m[3]) });
        i++;
      }
      out.push({ t: 'list', ordered, start, tasks: items.some(it => it.task), items }); continue;
    }
    const buf: string[] = [];
    while (i < L.length && !/^\s*$/.test(L[i]) && !/^(#{1,6}\s|\s*```|\s*>|\s*([-*+]|\d+[.)])\s+|\s*\|)/.test(L[i])) { buf.push(L[i]); i++; }
    if (!buf.length) { buf.push(L[i]); i++; }
    out.push({ t: 'p', c: parseInline(buf.join(' ')) });
  }
  return out;
}

/* ---------- HTML (for export and rich-text copy) ---------- */
const inlineHTML = (c: Inline[]): string => c.map(n => {
  switch (n.t) {
    case 'text': return esc(n.v);
    case 'code': return `<code>${esc(n.v)}</code>`;
    case 'image': return `<em>[image: ${esc(n.alt)}]</em>`;
    case 'link': return `<a href="${esc(n.href)}">${inlineHTML(n.c)}</a>`;
    case 'strong': return `<strong>${inlineHTML(n.c)}</strong>`;
    case 'em': return `<em>${inlineHTML(n.c)}</em>`;
    case 'del': return `<del>${inlineHTML(n.c)}</del>`;
  }
}).join('');

export function blocksHTML(blocks: Block[]): string {
  return blocks.map(b => {
    switch (b.t) {
      case 'h': return `<h${b.level}>${inlineHTML(b.c)}</h${b.level}>`;
      case 'hr': return '<hr>';
      case 'code': return `<pre><code>${esc(b.v)}</code></pre>`;
      case 'quote': return `<blockquote>${blocksHTML(b.c)}</blockquote>`;
      case 'table': return `<table><thead><tr>${b.head.map(c => `<th>${inlineHTML(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${inlineHTML(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      case 'list': {
        const tag = b.ordered ? 'ol' : 'ul';
        return `<${tag}${b.tasks ? ' class="tasks"' : ''}>${b.items.map(it => `<li${it.indent >= 2 ? ' class="nested"' : ''}>${it.task ? `<input type="checkbox" disabled${it.task.done ? ' checked' : ''}> ` : ''}${inlineHTML(it.c)}</li>`).join('')}</${tag}>`;
      }
      case 'p': return `<p>${inlineHTML(b.c)}</p>`;
    }
  }).join('\n');
}

export function documentHTML(title: string, body: string, opts: { serif?: boolean } = {}) {
  const font = opts.serif ? 'Georgia, "Times New Roman", serif' : '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>
body{max-width:68ch;margin:48px auto;padding:0 24px;font:16px/1.66 ${font};color:#1F2024;background:#FCFCFA}
h1,h2,h3,h4{line-height:1.22;margin:1.4em 0 .5em;font-weight:650}h1{font-size:1.85em;margin-top:.3em}h2{font-size:1.38em}h3{font-size:1.15em}
p{margin:0 0 .9em}a{color:#3654D6}code{font-family:ui-monospace,Menlo,monospace;font-size:.86em;background:rgba(31,32,36,.055);padding:.12em .36em;border-radius:5px}
pre{background:rgba(31,32,36,.055);border-radius:10px;padding:14px 16px;overflow:auto;font-size:.84em}pre code{background:none;padding:0}
blockquote{margin:0 0 1em;padding:.1em 0 .1em 1.1em;border-left:3px solid #B4B7C0;color:#5D616C;font-style:italic}
ul,ol{padding-left:1.4em}ul.tasks{list-style:none;padding-left:.2em}li.nested{margin-left:1.4em}hr{border:0;height:1px;background:rgba(31,32,36,.09);margin:1.8em 0}
table{border-collapse:collapse;width:100%;font-size:.92em;margin:0 0 1.1em}th,td{text-align:left;padding:.5em .85em;border-bottom:1px solid rgba(31,32,36,.09)}th{color:#5D616C;background:rgba(31,32,36,.055)}
</style></head><body>${body}</body></html>`;
}
