import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { useStore } from '../store';
import { ACCENTS, AccentKey, EDT, EDT_SW, EditorTheme, Theme, ThemeName, rgba } from '../theme/tokens';
import { FONTS, FontKey, display, face, ui } from '../theme/fonts';
import { useIsDark } from '../theme/useTheme';
import { Btn, ConicDisc } from './ui';

/* Appearance tiles: tiny window sketches in light, dark and auto. */
function Mini({ kind }: { kind: ThemeName }) {
  const bar = 'rgba(127,127,140,0.55)', bar2 = 'rgba(127,127,140,0.4)';
  return (
    <View style={{ width: 78, height: 50, borderRadius: 9, overflow: 'hidden', backgroundColor: kind === 'dark' ? '#1E1F24' : '#F5F6F9' }}>
      {kind === 'auto' && <Svg width={78} height={50} style={{ position: 'absolute' }}><Polygon points="78,0 78,50 0,50" fill="#1E1F24" /></Svg>}
      <View style={{ position: 'absolute', left: 5, top: 5, bottom: 5, width: 20, borderRadius: 4, backgroundColor: 'rgba(127,127,140,0.28)' }} />
      <View style={{ position: 'absolute', left: 31, top: 12, width: 36, height: 3, borderRadius: 2, backgroundColor: bar }} />
      <View style={{ position: 'absolute', left: 31, top: 20, width: 36, height: 3, borderRadius: 2, backgroundColor: bar2 }} />
      <View style={{ position: 'absolute', left: 31, top: 28, width: 36, height: 3, borderRadius: 2, backgroundColor: bar2 }} />
    </View>
  );
}
export function ThemeTiles({ t }: { t: Theme }) {
  const theme = useStore(s => s.settings.theme); const setS = useStore(s => s.setS);
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {(['auto', 'light', 'dark'] as ThemeName[]).map(k => {
        const on = theme === k;
        return (
          <Btn key={k} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${k} appearance`} onPress={() => setS({ theme: k })} style={() => ({ alignItems: 'center', gap: 6 })}>
            <View style={{ borderRadius: 9, boxShadow: on ? `0 0 0 2.5px ${t.accent}, 0 0 0 0.5px rgba(0,0,0,0.2)` : '0 0 0 0.5px rgba(0,0,0,0.2)' } as any}><Mini kind={k} /></View>
            <Text style={[ui(on ? 600 : 400), { fontSize: 12, color: on ? t.fg : t.mute }]}>{k === 'auto' ? 'Auto' : k[0].toUpperCase() + k.slice(1)}</Text>
          </Btn>
        );
      })}
    </View>
  );
}

export function FontCards({ t, compact }: { t: Theme; compact?: boolean }) {
  const font = useStore(s => s.settings.font); const setS = useStore(s => s.setS);
  return (
    <View style={{ flexDirection: 'row', flexWrap: compact ? 'wrap' : 'nowrap', gap: 8 }}>
      {(Object.keys(FONTS) as FontKey[]).map(k => {
        const on = font === k;
        return (
          <Btn key={k} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${FONTS[k].name} font`} onPress={() => setS({ font: k })}
            style={() => ({ flexGrow: 1, flexBasis: compact ? 54 : 0, minWidth: 0, borderRadius: 10, paddingTop: 9, paddingBottom: 7, paddingHorizontal: 4, alignItems: 'center', gap: 3,
              backgroundColor: on ? rgba(t.accentRgb, 0.08) : t.field, borderWidth: on ? 2 : 0.5, borderColor: on ? t.accent : t.sep })}>
            <Text style={[face(k), { fontSize: 22, lineHeight: 26, color: t.fg }]}>Aa</Text>
            <Text numberOfLines={1} style={[ui(400), { fontSize: 10.5, color: t.mute, textAlign: 'center' }]}>{FONTS[k].short || FONTS[k].name}</Text>
          </Btn>
        );
      })}
    </View>
  );
}

export function Swatch({ color, on, sys, onPress, label }: { color: string; on: boolean; sys?: boolean; onPress: () => void; label: string }) {
  return (
    <Btn accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ hovered }) => ({ width: 22, height: 22, borderRadius: 11, transform: [{ scale: hovered ? 1.08 : 1 }] })}>
      <View style={{ width: 22, height: 22, borderRadius: 11, overflow: 'hidden', backgroundColor: color, borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.2)' }}>
        {sys && <View style={{ margin: -0.5 }}><ConicDisc size={22} colors={['#FF5F57', '#FEBC2E', '#28C840', '#0A84FF', '#BF5AF2', '#FF5F57']} /></View>}
      </View>
      {on && <View pointerEvents="none" style={{ position: 'absolute', left: -4, top: -4, width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: color }} />}
    </Btn>
  );
}

export function AccentSwatches({ t }: { t: Theme }) {
  const accent = useStore(s => s.settings.accent); const setS = useStore(s => s.setS); const dark = useIsDark();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
      {(Object.keys(ACCENTS) as AccentKey[]).map(k => {
        const a = ACCENTS[k];
        return <Swatch key={k} color={dark ? a.d : a.l} sys={a.sys} on={accent === k} label={a.name} onPress={() => setS({ accent: k })} />;
      })}
      <Text style={[ui(400), { fontSize: 12, color: t.mute, marginLeft: 4 }]}>{ACCENTS[accent].name}</Text>
    </View>
  );
}

export function EditorThemes({ t }: { t: Theme }) {
  const ed = useStore(s => s.settings.ed); const setS = useStore(s => s.setS);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {(Object.keys(EDT) as EditorTheme[]).map(k => {
        const on = ed === k;
        return (
          <Btn key={k} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${EDT[k]} editor theme`} onPress={() => setS({ ed: k })} style={() => ({ alignItems: 'center', gap: 5 })}>
            <View style={{ width: 62, height: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: EDT_SW[k][0], boxShadow: on ? `0 0 0 2.5px ${t.accent}` : '0 0 0 0.5px rgba(0,0,0,0.22)' } as any}>
              <Text style={[display(), { fontSize: 19, color: EDT_SW[k][1] }]}>Aa</Text>
            </View>
            <Text style={[ui(on ? 600 : 400), { fontSize: 11.5, color: on ? t.fg : t.mute }]}>{EDT[k]}</Text>
          </Btn>
        );
      })}
    </View>
  );
}
