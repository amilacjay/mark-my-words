import React, { ReactNode, useEffect, useMemo, useRef } from 'react';
import { Linking, Pressable, ScrollView, ScrollViewInstance, StyleProp, Text, TextStyle, View } from 'react-native';
import { useStore } from '../store';
import { useTheme, useLayout } from '../theme/useTheme';
import { Theme, rgba } from '../theme/tokens';
import { CH_EM, FontKey, face, mono, ui } from '../theme/fonts';
import { Block, Inline, parseMarkdown } from '../lib/markdown';
import { Seg, fmt, hlJSON, jsonCheck, money, num, parseCSV, toSegments } from '../lib/text';
import { scrollBus } from '../lib/bus';
import { segNative } from './editor/shared';
import Icon from './Icon';

interface Ctx { t: Theme; fs: number; font: FontKey; heads: Map<number, number>; quote?: boolean }

/* ---------- inline ---------- */
function Inl({ nodes, c }: { nodes: Inline[]; c: Ctx }): ReactNode {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text': return n.v;
      case 'code': return <Text key={i} style={[mono(), { fontSize: c.fs * 0.86, backgroundColor: c.t.codeBg, color: c.t.ink }]}>{' ' + n.v + ' '}</Text>;
      case 'image': return <Text key={i} style={face(c.font, 'italic')}>[image: {n.alt}]</Text>;
      case 'link': return <Text key={i} accessibilityRole="link" onPress={() => n.href !== '#' && Linking.openURL(n.href)} style={{ color: c.t.accent, textDecorationLine: 'underline', textDecorationColor: rgba(c.t.accentRgb, 0.35) }}><Inl nodes={n.c} c={c} /></Text>;
      case 'strong': return <Text key={i} style={face(c.font, 'semibold')}><Inl nodes={n.c} c={c} /></Text>;
      case 'em': return <Text key={i} style={face(c.font, 'italic')}><Inl nodes={n.c} c={c} /></Text>;
      case 'del': return <Text key={i} style={{ textDecorationLine: 'line-through' }}><Inl nodes={n.c} c={c} /></Text>;
    }
  });
}

const H_SIZE = [1.85, 1.38, 1.15, 1, 1, 1];

function Checkbox({ t, on, size, onPress }: { t: Theme; on: boolean; size: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={on ? 'Mark as not done' : 'Mark as done'} onPress={onPress} hitSlop={8}
      style={{ width: size, height: size, borderRadius: size * 0.3, borderWidth: 1.5, borderColor: on ? t.accent : t.mk, backgroundColor: on ? t.accent : t.paper, alignItems: 'center', justifyContent: 'center' }}>
      {on && <Icon name="check" size={size * 0.75} color={t.onAccent} strokeWidth={2.4} />}
    </Pressable>
  );
}

/* ---------- table (shared by Markdown tables and CSV) ---------- */
const plain = (n: Inline[]): string => n.map(x => (x.t === 'text' || x.t === 'code' ? x.v : x.t === 'image' ? x.alt : plain(x.c))).join('');

