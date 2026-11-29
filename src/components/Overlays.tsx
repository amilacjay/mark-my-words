import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MenuItem, projOf, useStore } from '../store';
import { useTheme, useLayout } from '../theme/useTheme';
import { PROJ_COLORS, Theme } from '../theme/tokens';
import { ui } from '../theme/fonts';
import { strip } from '../lib/text';
import { isDesktop, isWeb, kbd, showKeys } from '../lib/platform';
import { Cmd, SHORTCUTS, commands } from '../actions';
import Icon, { FT_ICON, IconName } from './Icon';
import { Btn, Button, Glass, Kbd, Switch, useAppear } from './ui';
import { Swatch } from './pickers';

const nd = Platform.OS !== 'web';

/* ---------- popover menu ---------- */
export function MenuPopover() {
  const t = useTheme(); const { width: W, height: H } = useLayout();
  const menu = useStore(s => s.menu); const close = useStore(s => s.closeMenu);
  const [h, setH] = useState(0);
  useEffect(() => setH(0), [menu?.n]);
  if (!menu) return null;
  const w = menu.width || 236;
  const left = Math.max(8, Math.min(menu.x, W - w - 8));
  const pos = menu.above ? { bottom: Math.max(8, H - menu.y) } : { top: Math.max(8, h && menu.y + h > H - 8 ? H - 8 - h : menu.y) };
  const hasCheck = menu.items.some(i => typeof i === 'object' && 'check' in i);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={close} />
      <Glass t={t} rgb={t.popRgb} alpha={0.82} radius={12} blur edge={false} shadow={`0 0 0 0.5px ${t.sep}, 0 12px 40px rgba(0,0,0,0.25)`}
        style={[{ position: 'absolute', left, width: w, padding: 5 }, pos]}>
        <View onLayout={e => setH(e.nativeEvent.layout.height + 10)} accessibilityRole="menu">
          {menu.items.map((it, i) => {
            if (it === '-') return <View key={i} style={{ height: 1, backgroundColor: t.sep, marginVertical: 5, marginHorizontal: 8 }} />;
            if ('header' in it) return <Text key={i} style={[ui(600), { paddingHorizontal: 10, paddingTop: 6, paddingBottom: 2, fontSize: 11, color: t.faint }]}>{it.header}</Text>;
            const disabled = !it.run;
            return (
              <Btn key={i} accessibilityRole="menuitem" disabled={disabled} onPress={() => { close(); setTimeout(() => it.run?.(), 0); }}
                style={({ hovered, pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: isWeb ? 4 : 8, borderRadius: 6, backgroundColor: !disabled && (hovered || pressed) ? t.accent : 'transparent' })}>
                {({ hovered, pressed }) => {
                  const hi = !disabled && (hovered || pressed); const c = disabled ? t.faint : hi ? t.onAccent : t.fg;
                  return (<>
                    {hasCheck && <Text style={[ui(400), { width: 12, fontSize: 11, textAlign: 'center', color: c }]}>{it.check ? '✓' : ''}</Text>}
                    <Text numberOfLines={1} style={[ui(400), { flex: 1, fontSize: 13, lineHeight: 18, color: c }]}>{it.label}</Text>
                    {!!it.sc && <Text style={[ui(400), { fontSize: 12, color: hi ? t.onAccent : t.mute, opacity: hi ? 0.8 : 1 }]}>{it.sc}</Text>}
                    {!!it.tag && <Text style={[ui(600), { fontSize: 10, letterSpacing: 0.3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, overflow: 'hidden', backgroundColor: t.hover, color: t.mute }]}>{it.tag}</Text>}
                  </>);
                }}
              </Btn>
            );
          })}
        </View>
      </Glass>
    </View>
  );
}

/* ---------- toast ---------- */
export function Toast() {
  const t = useTheme(); const toast = useStore(s => s.notice); const hide = useStore(s => s.hideToast);
  const { v, mounted } = useAppear(!!toast);
  const last = useRef(toast); if (toast) last.current = toast;
  useEffect(() => { if (!toast) return; const h = setTimeout(hide, toast.action ? 5000 : 2600); return () => clearTimeout(h); }, [toast?.n]);
  if (!mounted || !last.current) return null;
  const tt = last.current;
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 46, alignItems: 'center', opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
      <Glass t={t} rgb={t.popRgb} alpha={0.92} radius={12} blur edge={false} shadow={`0 0 0 0.5px ${t.sep}, 0 10px 30px rgba(0,0,0,0.2)`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 14, maxWidth: '92%' }}>
        <Text accessibilityLiveRegion="polite" style={[ui(400), { fontSize: 12.5, color: t.fg, flexShrink: 1 }]}>{tt.msg}</Text>
        {tt.action && <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { tt.action!.run(); hide(); }}><Text style={[ui(600), { fontSize: 12.5, color: t.accent }]}>{tt.action.label}</Text></Pressable>}
      </Glass>
    </Animated.View>
  );
}

