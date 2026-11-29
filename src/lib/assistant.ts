/* The Assistant's simulated replies, ported from the original prototype.
   Everything runs locally on the text; no network calls. */
import { Ext, countWords, fmt, jsonCheck, listJoin, money, num, parseCSV, sentences, strip, readMins } from './text';

export interface Issue { at: number; from: string; to: string; why: string }

const TYPO: Record<string, string> = { teh: 'the', recieve: 'receive', seperate: 'separate', definately: 'definitely', occured: 'occurred', wich: 'which', untill: 'until', accross: 'across', beleive: 'believe', alot: 'a lot', thier: 'their' };

export function findIssues(t: string, offset = 0): Issue[] {
  const out: Issue[] = []; let m: RegExpExecArray | null;
  const re = new RegExp('\\b(' + Object.keys(TYPO).join('|') + ')\\b', 'gi');
  while ((m = re.exec(t))) out.push({ at: offset + m.index, from: m[0], to: TYPO[m[0].toLowerCase()], why: 'Spelling' });
  const rep = /\b(\w+)\s+\1\b/gi; while ((m = rep.exec(t))) if (!/^\d+$/.test(m[1])) out.push({ at: offset + m.index, from: m[0], to: m[1], why: 'Repeated word' });
  const dbl = /(\S)  +(?=\S)/g;
  while ((m = dbl.exec(t))) {
    const ls = t.lastIndexOf('\n', m.index) + 1;
    if (/^\s*\|/.test(t.slice(ls, ls + 12))) continue;
    out.push({ at: offset + m.index + 1, from: m[0].slice(1), to: ' ', why: 'Extra space' });
  }
  return out.sort((a, b) => a.at - b.at);
}

