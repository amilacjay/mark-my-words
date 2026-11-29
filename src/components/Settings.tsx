import React, { ReactNode, useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MenuItem, Settings as S, SettingsTab, useStore } from '../store';
import { useTheme, useLayout } from '../theme/useTheme';
import { GlassLevel, Theme, rgba } from '../theme/tokens';
import { FONTS, FontKey, face, mono, ui } from '../theme/fonts';
import { assistantName, deviceWord, fileBrowser, isDesktop, isWeb } from '../lib/platform';
import { notesRoot, revealRoot } from '../lib/desktop';
import Icon, { IconName } from './Icon';
import { Btn, Button, Glass, Orb, Seg, Slider, Switch, useAppear } from './ui';
import { AccentSwatches, EditorThemes, ThemeTiles } from './pickers';

const TABS: [SettingsTab, string, IconName][] = [['general', 'General', 'gear'], ['appearance', 'Appearance', 'half'], ['editor', 'Editor', 'pencil'], ['ai', 'Intelligence', 'sparkle'], ['files', 'Files', 'md']];

/** A pop-up button, like a macOS select. */
export function Select({ t, value, options, onChange, label }: { t: Theme; value: string; options: [string, string][]; onChange: (v: string) => void; label: string }) {
  const ref = useRef<ViewInstance>(null);
  const open = () => ref.current?.measureInWindow((x, y, w, h) => {
    const items: MenuItem[] = options.map(([v, l]) => ({ label: l, check: v === value, run: () => onChange(v) }));
    useStore.getState().showMenu(items, x, y + h + 4, Math.max(w, 220));
  });
  return (
    <View ref={ref} collapsable={false} style={{ alignSelf: 'flex-start' }}>
      <Btn accessibilityRole="button" accessibilityLabel={label} onPress={open}
        style={({ hovered }) => ({ height: 28, minWidth: 190, borderRadius: 8, backgroundColor: hovered ? t.active : t.field, borderWidth: 0.5, borderColor: t.sep, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <Text style={[ui(400), { fontSize: 13, color: t.fg }]}>{options.find(o => o[0] === value)?.[1]}</Text>
        <Icon name="chevDown" size={11} color={t.mute} />
      </Btn>
    </View>
  );
}

function Row({ t, label, children, stacked, last }: { t: Theme; label: string; children: ReactNode; stacked: boolean; last?: boolean }) {
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', gap: stacked ? 10 : 14, paddingVertical: stacked ? 14 : 11, borderBottomWidth: last ? 0 : 0.5, borderBottomColor: t.sep }}>
      <Text style={[ui(stacked ? 600 : 400), { width: stacked ? undefined : 150, textAlign: stacked ? 'left' : 'right', paddingTop: stacked ? 0 : 5, fontSize: stacked ? 12 : 12.5, color: t.mute }]}>{label}</Text>
      <View style={{ flex: stacked ? undefined : 1, minWidth: 0, gap: 8 }}>{children}</View>
    </View>
  );
}
const Hint = ({ t, children }: { t: Theme; children: ReactNode }) => <Text style={[ui(400), { fontSize: 11.5, lineHeight: 16.5, color: t.faint }]}>{children}</Text>;

function Toggle({ t, k, label }: { t: Theme; k: keyof S; label: string }) {
  const v = useStore(s => s.settings[k]) as boolean; const setS = useStore(s => s.setS);
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: v }} onPress={() => setS({ [k]: !v } as Partial<S>)}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, maxWidth: 420 }}>
      <Text style={[ui(400), { fontSize: 13, color: t.fg, flex: 1 }]}>{label}</Text>
      <Switch t={t} value={v} onChange={nv => setS({ [k]: nv } as Partial<S>)} label={label} />
    </Pressable>
  );
}
function Range({ t, k, min, max, unit }: { t: Theme; k: 'wsize' | 'psize' | 'measure'; min: number; max: number; unit: string }) {
  const v = useStore(s => s.settings[k]); const setS = useStore(s => s.setS);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Slider t={t} value={v} min={min} max={max} label={unit} onChange={n => setS({ [k]: n } as Partial<S>)} />
      <Text style={[ui(400), { fontSize: 12, color: t.mute, minWidth: 84, fontVariant: ['tabular-nums'] }]}>{v} {unit}</Text>
    </View>
  );
}

