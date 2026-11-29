import React, { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Platform, Pressable, ScrollView, Text, View, ViewInstance } from 'react-native';
import { Mode, projOf, useStore } from '../store';
import { useTheme, useLayout } from '../theme/useTheme';
import { Theme } from '../theme/tokens';
import { ui } from '../theme/fonts';
import { TYPE_LABEL, countWords, fmt, jsonCheck, parseCSV, readMins } from '../lib/text';
import { isWeb, kbd } from '../lib/platform';
import { shareMenu } from '../actions';
import Editor from './editor/Editor';
import Preview from './Preview';
import Icon, { IconName } from './Icon';
import { Btn, IconBtn, Seg } from './ui';

const useNative = Platform.OS !== 'web';

function Toolbar({ t, narrow, showSbToggle, onSidebar }: { t: Theme; narrow: boolean; showSbToggle: boolean; onSidebar: () => void }) {
  const f = useStore(s => s.files[s.cur]);
  const projects = useStore(s => s.projects);
  const mode = useStore(s => s.mode), insp = useStore(s => s.insp), focus = useStore(s => s.focus), typing = useStore(s => s.typing);
  const st = useStore.getState;
  const [peek, setPeek] = useState(false);
  const hidden = typing || (focus && !peek);
  const op = useRef(new Animated.Value(1)).current;
  useEffect(() => { Animated.timing(op, { toValue: hidden ? 0 : 1, duration: hidden ? 500 : 200, useNativeDriver: useNative }).start(); }, [hidden]);
  useEffect(() => { if (!peek) return; const h = setTimeout(() => setPeek(false), 3500); return () => clearTimeout(h); }, [peek]);
  const h = f ? projOf(projects, f.id) : null;
  const shareRef = useRef<ViewInstance>(null);
  const openShare = () => shareRef.current?.measureInWindow((x, y, w, hh) => st().showMenu(shareMenu(), x + w - 236, y + hh + 6));
  return (
    <Animated.View style={{ opacity: op, zIndex: 3 }}>
      <Pressable accessible={false} onHoverIn={() => focus && setPeek(true)} onHoverOut={() => setPeek(false)} onPressIn={() => { if (hidden) { setPeek(true); st().setTyping(false); } }}
        style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingLeft: showSbToggle ? 10 : 18, paddingRight: 10 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 }}>
          {showSbToggle && <IconBtn t={t} name="sidebar" label="Show sidebar" color={t.ink2} hoverBg={t.codeBg} onPress={onSidebar} />}
          <View style={{ minWidth: 0, flexShrink: 1, paddingLeft: 2 }}>
            <Text numberOfLines={1} style={[ui(600), { color: t.ink, fontSize: 13.5 }]}>{f?.name}</Text>
            {!!h && <Text numberOfLines={1} style={[ui(400), { fontSize: 11.5, color: t.ink3 }]}>{h.p.name + (h.folder ? ' › ' + h.folder.folder : '')}</Text>}
          </View>
        </View>
        <Seg<Mode> t={t} variant="toolbar" value={mode} onChange={m => st().setMode(m)} opts={[
          { value: 'write', icon: 'pencil', label: narrow ? undefined : 'Write' },
          { value: 'split', icon: 'split', label: narrow ? undefined : 'Split' },
          { value: 'read', icon: 'book', label: narrow ? undefined : 'Read' },
        ]} />
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 2 }}>
          <IconBtn t={t} name="focus" label="Focus mode" on={focus} color={t.ink2} hoverBg={t.codeBg} onPress={() => st().toggleFocus()} />
          <IconBtn t={t} name="sparkle" label="Assistant" on={insp && !focus} color={t.ink2} hoverBg={t.codeBg} onPress={() => st().toggleInspector()} />
          <View ref={shareRef} collapsable={false}><IconBtn t={t} name="share" label="Share and export" color={t.ink2} hoverBg={t.codeBg} onPress={openShare} /></View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function StatusBar({ t }: { t: Theme }) {
  const f = useStore(s => s.files[s.cur]); const sel = useStore(s => s.sel); const statMode = useStore(s => s.statMode);
  const saved = useStore(s => s.saved); const typing = useStore(s => s.typing); const focus = useStore(s => s.focus);
  if (!f) return null;
  const text = f.content, w = countWords(text);
  const selText = sel.end > sel.start ? text.slice(sel.start, sel.end) : '';
  let extra: { s: string; c: string } | null = null;
  if (f.ext === 'json') { const r = jsonCheck(text); extra = r.ok ? { s: '✓ Valid JSON', c: t.ok } : { s: `✕ ${r.line ? 'Line ' + r.line + ': ' : ''}${r.msg}`, c: t.bad }; }
  if (f.ext === 'csv') { const rows = parseCSV(text); extra = { s: `${Math.max(rows.length - 1, 0)} rows · ${(rows[0] || []).length} columns`, c: t.ink3 }; }
  const count = selText ? `${fmt(countWords(selText))} of ${fmt(w)} words` : statMode === 0 ? `${fmt(w)} words · ${readMins(w)} min read` : `${fmt(text.length)} characters`;
  const s = [ui(400), { fontSize: 11.5, color: t.ink3, fontVariant: ['tabular-nums' as const] }];
  return (
    <View style={{ height: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: t.rule, opacity: focus ? 0 : typing ? 0.35 : 1 }}>
      <Text style={s} numberOfLines={1}>{TYPE_LABEL[f.ext]} · UTF-8 · LF</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexShrink: 1 }}>
        {extra && <Text numberOfLines={1} style={[s, { color: extra.c, flexShrink: 1 }]}>{extra.s}</Text>}
        <Btn accessibilityRole="button" accessibilityLabel={`${count}. Tap to switch between words and characters.`} onPress={() => useStore.getState().setStatMode()}
          style={({ hovered }) => ({ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: hovered ? t.codeBg : 'transparent' })}>
          <Text style={s}>{count}</Text>
        </Btn>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {saved && <Icon name="check" size={12} color={t.ink3} strokeWidth={2} />}
          <Text style={[s, !saved && { color: t.ink2 }]}>{saved ? 'Saved' : 'Edited'}</Text>
        </View>
      </View>
    </View>
  );
}