function Table({ t, fs, head, rows, lens, foot, numeric = [], onHead, headSuffix }: {
  t: Theme; fs: number; head: ReactNode[]; rows: ReactNode[][]; lens: number[]; foot?: ReactNode[]; numeric?: boolean[];
  onHead?: (c: number) => void; headSuffix?: (c: number) => string; }) {
  const cfs = fs * 0.92;
  const widths = lens.map(l => Math.min(360, Math.max(64, l * cfs * 0.62 + cfs * 1.7 + 6)));
  const cell = (c: number, kind: 'th' | 'td' | 'tf', node: ReactNode, last: boolean, onPress?: () => void) => (
    <Pressable key={c} disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? 'Sort by this column' : undefined} style={{ flexGrow: widths[c], flexBasis: widths[c], paddingVertical: cfs * 0.5, paddingHorizontal: cfs * 0.85,
      backgroundColor: kind === 'th' ? t.codeBg : undefined, borderBottomWidth: last ? 0 : 1, borderTopWidth: kind === 'tf' ? 1 : 0, borderColor: t.rule }}>
      <Text style={[kind === 'td' ? ui(400) : ui(600), { fontSize: kind === 'th' ? cfs * 0.86 : cfs, color: kind === 'th' ? t.ink2 : t.ink, textAlign: numeric[c] ? 'right' : 'left', fontVariant: ['tabular-nums'] }]}>
        {node}{kind === 'th' && headSuffix ? <Text style={{ opacity: 0.5, fontSize: cfs * 0.75 }}>{' ' + headSuffix(c)}</Text> : null}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ borderRadius: 10, borderWidth: 1, borderColor: t.rule, overflow: 'hidden', marginBottom: fs * 1.1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flexGrow: 1 }}>
          <View style={{ flexDirection: 'row' }}>
            {head.map((h, c) => cell(c, 'th', h, false, onHead ? () => onHead(c) : undefined))}
          </View>
          {rows.map((r, ri) => (
            <View key={ri} style={{ flexDirection: 'row' }}>{head.map((_, c) => cell(c, 'td', r[c] ?? '', !foot && ri === rows.length - 1))}</View>
          ))}
          {foot && <View style={{ flexDirection: 'row' }}>{head.map((_, c) => cell(c, 'tf', foot[c] ?? '', true))}</View>}
        </View>
      </ScrollView>
    </View>
  );
}

