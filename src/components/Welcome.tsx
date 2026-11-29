import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEF, useStore } from '../store';
import { useTheme, useLayout } from '../theme/useTheme';
import { Theme, rgba } from '../theme/tokens';
import { display, face, ui } from '../theme/fonts';
import { deviceWord, isDesktop, isWeb } from '../lib/platform';
import Icon from './Icon';
import { Btn, Glass, useAppear } from './ui';
import { AccentSwatches, FontCards, ThemeTiles } from './pickers';

const nd = Platform.OS !== 'web';
const ICON = require('../../assets/app-icon.png');

function Wordmark({ t, show }: { t: Theme; show: boolean }) {
  const w = useRef(new Animated.Value(0)).current; const [ww, setWW] = useState(0);
  useEffect(() => { if (!show || !ww) return; w.setValue(0); Animated.timing(w, { toValue: 1, duration: 750, delay: 450, useNativeDriver: false }).start(); }, [show, ww]);
  const size = 34;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 18, marginBottom: 8 }} accessibilityRole="header" accessible accessibilityLabel="Mark My Words">
      <Text style={[display(), { fontSize: size, lineHeight: size * 1.1, letterSpacing: -0.015 * size, color: t.fg }]}>Mark My </Text>
      <View onLayout={e => setWW(e.nativeEvent.layout.width)}>
        <Animated.View style={{ position: 'absolute', left: -4, bottom: size * 0.12, height: size * 0.46, borderRadius: 3, backgroundColor: rgba(t.accentRgb, 0.32), width: w.interpolate({ inputRange: [0, 1], outputRange: [0, ww + 9] }) }} />
        <Text style={[display(), { fontSize: size, lineHeight: size * 1.1, letterSpacing: -0.015 * size, color: t.fg }]}>Words</Text>
      </View>
    </View>
  );
}

function Caret({ t, h }: { t: Theme; h: number }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.delay(550), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: nd }), Animated.delay(550), Animated.timing(v, { toValue: 1, duration: 0, useNativeDriver: nd })])); l.start(); return () => l.stop(); }, []);
  return <Animated.View style={{ width: 2, height: h, backgroundColor: t.accent, opacity: v, marginLeft: 1 }} />;
}

/* A live sample of the chosen theme, font and accent. */
function Sample({ t }: { t: Theme }) {
  const font = useStore(s => s.settings.font); const fs = 14.5, lh = fs * 1.6;
  const base = [face(font), { fontSize: fs, lineHeight: lh, color: t.ink }];
  return (
    <View style={{ borderRadius: 12, backgroundColor: t.paper, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 14, boxShadow: '0 0 0 0.5px rgba(0,0,0,0.12), 0 8px 24px -8px rgba(0,0,0,0.2)' } as any}>
      <Text style={base}><Text style={{ color: t.mk }}># </Text><Text style={face(font, 'semibold')}>Monday, first draft</Text></Text>
      <Text style={[base, { marginTop: lh }]}>The best ideas arrive <Text style={{ backgroundColor: t.sel }}>mid-sentence</Text>. Write them down before they leave.</Text>
      <Text style={[base, { marginTop: lh }]}><Text style={{ color: t.accent }}>-</Text> <Text style={{ color: t.mk }}>[x]</Text> Pick a font</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={base}><Text style={{ color: t.accent }}>-</Text> <Text style={{ color: t.mk }}>[ ]</Text> Write something true</Text><Caret t={t} h={fs * 1.1} />
      </View>
      <Text style={[ui(500), { marginTop: 8, fontSize: 10.5, color: t.ink3, letterSpacing: 0.2 }]}>Live preview of your choices</Text>
    </View>
  );
}