/* ---------- command bar ---------- */
interface PalItem { label: string; q?: string; sub?: string; icon?: IconName; kbd?: string; s?: number; run: () => void }
function score(q: string, s: string) {
  q = q.toLowerCase(); s = s.toLowerCase(); if (!q) return 1;
  const i = s.indexOf(q); if (i >= 0) return 200 - i;
  let j = 0, sc = 0; for (let k = 0; k < s.length && j < q.length; k++) if (s[k] === q[j]) { j++; sc++; }
  return j === q.length ? sc : 0;
}
function HiLabel({ t, label, q, sel }: { t: Theme; label: string; q?: string; sel: boolean }) {
  const i = q ? label.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0 || !q) return <>{label}</>;
  return <>{label.slice(0, i)}<Text style={[ui(600), { color: sel ? t.onAccent : t.accent }]}>{label.slice(i, i + q.length)}</Text>{label.slice(i + q.length)}</>;
}

export function Palette() {
  const t = useTheme(); const { layout, height: H, width: W } = useLayout(); const insets = useSafeAreaInsets();
  const open = useStore(s => s.palette); const setOverlay = useStore(s => s.setOverlay);
  const { v, mounted } = useAppear(open, 180);
  const [q, setQ] = useState(''); const [sel, setSel] = useState(0);
  const input = useRef<TextInputInstance>(null);
  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  const close = () => setOverlay('palette', false);

  const { groups, flat } = useMemo(() => {
    if (!open) return { groups: [] as [string, PalItem[]][], flat: [] as PalItem[] };
    const s = useStore.getState(); const qq = q.trim(); const groups: [string, PalItem[]][] = [];
    if (qq.startsWith('#')) {
      const hq = qq.slice(1).trim(); const f = s.files[s.cur]; const hs: PalItem[] = [];
      (f?.content || '').split('\n').forEach((l, i) => { const m = l.match(/^(#{1,6})\s+(.*)$/); if (m && score(hq, m[2])) hs.push({ label: strip(m[2]), q: hq, sub: 'H' + m[1].length, icon: 'hash', s: score(hq, m[2]), run: () => useStore.getState().jumpToLine(i) }); });
      groups.push(['Headings in ' + (f?.name || ''), hs.sort((a, b) => b.s! - a.s!).slice(0, 12)]);
    } else {
      const fl: (PalItem & { id: string })[] = Object.values(s.files).filter(f => projOf(s.projects, f.id)).map(f => {
        const pn = projOf(s.projects, f.id)!.p.name;
        return { id: f.id, label: f.name, q: qq, sub: pn, icon: FT_ICON[f.ext], s: score(qq, f.name + ' ' + pn), run: () => useStore.getState().openFile(f.id) };
      });
      const cmds = commands();
      if (!qq) {
        groups.push(['Recent', s.recents.map(id => fl.find(x => x.id === id)).filter(Boolean).slice(0, 4) as PalItem[]]);
        groups.push(['Commands', cmds.slice(0, 8) as PalItem[]]);
      } else {
        groups.push(['Files', fl.filter(x => x.s).sort((a, b) => b.s! - a.s!).slice(0, 6)]);
        groups.push(['Commands', cmds.map((c: Cmd) => ({ ...c, q: qq, s: score(qq, c.label + ' ' + (c.sub || '')) })).filter(c => c.s).sort((a, b) => b.s - a.s).slice(0, 7)]);
      }
    }
    const g = groups.filter(([, a]) => a.length);
    return { groups: g, flat: g.flatMap(([, a]) => a) };
  }, [open, q]);
  useEffect(() => setSel(0), [q]);

  const run = (i: number) => {
    const it = flat[i]; close();
    if (it) setTimeout(it.run, 10);
    else { const name = q.trim().replace(/^#/, ''); if (name) setTimeout(() => useStore.getState().newNote(null, name), 10); }
  };
  if (!mounted) return null;
  const width = Math.min(620, W - 24);
  const top = layout === 'compact' ? insets.top + 12 : 84;
  let idx = -1;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: v }]}>
      <Pressable accessibilityLabel="Close command bar" style={StyleSheet.absoluteFill} onPress={close} />
      <Animated.View style={{ position: 'absolute', top, left: (W - width) / 2, width, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) }] }}>
        <Glass t={t} rgb={t.popRgb} alpha={0.78} radius={18} blur shadow={`0 0 0 0.5px ${t.sep}, 0 24px 70px rgba(0,0,0,0.3)`} style={{ overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 0.5, borderBottomColor: t.sep }}>
            <Icon name="search" size={19} color={t.mute} />
            <TextInput ref={input} value={q} onChangeText={setQ} placeholder="Search files, headings and commands" placeholderTextColor={t.faint} autoCorrect={false} autoCapitalize="none"
              accessibilityLabel="Search files, headings and commands" returnKeyType="go" blurOnSubmit={false} onSubmitEditing={() => run(sel)}
              onKeyPress={e => {
                const k = (e.nativeEvent as any).key;
                if (k === 'ArrowDown') { (e as any).preventDefault?.(); setSel(s => Math.min(s + 1, flat.length - 1)); }
                else if (k === 'ArrowUp') { (e as any).preventDefault?.(); setSel(s => Math.max(s - 1, 0)); }
                else if (k === 'Escape') close();
              }}
              style={[ui(400), { flex: 1, fontSize: 19, color: t.fg, paddingVertical: 0, outlineStyle: 'none' } as any]} />
            {isWeb ? <Kbd t={t}>esc</Kbd> : <Pressable accessibilityRole="button" onPress={close} hitSlop={8}><Text style={[ui(500), { color: t.accent, fontSize: 14 }]}>Cancel</Text></Pressable>}
          </View>
          <ScrollView style={{ maxHeight: Math.min(380, H * (layout === 'compact' ? 0.42 : 0.6)) }} contentContainerStyle={{ padding: 6 }} keyboardShouldPersistTaps="always">
            {groups.length === 0 && <Text style={[ui(400), { padding: 22, textAlign: 'center', color: t.mute }]}>Nothing matches “{q}”. Press {isWeb ? '⏎' : 'Go'} to create a note with that name.</Text>}
            {groups.map(([title, items]) => (
              <View key={title}>
                <Text style={[ui(600), { paddingTop: 8, paddingHorizontal: 10, paddingBottom: 4, fontSize: 11, color: t.faint }]}>{title}</Text>
                {items.map(it => {
                  idx++; const i = idx; const on = i === sel; const c = on ? t.onAccent : t.fg;
                  return (
                    <Pressable key={i} accessibilityRole="button" onPress={() => run(i)} onHoverIn={() => setSel(i)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: isWeb ? 7 : 10, paddingHorizontal: 10, borderRadius: 9, backgroundColor: on ? t.accent : 'transparent' }}>
                      {it.icon && <Icon name={it.icon} color={on ? t.onAccent : t.mute} />}
                      <Text numberOfLines={1} style={[ui(400), { flexShrink: 1, fontSize: 13, color: c }]}>
                        <HiLabel t={t} label={it.label} q={it.q} sel={on} />
                        {!!it.sub && <Text style={{ color: on ? t.onAccent : t.faint, fontSize: 12 }}>{'  ' + it.sub}</Text>}
                      </Text>
                      {showKeys && !!it.kbd && <Text style={[ui(400), { marginLeft: 'auto', fontSize: 12, color: on ? t.onAccent : t.mute }]}>{kbd(it.kbd)}</Text>}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ScrollView>
          {isWeb && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, paddingVertical: 8, paddingHorizontal: 16, borderTopWidth: 0.5, borderTopColor: t.sep }}>
              {['↑↓ move', '⏎ open', 'Type # to jump to a heading'].map(s => <Text key={s} style={[ui(400), { fontSize: 11.5, color: t.faint }]}>{s}</Text>)}
            </View>
          )}
        </Glass>
      </Animated.View>
    </Animated.View>
  );
}

/* ---------- new project sheet ---------- */
export function NewProjectSheet() {
  const t = useTheme(); const { width: W } = useLayout(); const insets = useSafeAreaInsets();
  const open = useStore(s => s.np); const projects = useStore(s => s.projects);
  const { v, mounted } = useAppear(open, 300);
  const [name, setName] = useState(''); const [color, setColor] = useState(PROJ_COLORS[3]); const [readme, setReadme] = useState(true);
  const input = useRef<TextInputInstance>(null);
  useEffect(() => { if (open) { setName(''); setColor(PROJ_COLORS[projects.length % PROJ_COLORS.length]); setTimeout(() => input.current?.focus(), 80); } }, [open]);
  if (!mounted) return null;
  const close = () => useStore.getState().setOverlay('np', false);
  const create = () => useStore.getState().createProject(name.trim() || 'Poems', color, readme);
  const width = Math.min(460, W - 16);
  const narrow = width < 400;
  const field = (label: string, children: React.ReactNode) => (
    <View style={{ flexDirection: narrow ? 'column' : 'row', alignItems: narrow ? 'stretch' : 'center', gap: narrow ? 6 : 10, marginBottom: 12 }}>
      <Text style={[ui(400), { width: narrow ? undefined : 84, textAlign: narrow ? 'left' : 'right', color: t.mute, fontSize: 12.5 }]}>{label}</Text>
      <View style={{ flex: narrow ? undefined : 1 }}>{children}</View>
    </View>
  );
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: v, backgroundColor: 'rgba(0,0,0,0.12)' }]}>
      <Pressable accessibilityLabel="Cancel" style={StyleSheet.absoluteFill} onPress={close} />
      <Animated.View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: (W - width) / 2, width, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-420, 0] }) }] }}>
        <Glass t={t} rgb={t.popRgb} alpha={0.92} radius={18} blur edge={false} shadow={`0 0 0 0.5px ${t.sep}, 0 24px 60px rgba(0,0,0,0.28)`}
          style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0, paddingTop: 22 + (narrow ? insets.top : 0), paddingHorizontal: 22, paddingBottom: 18 }}>
          <Text accessibilityRole="header" style={[ui(600), { fontSize: 15, color: t.fg, marginBottom: 4 }]}>New Project</Text>
          <Text style={[ui(400), { fontSize: 12.5, color: t.mute, marginBottom: 16 }]}>A project is a folder. Everything inside it shows up in the sidebar.</Text>
          {field('Name',
            <TextInput ref={input} value={name} onChangeText={setName} placeholder="Poems" placeholderTextColor={t.faint} onSubmitEditing={create} autoCorrect={false} accessibilityLabel="Project name"
              style={[ui(400), { height: 30, borderRadius: 8, backgroundColor: t.field, borderWidth: 0.5, borderColor: t.sep, paddingHorizontal: 10, paddingVertical: 0, color: t.fg, fontSize: 13 }]} />)}
          {field('Location', <Text style={[ui(400), { fontSize: 12, color: t.mute }]}>Mark My Words/<Text style={[ui(600), { color: t.fg }]}>{name.trim() || 'Poems'}</Text></Text>)}
          {field('Color',
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', paddingVertical: 4, paddingHorizontal: 4 }}>
              {PROJ_COLORS.map(c => <Swatch key={c} color={c} on={c === color} label={`Color ${c}`} onPress={() => setColor(c)} />)}
            </View>)}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: narrow ? 0 : 94 }}>
            <Switch t={t} value={readme} onChange={setReadme} label="Start with a README.md" />
            <Text style={[ui(400), { fontSize: 13, color: t.fg }]}>Start with a README.md</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
            <Button t={t} label="Cancel" onPress={close} />
            <Button t={t} label="Create Project" primary onPress={create} />
          </View>
        </Glass>
      </Animated.View>
    </Animated.View>
  );
}

