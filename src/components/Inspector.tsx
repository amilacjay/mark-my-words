import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, ScrollView, ScrollViewInstance, Text, TextInput, View, ViewInstance } from 'react-native';
import { AI_LABEL, AiAction, AiMsg, ITab, pathOf, relTime, useStore } from '../store';
import { useTheme } from '../theme/useTheme';
import { Theme, rgba } from '../theme/tokens';
import { face, ui } from '../theme/fonts';
import { TYPE_LABEL, countWords, fmt, lineAt, readMins, strip } from '../lib/text';
import { assistantName, deviceWord } from '../lib/platform';
import { copyText } from '../lib/exporter';
import { modelMenu } from '../actions';
import Icon from './Icon';
import { Btn, Glass, IconBtn, Orb, Seg } from './ui';

const nativeDriver = Platform.OS !== 'web';

function Act({ t, label, onPress, pri, disabled }: { t: Theme; label: string; onPress: () => void; pri?: boolean; disabled?: boolean }) {
  return (
    <Btn accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ hovered }) => ({ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 7, backgroundColor: pri ? t.accent : t.field, opacity: disabled ? 0.55 : hovered ? 0.9 : 1 })}>
      <Text style={[ui(600), { fontSize: 11.5, color: pri ? t.onAccent : t.fg }]}>{label}</Text>
    </Btn>
  );
}
const Acts = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>{children}</View>;

function Dots({ t }: { t: Theme }) {
  const v = useRef([0, 1, 2].map(() => new Animated.Value(0.25))).current;
  useEffect(() => {
    const loops = v.map((a, i) => Animated.loop(Animated.sequence([Animated.delay(i * 150), Animated.timing(a, { toValue: 1, duration: 500, useNativeDriver: nativeDriver }), Animated.timing(a, { toValue: 0.25, duration: 500, useNativeDriver: nativeDriver })])));
    loops.forEach(l => l.start()); return () => loops.forEach(l => l.stop());
  }, []);
  return <View style={{ flexDirection: 'row', gap: 4, paddingVertical: 4, paddingHorizontal: 2 }}>{v.map((a, i) => <Animated.View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.mute, opacity: a }} />)}</View>;
}

function Reveal({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 550, useNativeDriver: nativeDriver }).start(); }, []);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }] }}>{children}</Animated.View>;
}