/* Formatting strip for touch screens, shown while the editor has focus. */
function FormatBar({ t }: { t: Theme }) {
  const st = useStore.getState;
  const heading = () => {
    const s = st(); const v = s.files[s.cur]?.content || ''; const p = s.sel.start; const ls = v.lastIndexOf('\n', p - 1) + 1;
    const m = v.slice(ls).match(/^(#{1,6})\s/); const lvl = m ? m[1].length : 0; const next = lvl >= 3 ? '' : '#'.repeat(lvl + 1) + ' ';
    const cut = m ? m[0].length : 0; s.edit(ls, ls + cut, next, { start: Math.max(ls, p - cut + next.length), end: Math.max(ls, p - cut + next.length) });
  };
  const items: [IconName, string, () => void][] = [
    ['undo', 'Undo', () => st().undo()], ['redo', 'Redo', () => st().redo()],
    ['heading', 'Heading', heading], ['bold', 'Bold', () => st().wrapSel('**')], ['italic', 'Italic', () => st().wrapSel('*')],
    ['code', 'Inline code', () => st().wrapSel('`')], ['task', 'Toggle task', () => st().toggleTaskLine()], ['link', 'Link', () => st().wrapSel('[', '](https://)')],
  ];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: t.rule, paddingHorizontal: 6, height: 44 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{ alignItems: 'center', gap: 2 }}>
        {items.map(([ic, label, fn]) => (
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={fn} style={({ pressed }) => ({ width: 40, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.codeBg : 'transparent' })}>
            <Icon name={ic} size={18} color={t.ink2} />
          </Pressable>
        ))}
      </ScrollView>
      <Pressable accessibilityRole="button" accessibilityLabel="Hide keyboard" onPress={() => Keyboard.dismiss()} style={({ pressed }) => ({ width: 40, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.codeBg : 'transparent' })}>
        <Icon name="keyboardDown" size={18} color={t.ink2} />
      </Pressable>
    </View>
  );
}

function FocusHint({ t }: { t: Theme }) {
  const n = useStore(s => s.focusHint);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!n) { v.setValue(0); return; }
    Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: useNative }).start();
    const h = setTimeout(() => Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: useNative }).start(), 2200);
    return () => clearTimeout(h);
  }, [n]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 14, alignSelf: 'center', opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }], zIndex: 4,
      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: `rgba(${t.glassRgb},0.85)`, boxShadow: `0 0 0 0.5px ${t.sep}, 0 6px 20px rgba(0,0,0,0.12)` } as any}>
      <Text style={[ui(400), { fontSize: 12, color: t.mute }]}>{isWeb ? `Focus mode · press ${kbd('⌘.')} or Esc to exit` : 'Focus mode · tap the top edge for controls'}</Text>
    </Animated.View>
  );
}

export default function Main({ showSbToggle, onSidebar }: { showSbToggle: boolean; onSidebar: () => void }) {
  const t = useTheme(); const { layout } = useLayout();
  const mode = useStore(s => s.mode); const editorFocused = useStore(s => s.editorFocused);
  const [w, setW] = useState(800);
  useEffect(() => {
    if (!isWeb) return; let last = [0, 0];
    const mv = (e: MouseEvent) => { if (Math.abs(e.clientX - last[0]) + Math.abs(e.clientY - last[1]) > 6) useStore.getState().setTyping(false); last = [e.clientX, e.clientY]; };
    document.addEventListener('mousemove', mv); return () => document.removeEventListener('mousemove', mv);
  }, []);
  const stack = layout === 'compact' && mode === 'split';
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)}
      style={{ flex: 1, minWidth: 0, borderRadius: 14, backgroundColor: t.paper, overflow: 'hidden', boxShadow: '0 0 0 0.5px rgba(0,0,0,0.12), 0 1px 3px rgba(0,0,0,0.06)' } as any}>
      <Toolbar t={t} narrow={w < 640} showSbToggle={showSbToggle} onSidebar={onSidebar} />
      <View style={{ flex: 1, minHeight: 0, flexDirection: stack ? 'column' : 'row' }}>
        <View style={{ flex: 1, minWidth: 0, minHeight: 0, display: mode === 'read' ? 'none' : 'flex' }}><Editor /></View>
        {mode !== 'write' && (
          <View style={{ flex: 1, minWidth: 0, minHeight: 0, borderColor: t.rule, borderLeftWidth: mode === 'split' && !stack ? 1 : 0, borderTopWidth: stack ? 1 : 0 }}><Preview /></View>
        )}
      </View>
      {!isWeb && editorFocused && mode !== 'read' && layout !== 'wide' ? <FormatBar t={t} /> : <StatusBar t={t} />}
      <FocusHint t={t} />
    </View>
  );
}