/* ---------- keyboard shortcuts HUD ---------- */
export function ShortcutsHud() {
  const t = useTheme(); const { width: W } = useLayout();
  const open = useStore(s => s.hud); const { v, mounted } = useAppear(open, 200);
  if (!mounted) return null;
  const width = Math.min(560, W - 24); const two = width > 440;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: v, alignItems: 'center', justifyContent: 'center' }]}>
      <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => useStore.getState().setOverlay('hud', false)} />
      <Glass t={t} rgb={t.popRgb} alpha={0.84} radius={20} blur edge={false} shadow={`0 0 0 0.5px ${t.sep}, 0 24px 70px rgba(0,0,0,0.3)`} style={{ width, paddingVertical: 20, paddingHorizontal: 24 }}>
        <Text accessibilityRole="header" style={[ui(600), { fontSize: 15, color: t.fg, marginBottom: 12 }]}>Keyboard shortcuts</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 }}>
          {SHORTCUTS.map(([a, k]) => (
            <View key={a} style={{ width: two ? (width - 48 - 28) / 2 : '100%', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 0.5, borderBottomColor: t.sep }}>
              <Text style={[ui(400), { fontSize: 12.5, color: t.fg }]}>{a}</Text>
              <Text style={[ui(600), { fontSize: 12, color: t.mute }]}>{kbd(k)}</Text>
            </View>
          ))}
        </View>
        {!isDesktop && <Text style={[ui(400), { marginTop: 12, fontSize: 11.5, color: t.mute }]}>In a browser some shortcuts belong to the browser. {isWeb && !/Mac/.test(navigator.platform) ? 'Ctrl' : 'Control'} works in their place here.</Text>}
      </Glass>
    </Animated.View>
  );
}