function AiMessage({ t, m }: { t: Theme; m: AiMsg }) {
  const st = useStore.getState; const font = useStore(s => s.settings.font);
  const P = ({ children }: { children: React.ReactNode }) => <Text selectable style={[ui(400), { fontSize: 13, lineHeight: 19.5, color: t.fg, marginBottom: 6 }]}>{children}</Text>;
  const Quote = ({ children }: { children: string }) => <Text selectable style={[face(font), { fontSize: 13, lineHeight: 19.5, color: t.fg, backgroundColor: t.field, borderRadius: 8, padding: 8, paddingHorizontal: 10, marginBottom: 8, overflow: 'hidden' }]}>{children}</Text>;
  const copy = async (s: string, msg: string) => st().toast((await copyText(s)) ? msg : 'Copy isn’t available here');
  if (m.role === 'user') return (
    <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: t.accent, paddingHorizontal: 11, paddingVertical: 6, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 14, borderBottomRightRadius: 4, marginTop: 6 }}>
      <Text selectable style={[ui(400), { color: t.onAccent, fontSize: 13, lineHeight: 19.5 }]}>{m.text}</Text>
    </View>
  );
  const b = m.body;
  let body: React.ReactNode = null;
  if (b.k === 'text') body = <><P>{b.text}</P><Acts><Act t={t} pri={b.primary} label="Insert below" onPress={() => st().insertBelow(b.quote ? '> ' + b.text : b.text)} /><Act t={t} label="Copy" onPress={() => copy(b.text, b.quote ? 'Summary copied' : 'Copied')} /></Acts></>;
  else if (b.k === 'note') body = <P>{b.text}</P>;
  else if (b.k === 'list') body = <>
    {b.items.map((p, i) => <View key={i} style={{ flexDirection: 'row', marginVertical: 2 }}><Text style={[ui(400), { width: 14, color: t.fg, fontSize: 13, lineHeight: 19.5 }]}>•</Text><Text selectable style={[ui(400), { flex: 1, color: t.fg, fontSize: 13, lineHeight: 19.5 }]}>{p}</Text></View>)}
    <Acts><Act t={t} pri label="Insert as list" onPress={() => st().insertBelow(b.items.map(p => '- ' + p).join('\n'))} /><Act t={t} label="Copy" onPress={() => copy(b.items.map(p => '- ' + p).join('\n'), 'Key points copied')} /></Acts>
  </>;
  else if (b.k === 'issues') {
    const content = useStore.getState().files[useStore.getState().cur]?.content || '';
    body = <>
      <P>{b.issues.length} thing{b.issues.length > 1 ? 's' : ''} to fix:</P>
      {b.issues.map((is, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderBottomWidth: i === b.issues.length - 1 ? 0 : 0.5, borderBottomColor: t.sep }}>
          <Text style={[ui(400), { fontSize: 11, color: t.faint, width: 44 }]}>Line {lineAt(content, is.at)}</Text>
          <Text style={[ui(400), { flex: 1, minWidth: 0, fontSize: 13, color: t.fg }]}>
            <Text style={{ color: t.bad, textDecorationLine: 'line-through' }}>{is.from.trim() || '··'}</Text> → <Text style={[ui(600), { color: t.ok }]}>{is.to.trim() || '·'}</Text>{' '}
            <Text style={{ color: t.faint, fontSize: 11 }}>{is.why}</Text>
          </Text>
          <Act t={t} label={b.fixed[i] ? 'Fixed' : 'Fix'} disabled={b.fixed[i]} onPress={() => st().aiFix(m.id, i)} />
        </View>
      ))}
      <Acts><Act t={t} pri label={b.all ? 'All fixed' : 'Fix all'} disabled={b.all || b.fixed.every(Boolean)} onPress={() => st().aiFixAll(m.id)} /></Acts>
    </>;
  } else if (b.k === 'concise') body = <><P>Cut {b.cut} word{b.cut > 1 ? 's' : ''}:</P><Quote>{b.out}</Quote>
    <Acts><Act t={t} pri label={b.replaced ? 'Replaced' : 'Replace'} disabled={b.replaced} onPress={() => st().aiReplace(m.id)} /><Act t={t} label="Copy" onPress={() => copy(b.out, 'Copied')} /></Acts></>;
  else if (b.k === 'continue') body = <><Quote>{b.text}</Quote>
    <Acts><Act t={t} pri label="Insert at cursor" onPress={() => st().insertAtCursor(b.text)} /><Act t={t} label="Try another" onPress={() => st().aiRun('continue')} /></Acts></>;
  else if (b.k === 'title') body = <><P>Three options:</P>
    {b.opts.map((o, i) => (
      <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderBottomWidth: i === b.opts.length - 1 ? 0 : 0.5, borderBottomColor: t.sep }}>
        <Text selectable style={[face(font), { flex: 1, fontSize: 14, color: t.fg }]}>{o}</Text>
        <Act t={t} label="Use" onPress={() => st().aiUseTitle(o)} />
      </View>
    ))}</>;
  return (
    <View style={{ alignSelf: 'stretch', backgroundColor: rgba(t.glassRgb, 0.75), borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 0.5, borderColor: t.glassEdge }}>
      {m.pending ? <Dots t={t} /> : <Reveal>{body}</Reveal>}
    </View>
  );
}