function Body({ t, tab, stacked }: { t: Theme; tab: SettingsTab; stacked: boolean }) {
  const s = useStore(st => st.settings); const setS = useStore(st => st.setS);
  const fontOpts = (Object.keys(FONTS) as FontKey[]).map(k => [k, FONTS[k].name] as [string, string]);
  const R = (label: string, children: ReactNode, last?: boolean) => <Row t={t} label={label} stacked={stacked} last={last}>{children}</Row>;
  if (tab === 'general') return <>
    {R('When the app opens', <Select t={t} label="When the app opens" value={s.launch} onChange={v => setS({ launch: v as S['launch'] })} options={[['last', 'Reopen my last document'], ['new', 'Start a new note']]} />)}
    {isDesktop
      ? R('Notes folder', <><Text selectable style={[ui(600), { fontSize: 13, color: t.fg }]}>{notesRoot()}</Text>
          <Button t={t} label={`Show in ${fileBrowser}`} onPress={() => { revealRoot(); }} style={{ alignSelf: 'flex-start' }} />
          <Hint t={t}>Each project is a folder and each note a plain file. Edit them in any app or sync the folder with OneDrive or Git; changes show up when you come back.</Hint></>)
      : R('Your notes', <><Text style={[ui(400), { fontSize: 13, color: t.fg }]}>Saved on this {deviceWord} as plain text, as you type.</Text>
          <Hint t={t}>No account and no cloud. Use the Share menu to export any note as Markdown, HTML or PDF.</Hint></>)}
    {R('Sidebar', <Toggle t={t} k="recentsOn" label="Show Recents" />, true)}
  </>;
  if (tab === 'appearance') return <>
    {R('Appearance', <ThemeTiles t={t} />)}
    {R('Accent', <><AccentSwatches t={t} /><Hint t={t}>Selected text gets a highlighter tint of this color.</Hint></>)}
    {R('Glass', <><Seg<GlassLevel> t={t} value={s.glass} onChange={v => setS({ glass: v })} opts={[{ value: 'off', label: 'Off' }, { value: 'subtle', label: 'Subtle' }, { value: 'full', label: 'Full' }]} />
      <Hint t={t}>How much of the background shows through the sidebar and panels. Off is easiest to read.</Hint></>)}
    {R('Editor theme', <EditorThemes t={t} />)}
    {R('Writing font', <><Select t={t} label="Writing font" value={s.font} onChange={v => setS({ font: v as FontKey })} options={fontOpts} />
      <Range t={t} k="wsize" min={13} max={24} unit="pt" />
      <View style={{ paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8, backgroundColor: t.paper, borderWidth: 0.5, borderColor: t.rule, maxWidth: 360 }}>
        <Text style={[face(s.font), { fontSize: s.wsize, color: t.ink }]}>The quick note you’ll actually finish.</Text>
      </View></>)}
    {R('Preview font', <><Select t={t} label="Preview font" value={s.pfont} onChange={v => setS({ pfont: v as FontKey })} options={fontOpts} /><Range t={t} k="psize" min={13} max={22} unit="pt" /></>)}
    {R('Line width', <Range t={t} k="measure" min={50} max={100} unit="characters" />, true)}
  </>;
  if (tab === 'editor') return <>
    {R('Typing', <View style={{ gap: 12 }}>
      <Toggle t={t} k="autopair" label="Wrap selection when typing * _ ` ( [" />
      <Toggle t={t} k="lists" label="Continue lists and tasks on Return" />
      <Toggle t={t} k="smartq" label="Smart quotes" />
      <Toggle t={t} k="spell" label="Check spelling while typing" />
    </View>)}
    {R('Calm', <View style={{ gap: 12 }}>
      <Toggle t={t} k="hideTb" label="Hide toolbar while typing" />
      {isWeb && <Toggle t={t} k="typewriter" label="Typewriter scrolling" />}
      <Toggle t={t} k="dim" label="Focus mode dims other paragraphs" />
    </View>)}
    {R('New files', <Seg t={t} value={s.newExt} onChange={v => setS({ newExt: v })} opts={[{ value: 'md', label: '.md' }, { value: 'txt', label: '.txt' }]} />, true)}
  </>;
  if (tab === 'ai') return <>
    {R(assistantName, <><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: t.field }}>
      <Orb /><View style={{ flex: 1 }}><Text style={[ui(600), { fontSize: 13, color: t.fg }]}>Ready</Text><Text style={[ui(400), { fontSize: 12, color: t.mute }]}>Runs on this {deviceWord}. Your documents never leave it.</Text></View>
    </View><Hint t={t}>Select text first to work on just that part. Replies are simulated in this version.</Hint></>)}
    {R('Connect a model', <>
      <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: t.field }}><Text style={[ui(600), { fontSize: 11.5, color: t.mute }]}>Coming in 2.0</Text></View>
      {[['OpenAI-compatible endpoint', 'Any server that speaks the OpenAI API'], ['Anthropic', 'Claude models with your API key'], ['Google', 'Gemini models with your API key'], ['Ollama', 'Local models on your computer'], ['LM Studio', 'Local models on your computer']].map(([n, d], i, a) => (
        <View key={n} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: i === a.length - 1 ? 0 : 0.5, borderBottomColor: t.sep, maxWidth: 420 }}>
          <View style={{ flex: 1 }}><Text style={[ui(500), { fontSize: 13, color: t.fg }]}>{n}</Text><Text style={[ui(400), { fontSize: 11.5, color: t.faint }]}>{d}</Text></View>
          <Button t={t} label="Connect…" small disabled />
        </View>
      ))}
      <Hint t={t}>Keys will be kept in your device’s secure storage. You choose per project which model can read your files, and each reply shows where it came from.</Hint>
    </>, true)}
  </>;
  return <>
    {R('File types', <View style={{ borderRadius: 8 }}>
      {[['Type', 'Extensions', 'Opens in'], ['Markdown', '.md .markdown', 'Write · Split · Read'], ['Plain text', '.txt', 'Write · Read'], ['JSON', '.json', 'Validated, formatted'], ['CSV', '.csv', 'Sortable table']].map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: t.sep }}>
          {r.map((c, j) => <Text key={j} style={[i === 0 ? ui(600) : j === 1 ? mono() : ui(400), { flex: j === 2 ? 1.3 : 1, paddingVertical: 6, paddingHorizontal: 8, fontSize: i === 0 ? 11 : j === 1 ? 11.5 : 12.5, color: i === 0 ? t.faint : j === 1 ? t.mute : t.fg }]}>{c}</Text>)}
        </View>
      ))}
    </View>)}
    {R('New files use', <Text style={[ui(400), { fontSize: 13, color: t.fg, paddingTop: 4 }]}>UTF-8 · LF line endings</Text>, true)}
  </>;
}