export function summary(t: string, name: string, ext: Ext): string {
  const w = countWords(t);
  if (ext === 'csv') {
    const rows = parseCSV(t), head = rows[0] || [], body = rows.slice(1);
    const ci = head.findIndex(h => /cost|amount|price|total/i.test(h));
    if (ci >= 0 && body.length) {
      const vals = body.map(r => num(r[ci]) || 0), tot = vals.reduce((a, b) => a + b, 0), mx = Math.max(...vals), top = body[vals.indexOf(mx)][0];
      return `${name} lists ${body.length} line items across ${head.length} columns, adding up to ${money(tot)}. The largest is ${top} at ${money(mx)}, about ${Math.round(mx / tot * 100)}% of the total.`;
    }
    return `${name} has ${body.length} rows and ${head.length} columns: ${listJoin(head)}.`;
  }
  if (ext === 'json') {
    const r = jsonCheck(t);
    if (!r.ok) return 'This JSON doesn’t parse yet, so there is nothing reliable to summarize. The status bar shows where it breaks.';
    const k = Object.keys(r.o); return `A configuration object with ${k.length} top-level keys: ${listJoin(k)}.`;
  }
  const L = t.split('\n'); const h1 = (L.find(l => /^#\s/.test(l)) || '').replace(/^#\s+/, '');
  const h2 = L.filter(l => /^##\s/.test(l)).map(l => strip(l.replace(/^##\s+/, '')));
  const paras = t.split(/\n\s*\n/).map(p => p.trim()).filter(p => p && !/^(#|>|[-*+]\s|\d+[.)]|\||```)/.test(p));
  const first = sentences(strip((paras[0] || '').replace(/\n/g, ' '))).slice(0, 2).join(' ');
  let s = `${h1 ? '“' + strip(h1) + '” is' : 'This is'} a ${fmt(w)}-word ${ext === 'txt' ? 'note' : 'document'}.`;
  if (h2.length) s += ` It covers ${listJoin(h2.map(x => x.charAt(0).toLowerCase() + x.slice(1)))}.`;
  if (first) s += ' ' + first;
  const open = (t.match(/- \[ \]/g) || []).length;
  if (open) s += ` ${open} task${open > 1 ? 's are' : ' is'} still open.`;
  return s;
}

export function keyPoints(t: string, ext: Ext): string[] {
  if (ext === 'csv') {
    const rows = parseCSV(t), head = rows[0] || [], body = rows.slice(1); const ci = head.findIndex(h => /cost/i.test(h));
    if (ci < 0) return body.slice(0, 4).map(r => r.join(' · '));
    return body.slice().sort((a, b) => num(b[ci]) - num(a[ci])).slice(0, 4).map(r => `${r[0]}: ${r[ci]} (${r[1]})`);
  }
  if (ext === 'json') {
    const r = jsonCheck(t); if (!r.ok) return ['The file is not valid JSON yet'];
    return Object.entries(r.o).map(([k, v]: [string, any]) => `${k}: ${typeof v === 'object' && v ? (Array.isArray(v) ? v.length + ' items' : Object.keys(v).length + ' settings') : String(v)}`);
  }
  const blocks = t.split(/\n(?=##\s)/); const pts: string[] = [];
  if (blocks.length > 1) blocks.slice(1).forEach(b => {
    const lines = b.split('\n'); const head = strip(lines[0].replace(/^##\s+/, ''));
    const body = lines.slice(1).filter(l => l.trim() && !/^\|/.test(l));
    const fl = body[0] ? strip(body[0].replace(/^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, '')) : '';
    pts.push(fl ? `${head}: ${sentences(fl)[0]}` : head);
  });
  else t.split(/\n\s*\n/).map(p => p.trim()).filter(p => p && !/^#/.test(p)).slice(0, 5).forEach(p => pts.push(sentences(strip(p.replace(/^>\s?/, '').replace(/\n/g, ' ')))[0]));
  return pts.slice(0, 5);
}

export function tighten(s: string) {
  return s.replace(/\bfor what (actually )?felt like\b/gi, 'for')
    .replace(/\b(really|very|just|actually|basically|quite|simply|literally|somewhat)\s+/gi, '')
    .replace(/\bin order to\b/gi, 'to').replace(/\bat this point in time\b/gi, 'now').replace(/\bdue to the fact that\b/gi, 'because')
    .replace(/ {2,}/g, ' ').replace(/\s+([,.;:])/g, '$1');
}

export const CONTINUE: Record<string, string> = {
  '01 Arrival.md': 'She set the letter on the windowsill and watched the beam turn once across the water, then again, as if it were counting her in.',
  '02 The Lamp.md': 'She read the pencilled words three times. Then, because it seemed rude not to, she wrote underneath: *Thank you. Who are you?*',
  'Characters.md': '## The Ferryman\nComes on Thursdays. Knows more than he says, and says it slowly.',
  'ideas.txt': 'what if the second hand in the logbook is her own, from a later visit?',
  'Plan.md': '- [ ] Confirm the launch-week support rota',
  'Meeting notes.md': '## Next sync\n- Review packaging renders\n- Decide the pre-order email date',
};
export const continueFor = (name: string, ext: Ext) => CONTINUE[name] || (ext === 'md' ? 'The next step is to decide what matters most here, and write that down first.' : 'next: pick one idea and give it a page of its own');

const TITLES: Record<string, string[]> = {
  'Welcome.md': ['A Quiet Place to Write', 'Start Here', 'Your First Page'],
  '01 Arrival.md': ['One Hundred and Twelve Steps', 'The Warm Mug', 'Arrival'],
  '02 The Lamp.md': ['Welcome, Keeper', 'Every Ten Seconds', 'The Lamp'],
  'Plan.md': ['Aurora: Road to 2 March', 'Aurora Launch Plan', 'Fourteen Countries, One Day'],
};
export function titlesFor(text: string, name: string) {
  const h1 = (text.split('\n').find(l => /^#\s/.test(l)) || '').replace(/^#\s+/, '');
  const base = h1 || name.replace(/\.\w+$/, '');
  return TITLES[name] || [base, 'Notes on ' + base, 'Draft One'];
}

export function answer(q: string, t: string, name: string, ext: Ext, assistantName: string): string {
  if (/summar|about|tl;?dr/i.test(q)) return summary(t, name, ext);
  if (/how (long|many words)|word count|reading time/i.test(q)) { const w = countWords(t); return `${fmt(w)} words, about ${readMins(w)} minutes to read.`; }
  if (/task|to-?do|open|left/i.test(q)) {
    const open = t.split('\n').filter(l => /- \[ \]/.test(l)).map(l => strip(l.replace(/^\s*- \[ \]\s*/, '')));
    return open.length ? 'Still open: ' + listJoin(open) + '.' : 'There are no open tasks in this document.';
  }
  if (/total|cost|budget|spend/i.test(q) && ext === 'csv') return summary(t, name, ext);
  return `With a model connected, ${assistantName} answers this on your device, using only this document. For now there are a few built-in answers: ask for a summary, the word count, or what tasks are left.`;
}