function AssistantPane({ t }: { t: Theme }) {
  const ai = useStore(s => s.ai);
  const f = useStore(s => s.files[s.cur]); const sel = useStore(s => s.sel);
  const [q, setQ] = useState('');
  const scroll = useRef<ScrollViewInstance>(null); const modelRef = useRef<ViewInstance>(null);
  const selText = f && sel.end > sel.start ? f.content.slice(sel.start, sel.end) : '';
  const scope = selText.trim() ? `Using your selection · ${fmt(countWords(selText))} words` : `Using the whole document · ${f?.name ?? ''}`;
  const send = () => { const v = q.trim(); if (!v) return; setQ(''); useStore.getState().aiAsk(v); };
  const actions: AiAction[] = ['summarize', 'keypoints', 'proofread', 'concise', 'continue', 'title'];
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2, marginHorizontal: 12, marginBottom: 10, paddingVertical: 9, paddingHorizontal: 11, borderRadius: 11, backgroundColor: rgba(t.glassRgb, 0.6), borderWidth: 0.5, borderColor: t.glassEdge }}>
        <Orb />
        <View style={{ flex: 1 }}>
          <Text style={[ui(600), { fontSize: 12.5, color: t.fg }]}>{assistantName}</Text>
          <Text style={[ui(400), { fontSize: 11.5, color: t.mute }]}>On device · nothing leaves your {deviceWord}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 12, marginBottom: 8 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.accent }} />
        <Text numberOfLines={1} style={[ui(400), { flex: 1, fontSize: 11.5, color: t.mute }]}>{scope}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 12, paddingBottom: 10 }}>
        {actions.map(a => (
          <Btn key={a} accessibilityRole="button" onPress={() => useStore.getState().aiRun(a)} focusable={false}
            style={({ hovered, pressed }) => ({ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
              backgroundColor: hovered || pressed ? rgba(t.accentRgb, 0.12) : rgba(t.glassRgb, 0.7), borderWidth: 0.5, borderColor: hovered || pressed ? rgba(t.accentRgb, 0.5) : t.sep })}>
            <Text style={[ui(500), { fontSize: 12, color: t.fg }]}>{AI_LABEL[a]}</Text>
          </Btn>
        ))}
      </View>
      <ScrollView ref={scroll} style={{ flex: 1, minHeight: 0, borderTopWidth: 0.5, borderTopColor: t.sep }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingTop: 4, paddingHorizontal: 12, paddingBottom: 12, gap: 10 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        {ai.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 24 }}>
            <View style={{ marginBottom: 10 }}><Orb size={38} /></View>
            <Text style={[ui(400), { textAlign: 'center', fontSize: 12.5, lineHeight: 19, color: t.mute }]}>Ask about this document or pick an action above.{'\n'}Select text first to work on just that part.</Text>
          </View>
        ) : ai.map(m => <AiMessage key={m.id} t={t} m={m} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginHorizontal: 10, marginTop: 8, marginBottom: 6, paddingVertical: 6, paddingRight: 6, paddingLeft: 12, borderRadius: 14, backgroundColor: rgba(t.glassRgb, 0.85), borderWidth: 0.5, borderColor: t.sep }}>
        <TextInput value={q} onChangeText={setQ} placeholder="Ask about this document…" placeholderTextColor={t.faint} multiline accessibilityLabel="Ask the Assistant"
          onKeyPress={e => { const ne: any = e.nativeEvent; if (ne.key === 'Enter' && !ne.shiftKey && Platform.OS === 'web') { (e as any).preventDefault?.(); send(); } }}
          blurOnSubmit={false} onSubmitEditing={send}
          style={[ui(400), { flex: 1, fontSize: 13, lineHeight: 18, minHeight: 26, height: Math.min(98, 26 + 18 * (Math.max(1, q.split('\n').length, Math.ceil(q.length / 34)) - 1)), paddingVertical: 4, color: t.fg, outlineStyle: 'none' } as any]} />
        <Btn accessibilityRole="button" accessibilityLabel="Send" onPress={send} style={() => ({ width: 26, height: 26, borderRadius: 13, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' })}>
          <Icon name="up" size={14} color={t.onAccent} strokeWidth={2} />
        </Btn>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 10 }}>
        <View ref={modelRef} collapsable={false}>
          <Btn accessibilityRole="button" accessibilityLabel="Choose a model" onPress={() => modelRef.current?.measureInWindow((x, y) => useStore.getState().showMenu(modelMenu(assistantName), x - 4, y - 6, 260, true))}
            style={({ hovered }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 7, backgroundColor: hovered ? t.hover : 'transparent' })}>
            <Text style={[ui(600), { fontSize: 11.5, color: t.fg }]}>{assistantName}</Text><Icon name="chevDown" size={11} color={t.fg} />
          </Btn>
        </View>
        <Text style={[ui(400), { fontSize: 11.5, color: t.mute }]}>Simulated replies</Text>
      </View>
    </View>
  );
}