/* ---------- blocks ---------- */
function Blocks({ blocks, c }: { blocks: Block[]; c: Ctx }) {
  const { t, fs, font } = c;
  const toggleTaskAt = useStore(s => s.toggleTaskAt);
  const base: TextStyle = { ...face(font, c.quote ? 'italic' : 'regular'), fontSize: fs, lineHeight: fs * 1.66, color: c.quote ? t.ink2 : t.ink };
  return (
    <>
      {blocks.map((b, i) => {
        const first = i === 0;
        switch (b.t) {
          case 'h': {
            const k = H_SIZE[b.level - 1]; const size = fs * k;
            return <Text key={i} accessibilityRole="header" onLayout={e => c.heads.set(b.line, e.nativeEvent.layout.y)}
              style={[face(font, 'semibold'), { fontSize: size, lineHeight: size * 1.22, color: t.ink, letterSpacing: b.level === 1 ? -0.015 * size : b.level === 2 ? -0.01 * size : 0,
                marginTop: first ? 0 : b.level === 1 ? 0.3 * size : 1.4 * size, marginBottom: 0.5 * size }]}><Inl nodes={b.c} c={c} /></Text>;
          }
          case 'p': return <Text key={i} style={[base, { marginBottom: c.quote ? 0 : fs * 0.9 }]}><Inl nodes={b.c} c={c} /></Text>;
          case 'hr': return <View key={i} style={{ height: 1, backgroundColor: t.rule, marginVertical: fs * 1.8 }} />;
          case 'code': return (
            <View key={i} style={{ backgroundColor: t.codeBg, borderRadius: 10, marginBottom: fs }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 14, paddingHorizontal: 16 }}>
                <Text style={[mono(), { fontSize: fs * 0.84, lineHeight: fs * 0.84 * 1.55, color: t.ink }]}>{b.v}</Text>
              </ScrollView>
              {!!b.lang && <Text style={[ui(600), { position: 'absolute', right: 10, top: 8, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase', color: t.ink3 }]}>{b.lang}</Text>}
            </View>
          );
          case 'quote': return (
            <View key={i} style={{ borderLeftWidth: 3, borderLeftColor: t.mk, paddingLeft: fs * 1.1, paddingVertical: fs * 0.1, marginBottom: fs }}>
              <Blocks blocks={b.c} c={{ ...c, quote: true }} />
            </View>
          );
          case 'table': return <Table key={i} t={t} fs={fs}
            lens={b.head.map((h, j) => Math.max(plain(h).length + 2, ...b.rows.map(r => plain(r[j] || []).length)))}
            head={b.head.map((h, j) => <Inl key={j} nodes={h} c={c} />)} rows={b.rows.map(r => r.map((cell, j) => <Inl key={j} nodes={cell} c={c} />))} />;
          case 'list': return (
            <View key={i} style={{ marginBottom: fs, paddingLeft: b.tasks ? fs * 0.2 : 0 }}>
              {b.items.map((it, j) => {
                const done = !!it.task?.done;
                return (
                  <View key={j} style={{ flexDirection: 'row', alignItems: 'flex-start', marginVertical: fs * 0.18, marginLeft: it.indent >= 2 ? fs * 1.4 : 0, gap: it.task ? fs * 0.6 : 0 }}>
                    {it.task
                      ? <View style={{ paddingTop: (fs * 1.66 - fs * 1.05) / 2 }}><Checkbox t={t} on={done} size={fs * 1.05} onPress={() => toggleTaskAt(it.line)} /></View>
                      : <Text style={[base, { width: fs * 1.4, color: t.ink3, textAlign: b.ordered ? 'right' : 'center', paddingRight: b.ordered ? fs * 0.35 : 0 }]}>{b.ordered ? `${b.start + j}.` : '•'}</Text>}
                    <Text style={[base, { flex: 1 }, done && { color: t.ink3, textDecorationLine: 'line-through', textDecorationColor: t.mk }]}><Inl nodes={it.c} c={c} /></Text>
                  </View>
                );
              })}
            </View>
          );
        }
      })}
    </>
  );
}

/* ---------- data files ---------- */
function Badge({ t, ok, icon, children }: { t: Theme; ok: boolean; icon: 'check' | 'x' | 'csv'; children: ReactNode }) {
  const col = ok ? t.ok : t.bad;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: col + '22' }}>
      <Icon name={icon} size={12} color={col} strokeWidth={2} />
      <Text style={[ui(600), { fontSize: 11.5, color: col }]}>{children}</Text>
    </View>
  );
}
const Meta = ({ t, children }: { t: Theme; children: ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>{children}</View>
);
const MetaText = ({ t, children, style }: { t: Theme; children: ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[ui(500), { fontSize: 12.5, color: t.ink2 }, style]}>{children}</Text>;

function CodeSegs({ t, segs, fs }: { t: Theme; segs: Seg[]; fs: number }) {
  return (
    <View style={{ backgroundColor: t.codeBg, borderRadius: 10, marginBottom: fs }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 14, paddingHorizontal: 16 }}>
        <Text style={[mono(), { fontSize: fs * 0.82, lineHeight: fs * 0.82 * 1.55, color: t.ink }]}>
          {segs.map((s, i) => <Text key={i} style={s.cls.length ? segNative(s.cls, t, 'mono') : undefined}>{s.text}</Text>)}
        </Text>
      </ScrollView>
      <Text style={[ui(600), { position: 'absolute', right: 10, top: 8, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase', color: t.ink3 }]}>json</Text>
    </View>
  );
}

function JsonView({ t, text, fs }: { t: Theme; text: string; fs: number }) {
  const r = jsonCheck(text);
  if (!r.ok) return (
    <View>
      <Meta t={t}><Badge t={t} ok={false} icon="x">Not valid JSON</Badge><MetaText t={t}>{r.line ? 'Line ' + r.line + ': ' : ''}{r.msg}</MetaText></Meta>
      <CodeSegs t={t} fs={fs} segs={toSegments(hlJSON(text))} />
    </View>
  );
  const keys = r.o && typeof r.o === 'object' ? Object.keys(r.o).length : 0;
  return (
    <View>
      <Meta t={t}><Badge t={t} ok icon="check">Valid JSON</Badge><MetaText t={t}>{keys} top-level keys · formatted with 2 spaces</MetaText></Meta>
      <CodeSegs t={t} fs={fs} segs={toSegments(hlJSON(JSON.stringify(r.o, null, 2)))} />
    </View>
  );
}

function CsvView({ t, text, fs }: { t: Theme; text: string; fs: number }) {
  const sort = useStore(s => s.csvSort); const setSort = useStore(s => s.setCsvSort);
  const rows = parseCSV(text);
  if (!rows.length) return <Text style={{ color: t.ink }}>Empty file.</Text>;
  const head = rows[0]; let body = rows.slice(1);
  const isNum = head.map((_, c) => body.length > 0 && body.every(r => r[c] === undefined || r[c] === '' || !isNaN(num(r[c]))));
  if (sort.col >= 0) { const c = sort.col; body = body.slice().sort((a, b) => (isNum[c] ? (num(a[c]) - num(b[c])) * sort.dir : String(a[c]).localeCompare(String(b[c])) * sort.dir)); }
  const tot = head.map((_, c) => (isNum[c] ? body.reduce((s, r) => s + (num(r[c]) || 0), 0) : null));
  const isMoney = head.map((_, c) => body.some(r => /\$/.test(r[c] || '')));
  const lens = head.map((h, c) => Math.max(h.length + 3, ...body.map(r => (r[c] || '').length)));
  return (
    <View>
      <Meta t={t}><Badge t={t} ok icon="csv">{body.length} rows · {head.length} columns</Badge><MetaText t={t}>Tap a column to sort</MetaText></Meta>
      <Table t={t} fs={fs} numeric={isNum} lens={lens} head={head} rows={body.map(r => head.map((_, c) => r[c] || ''))}
        foot={head.map((_, c) => (c === 0 ? 'Total' : tot[c] != null ? (isMoney[c] ? money(tot[c]!) : fmt(tot[c]!)) : ''))}
        onHead={setSort} headSuffix={c => (sort.col === c ? (sort.dir > 0 ? '↑' : '↓') : '↕')} />
    </View>
  );
}

/* ---------- the preview pane ---------- */
export default function Preview() {
  const t = useTheme();
  const { layout } = useLayout();
  const f = useStore(s => s.files[s.cur]);
  const mode = useStore(s => s.mode);
  const pfont = useStore(s => s.settings.pfont), fs = useStore(s => s.settings.psize), measure = useStore(s => s.settings.measure);
  const jump = useStore(s => s.jump);
  const ref = useRef<ScrollViewInstance>(null); const heads = useRef(new Map<number, number>()).current;
  const colY = useRef(0), contentH = useRef(0), viewH = useRef(0);
  const blocks = useMemo(() => (f?.ext === 'md' ? parseMarkdown(f.content) : []), [f?.content, f?.ext]);

  useEffect(() => { ref.current?.scrollTo({ y: 0, animated: false }); }, [f?.id]);
  useEffect(() => {
    if (!jump || mode !== 'read') return; const y = heads.get(jump.line);
    if (y != null) ref.current?.scrollTo({ y: Math.max(0, y + colY.current - 20), animated: true });
  }, [jump?.n]);
  useEffect(() => scrollBus.on((src, r) => {
    if (src === 'preview' || useStore.getState().mode !== 'split') return;
    ref.current?.scrollTo({ y: r * Math.max(0, contentH.current - viewH.current), animated: false });
  }), []);

  if (!f) return null;
  const c: Ctx = { t, fs, font: pfont, heads };
  const padH = layout === 'compact' ? 20 : mode === 'split' ? 36 : 48;
  const maxW = f.ext === 'csv' ? undefined : measure * CH_EM[pfont] * fs + padH * 2;

  return (
    <ScrollView ref={ref} style={{ flex: 1 }} scrollEventThrottle={16}
      onLayout={e => { viewH.current = e.nativeEvent.layout.height; }}
      onContentSizeChange={(_w, h) => { contentH.current = h; }}
      onScroll={e => { if (useStore.getState().mode !== 'split') return; scrollBus.emit('preview', e.nativeEvent.contentOffset.y / Math.max(1, contentH.current - viewH.current)); }}>
      <View onLayout={e => { colY.current = e.nativeEvent.layout.y; }}
        style={{ width: '100%', maxWidth: maxW, alignSelf: 'center', paddingTop: layout === 'compact' ? 20 : 28, paddingHorizontal: padH, paddingBottom: 140 }}>
        {f.ext === 'md' && <Blocks blocks={blocks} c={c} />}
        {f.ext === 'json' && <JsonView t={t} text={f.content} fs={fs} />}
        {f.ext === 'csv' && <CsvView t={t} text={f.content} fs={fs} />}
        {f.ext === 'txt' && f.content.split(/\n\s*\n/).filter(p => p.trim()).map((p, i) => (
          <Text key={i} selectable style={[face(pfont), { fontSize: fs, lineHeight: fs * 1.66, color: t.ink, marginBottom: fs * 0.9 }]}>{p}</Text>
        ))}
      </View>
    </ScrollView>
  );
}