export default function SettingsWindow() {
  const t = useTheme(); const { layout, width: W, height: H } = useLayout(); const insets = useSafeAreaInsets();
  const open = useStore(s => s.settingsOpen); const tab = useStore(s => s.settingsTab);
  const { v, mounted } = useAppear(open, 280);
  if (!mounted) return null;
  const full = layout === 'compact';
  const w = full ? W : Math.min(660, W - 24), h = full ? H : Math.min(640, H - 48);
  const close = () => useStore.getState().closeSettings();
  const title = TABS.find(x => x[0] === tab)![1];
  return (
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', opacity: v }]}>
      {!full && <Pressable accessibilityLabel="Close Settings" style={StyleSheet.absoluteFill} onPress={close} />}
      <Animated.View accessibilityViewIsModal style={{ width: w, height: h, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
        <Glass t={t} rgb={t.winRgb} alpha={full ? Math.max(t.wa, 0.9) : Math.max(t.wa, 0.55)} radius={full ? 0 : 20} blur
          shadow={full ? undefined : `0 0 0 0.5px rgba(0,0,0,0.28), 0 40px 90px -10px rgba(0,0,0,0.5)`} style={{ flex: 1, overflow: 'hidden', paddingTop: full ? insets.top : 0 }}>
          <View style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Btn accessibilityRole="button" accessibilityLabel="Close Settings" onPress={close} hitSlop={10}
              style={() => ({ position: 'absolute', left: 16, top: 16, width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF5F57', alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.18)' })}>
              {({ hovered }) => (hovered || !isWeb) ? <Icon name="x" size={9} color="rgba(0,0,0,0.6)" strokeWidth={2.2} /> : null}
            </Btn>
            <Text accessibilityRole="header" style={[ui(600), { fontSize: 13, color: t.fg }]}>{title}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, borderBottomWidth: 0.5, borderBottomColor: t.sep }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 4, paddingBottom: 10, paddingHorizontal: 8 }}>
            {TABS.map(([k, l, ic]) => {
              const on = k === tab;
              return (
                <Btn key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => useStore.getState().openSettings(k)}
                  style={({ hovered }) => ({ width: full ? 72 : 86, alignItems: 'center', gap: 4, paddingTop: 7, paddingBottom: 6, borderRadius: 10, backgroundColor: on ? t.active : hovered ? t.hover : 'transparent' })}>
                  <Icon name={ic} size={20} strokeWidth={1.4} color={on ? t.accent : t.mute} />
                  <Text style={[ui(400), { fontSize: 11.5, color: on ? t.fg : t.mute }]}>{l}</Text>
                </Btn>
              );
            })}
          </ScrollView>
          <ScrollView style={{ flex: 1, backgroundColor: rgba(t.glassRgb, Math.min(1, t.ga + 0.3)) }} contentContainerStyle={{ paddingTop: full ? 8 : 22, paddingHorizontal: full ? 20 : 34, paddingBottom: 26 + (full ? insets.bottom : 0) }}>
            <Body t={t} tab={tab} stacked={w < 560} />
          </ScrollView>
        </Glass>
      </Animated.View>
    </Animated.View>
  );
}