function InfoPane({ t }: { t: Theme }) {
  const f = useStore(s => s.files[s.cur]); const projects = useStore(s => s.projects); const files = useStore(s => s.files);
  if (!f) return null;
  const text = f.content, w = countWords(text);
  const hs: { lv: number; t: string; i: number }[] = []; let inCode = false;
  text.split('\n').forEach((l, i) => { if (/^\s*```/.test(l)) inCode = !inCode; const m = !inCode && f.ext === 'md' && l.match(/^(#{1,6})\s+(.*)$/); if (m) hs.push({ lv: m[1].length - 1, t: strip(m[2]), i }); });
  const paras = text.split(/\n\s*\n/).filter(p => p.trim()).length;
  const stat = (v: string, l: string) => (
    <View style={{ flexBasis: '47%', flexGrow: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 11, backgroundColor: rgba(t.glassRgb, 0.7), borderWidth: 0.5, borderColor: t.glassEdge }}>
      <Text style={[ui(600), { fontSize: 20, color: t.fg, fontVariant: ['tabular-nums'], letterSpacing: -0.2 }]}>{v}</Text>
      <Text style={[ui(400), { fontSize: 11.5, color: t.mute }]}>{l}</Text>
    </View>
  );
  const H4 = ({ children }: { children: string }) => <Text style={[ui(600), { fontSize: 11, color: t.faint, marginBottom: 6 }]}>{children}</Text>;
  const kv = (k: string, v: string) => (
    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 5 }}>
      <Text style={[ui(400), { width: 76, fontSize: 12, color: t.mute }]}>{k}</Text>
      <Text selectable style={[ui(400), { flex: 1, fontSize: 12, color: t.fg }]}>{v}</Text>
    </View>
  );
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 4, paddingHorizontal: 14, paddingBottom: 14 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {stat(fmt(w), 'Words')}{stat(fmt(text.length), 'Characters')}{stat(`${readMins(w)} min`, 'Reading time')}{stat(String(paras), 'Paragraphs')}
      </View>
      {hs.length > 0 && <><H4>Outline</H4><View style={{ marginBottom: 16 }}>
        {hs.map(h => (
          <Btn key={h.i} accessibilityRole="button" onPress={() => useStore.getState().jumpToLine(h.i)}
            style={({ hovered }) => ({ paddingVertical: 4, paddingRight: 8, paddingLeft: 8 + h.lv * 12, borderRadius: 7, backgroundColor: hovered ? t.hover : 'transparent' })}>
            <Text numberOfLines={1} style={[ui(400), { fontSize: 12.5, color: t.fg }]}>{h.t}</Text>
          </Btn>
        ))}
      </View></>}
      <H4>File</H4>
      {kv('Where', pathOf(projects, files, f.id))}{kv('Kind', `${TYPE_LABEL[f.ext]} document`)}{kv('Encoding', 'UTF-8, LF line endings')}{kv('Modified', relTime(f.mtime))}
    </ScrollView>
  );
}

export default function Inspector({ onClose, floating }: { onClose: () => void; floating?: boolean }) {
  const t = useTheme(); const itab = useStore(s => s.itab);
  return (
    <Glass t={t} rgb={t.glassRgb} alpha={floating ? Math.max(t.ga, 0.86) : t.ga} blur={floating} radius={14}
      shadow={floating ? `0 0 0 0.5px ${t.sep}, 0 24px 60px rgba(0,0,0,0.28)` : '0 1px 2px rgba(0,0,0,0.06)'} style={{ flex: 1, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, paddingRight: 8, paddingBottom: 8, paddingLeft: 12 }}>
        <Seg<ITab> t={t} variant="chrome" grow style={{ flex: 1 }} value={itab} onChange={v => useStore.getState().setITab(v)} opts={[{ value: 'ai', label: 'Assistant' }, { value: 'info', label: 'Info' }]} />
        <IconBtn t={t} name="x" label="Close panel" onPress={onClose} />
      </View>
      {itab === 'ai' ? <AssistantPane t={t} /> : <InfoPane t={t} />}
    </Glass>
  );
}