export default function Welcome() {
  const t = useTheme(); const { layout, width: W, height: H } = useLayout(); const insets = useSafeAreaInsets();
  const open = useStore(s => s.welcome);
  const { v, mounted } = useAppear(open, 300);
  if (!mounted) return null;
  const st = useStore.getState;
  const start = () => st().startWriting();
  const skip = () => { st().setS({ theme: DEF.theme, accent: DEF.accent, font: DEF.font }); st().startWriting(); };
  const full = layout === 'compact' || H < 620;

  const left = (
    <View style={full ? { paddingHorizontal: 6 } : { flex: 1 }}>
      <Image source={ICON} accessibilityIgnoresInvertColors style={{ width: 84, height: 84, borderRadius: 18 }} />
      <Wordmark t={t} show={open} />
      <Text style={[ui(400), { color: t.mute, fontSize: 14, lineHeight: 20 }]}>A quiet place for your words.</Text>
      {!full && <View style={{ marginTop: 'auto' }}><Sample t={t} /></View>}
    </View>
  );
  const Lbl = ({ children }: { children: string }) => <Text style={[ui(600), { fontSize: 11.5, color: t.mute, marginBottom: 8 }]}>{children}</Text>;
  const right = (
    <View style={full ? {} : { flex: 1 }}>
      <Text style={[ui(600), { fontSize: 20, color: t.fg, letterSpacing: -0.2 }]}>Make it yours</Text>
      <Text style={[ui(400), { fontSize: 13, color: t.mute, marginTop: 4, marginBottom: 18 }]}>Three quick choices. You can change any of them later.</Text>
      <View style={{ marginBottom: 16 }}><Lbl>Appearance</Lbl><ThemeTiles t={t} /></View>
      <View style={{ marginBottom: 16 }}><Lbl>Writing font</Lbl><FontCards t={t} compact={full} /></View>
      <View style={{ marginBottom: 16 }}><Lbl>Accent</Lbl><AccentSwatches t={t} /></View>
      {full && <View style={{ marginBottom: 16 }}><Sample t={t} /></View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 }}>
        <Icon name="folder" color={t.mute} />
        {isDesktop
          ? <Text style={[ui(400), { flex: 1, fontSize: 12.5, color: t.mute }]}>Projects live in <Text style={[ui(600), { color: t.fg }]}>Documents › Mark My Words</Text> as plain files.</Text>
          : <Text style={[ui(400), { flex: 1, fontSize: 12.5, color: t.mute }]}>Notes are saved as plain text <Text style={[ui(600), { color: t.fg }]}>on this {deviceWord}</Text>. No account needed.</Text>}
      </View>
      <View style={{ marginTop: full ? 24 : 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, gap: 12 }}>
        <Pressable accessibilityRole="button" onPress={skip} hitSlop={8}><Text style={[ui(500), { fontSize: 13, color: t.mute }]}>Skip and use defaults</Text></Pressable>
        <Btn accessibilityRole="button" onPress={start}
          style={({ hovered }) => ({ height: 38, paddingHorizontal: 18, borderRadius: 12, backgroundColor: t.accent, flexDirection: 'row', alignItems: 'center', gap: 10,
            transform: [{ translateY: hovered ? -1 : 0 }], boxShadow: `0 1px 2px rgba(0,0,0,0.18), 0 8px 20px -6px rgba(${t.accentRgb},0.6)` } as any)}>
          <Text style={[ui(600), { fontSize: 14, color: t.onAccent }]}>Start Writing</Text>
          {isWeb && <Text style={[ui(600), { fontSize: 12, color: t.onAccent, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.22)' }]}>⏎</Text>}
        </Btn>
      </View>
    </View>
  );

  const anim = { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] };
  if (full) return (
    <Animated.View style={[StyleSheet.absoluteFill, anim]} accessibilityViewIsModal>
      <Glass t={t} rgb={t.winRgb} alpha={Math.max(t.wa, 0.86)} radius={0} blur edge={false} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 36, paddingBottom: insets.bottom + 28, paddingHorizontal: 22, gap: 28, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
          {left}{right}
        </ScrollView>
      </Glass>
    </Animated.View>
  );
  const w = Math.min(780, W - 32), h = Math.min(588, H - 48);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, anim]} accessibilityViewIsModal>
      <Glass t={t} rgb={t.winRgb} alpha={t.wa} radius={20} blur shadow="0 0 0 0.5px rgba(0,0,0,0.28), 0 40px 90px -10px rgba(0,0,0,0.5)" style={{ width: w, height: h, padding: 8, flexDirection: 'row', gap: 8 }}>
        <Glass t={t} rgb={t.glassRgb} alpha={t.ga} radius={14} style={{ width: 300, paddingTop: 44, paddingHorizontal: 26, paddingBottom: 22 }}>{left}</Glass>
        <Glass t={t} rgb={t.glassRgb} alpha={Math.min(1, t.ga + 0.25)} radius={14} style={{ flex: 1, minWidth: 0, paddingTop: 30, paddingHorizontal: 30, paddingBottom: 20 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>{right}</ScrollView>
        </Glass>
      </Glass>
    </Animated.View>
  );
}
