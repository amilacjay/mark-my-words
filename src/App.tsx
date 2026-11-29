import React, { useEffect, useRef, useState } from 'react';
import { Animated, AppState, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { flushStorage, useStore } from './store';
import { FONT_FILES } from './theme/fonts';
import { rgba } from './theme/tokens';
import { useIsDark, useLayout, useTheme } from './theme/useTheme';
import { isDesktop, isWeb } from './lib/platform';
import { startDesktop } from './lib/desktop';
import TitleBar, { TITLE_BAR_H, useAltMenu } from './components/TitleBar';
import { Wallpaper } from './components/ui';
import Sidebar from './components/Sidebar';
import Main from './components/Main';
import Inspector from './components/Inspector';
import { MenuPopover, NewProjectSheet, Palette, ShortcutsHud, Toast } from './components/Overlays';
import SettingsWindow from './components/Settings';
import Welcome from './components/Welcome';

const nd = Platform.OS !== 'web';
const SIDEBAR_W = 248, INSP_W = 320, GAP = 8;

/** Animates a number towards a target (used for panel widths and slide-overs). */
function useTo(target: number, duration = 320, native = false) {
  const v = useRef(new Animated.Value(target)).current;
  useEffect(() => { Animated.timing(v, { toValue: target, duration, useNativeDriver: native }).start(); }, [target]);
  return v;
}

/* ---------- keyboard shortcuts (web and desktop browsers) ---------- */
/** e.code is layout-independent, but injected or remapped keys can leave it empty; fall back to e.key. */
const KEY_CODES: Record<string, string> = { '\\': 'Backslash', '.': 'Period', ',': 'Comma', '/': 'Slash' };
function keyCode(e: KeyboardEvent) {
  if (e.code) return e.code;
  const k = e.key;
  if (/^[a-z]$/i.test(k)) return 'Key' + k.toUpperCase();
  if (/^[0-9]$/.test(k)) return 'Digit' + k;
  return KEY_CODES[k] || k;
}
function useShortcuts() {
  useEffect(() => {
    if (!isWeb) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const s = useStore.getState();
      if (s.welcome) { if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); s.startWriting(); } return; }
      if (e.key === 'Escape') {
        if (s.menu) return s.closeMenu();
        if (s.hud) return s.setOverlay('hud', false);
        if (s.np) return s.setOverlay('np', false);
        if (s.palette) return s.setOverlay('palette', false);
        if (s.settingsOpen) return s.closeSettings();
        if (s.focus) return s.toggleFocus(false);
        if (s.drawer) return s.setDrawer(false);
        return;
      }
      if (!(e.metaKey || e.ctrlKey)) return;
      const go = (fn: () => void) => { e.preventDefault(); e.stopPropagation(); fn(); };
      switch (keyCode(e)) {
        case 'KeyK': return go(() => s.setOverlay('palette', true));
        case 'Backslash': return go(() => (e.altKey ? s.toggleInspector() : window.innerWidth < 760 ? s.setDrawer(!s.drawer) : s.toggleSidebar()));
        case 'Digit1': return go(() => s.setMode('write'));
        case 'Digit2': return go(() => s.setMode('split'));
        case 'Digit3': return go(() => s.setMode('read'));
        case 'Period': return go(() => s.toggleFocus());
        case 'Comma': return go(() => s.openSettings());
        case 'Slash': return go(() => s.setOverlay('hud', true));
        case 'KeyI': if (e.shiftKey) return go(() => s.toggleInspector()); return;
        case 'KeyN': return go(() => (e.shiftKey ? s.setOverlay('np', true) : s.newNote()));
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}

function Shell() {
  const t = useTheme(); const dark = useIsDark(); const { layout, width: W } = useLayout(); const insets = useSafeAreaInsets();
  const sidebar = useStore(s => s.sidebar), insp = useStore(s => s.insp), focus = useStore(s => s.focus), drawer = useStore(s => s.drawer), welcome = useStore(s => s.welcome);
  const st = useStore.getState;
  useShortcuts();
  useAltMenu();

  const compact = layout === 'compact', wide = layout === 'wide';
  const sbInline = !compact && sidebar && !focus;
  const inspInline = wide && insp && !focus;
  const inspFloat = !wide && insp && !focus;
  const sbW = useTo(sbInline ? SIDEBAR_W + GAP : 0);
  const sbOp = useTo(sbInline ? 1 : 0, 200);
  const inW = useTo(inspInline ? INSP_W + GAP : 0);
  const inOp = useTo(inspInline ? 1 : 0, 250);
  const drawerV = useTo(compact && drawer && !focus ? 1 : 0, 280, nd);
  const floatV = useTo(inspFloat ? 1 : 0, 280, nd);
  const winOp = useTo(welcome ? 0 : 1, 300, nd);
  const floatW = Math.min(340, W - 16);

  const pad = { paddingTop: insets.top + TITLE_BAR_H + GAP, paddingBottom: insets.bottom + GAP, paddingLeft: insets.left + GAP, paddingRight: insets.right + GAP };
  const barStyle = !dark && t.wa > 0.6 ? 'dark' : 'light';

  return (
    <View style={{ flex: 1, backgroundColor: '#213565' }}>
      <StatusBar style={barStyle} />
      <Wallpaper dark={dark} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: rgba(t.winRgb, t.wa) }]} pointerEvents="none" />
      <TitleBar light={barStyle === 'dark'} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={[{ flex: 1, flexDirection: 'row', opacity: winOp }, pad]} pointerEvents={welcome ? 'none' : 'auto'}>
          {!compact && (
            <Animated.View style={{ width: sbW, opacity: sbOp, overflow: 'hidden' }}>
              <View style={{ width: SIDEBAR_W, flex: 1 }}><Sidebar /></View>
            </Animated.View>
          )}
          <Main showSbToggle={compact || !sidebar || focus} onSidebar={() => (compact ? st().setDrawer(true) : st().toggleSidebar(true))} />
          {wide && (
            <Animated.View style={{ width: inW, opacity: inOp, overflow: 'hidden', alignItems: 'flex-end' }}>
              <View style={{ width: INSP_W, flex: 1 }}><Inspector onClose={() => st().toggleInspector(false)} /></View>
            </Animated.View>
          )}

          {/* phone: sidebar slides over the page */}
          {compact && (
            <>
              <Animated.View pointerEvents={drawer ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { opacity: drawerV, backgroundColor: 'rgba(0,0,0,0.25)' }]}>
                <Pressable accessibilityLabel="Close sidebar" style={StyleSheet.absoluteFill} onPress={() => st().setDrawer(false)} />
              </Animated.View>
              <Animated.View pointerEvents={drawer ? 'auto' : 'none'} style={{ position: 'absolute', left: pad.paddingLeft, top: pad.paddingTop, bottom: pad.paddingBottom, width: SIDEBAR_W, opacity: drawerV,
                transform: [{ translateX: drawerV.interpolate({ inputRange: [0, 1], outputRange: [-SIDEBAR_W - 24, 0] }) }] }}>
                <Sidebar onClose={() => st().setDrawer(false)} />
              </Animated.View>
            </>
          )}
          {/* tablet and phone: the inspector floats over the page */}
          {!wide && (
            <Animated.View pointerEvents={inspFloat ? 'auto' : 'none'} style={{ position: 'absolute', right: pad.paddingRight, top: pad.paddingTop, bottom: pad.paddingBottom, width: floatW, opacity: floatV,
              transform: [{ translateX: floatV.interpolate({ inputRange: [0, 1], outputRange: [floatW + 24, 0] }) }] }}>
              <Inspector floating onClose={() => st().toggleInspector(false)} />
            </Animated.View>
          )}
          <Toast />
        </Animated.View>
      </KeyboardAvoidingView>
      <Palette />
      <NewProjectSheet />
      <ShortcutsHud />
      <SettingsWindow />
      <Welcome />
      <MenuPopover />
    </View>
  );
}

function Boot() {
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const hydrated = useStore(s => s.hydrated);
  const booted = useRef(false);
  const [diskReady, setDiskReady] = useState(!isDesktop);

  useEffect(() => {
    if (!hydrated || booted.current) return; booted.current = true;
    if (isDesktop) startDesktop().finally(() => { setDiskReady(true); afterLoad(); }); else afterLoad();
  }, [hydrated]);

  const afterLoad = () => {
    const s = useStore.getState();
    if (!s.onboarded) s.setOverlay('welcome', true);
    else if (s.settings.launch === 'new') s.newNote();
    else s.openFile(s.cur);
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', st => { if (st !== 'active') flushStorage(); });
    const unload = () => { flushStorage(); };
    if (isWeb) window.addEventListener('beforeunload', unload);
    return () => { sub.remove(); if (isWeb) window.removeEventListener('beforeunload', unload); };
  }, []);

  if ((!fontsLoaded && !fontError) || !hydrated || !diskReady) return <View style={{ flex: 1, backgroundColor: '#213565' }}><Wallpaper dark={false} /></View>;
  return <Shell />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Boot />
    </SafeAreaProvider>
  );
}
