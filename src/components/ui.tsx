import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, PressableProps, StyleProp, StyleSheet, Text, TextStyle, View, ViewInstance, ViewStyle, GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import { Theme, rgba } from '../theme/tokens';
import { ui } from '../theme/fonts';
import Icon, { IconName } from './Icon';

/* ---------- Wallpaper: dusk over the sea, a nod to the lighthouse sample ---------- */
const RADIALS: [number, number, number, number, string, number, string?][] = [
  // cx, cy, rx, ry (percent), colour, opacity, end colour (CSS layer order reversed: bottom first)
  [50, 100, 80, 40, '20,90,110', 0.9],
  [90, 30, 60, 40, '110,90,200', 0.45],
  [20, 64, 70, 30, '236,120,110', 0.55],
  [58, 60, 38, 16, '255,214,150', 0.95, '255,190,120'],
];
export function Wallpaper({ dark }: { dark: boolean }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            {[['#0D1A38', 0], ['#213565', 0.34], ['#7C5B8C', 0.5], ['#E3936A', 0.585], ['#F5C885', 0.605], ['#3E7E93', 0.63], ['#1D4B62', 0.78], ['#0E2738', 1]].map(([c, o]) => (
              <Stop key={String(o)} offset={o as number} stopColor={c as string} />
            ))}
          </LinearGradient>
          {RADIALS.map(([, , , , c, a, c2], i) => (
            <RadialGradient key={i} id={'r' + i} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={`rgb(${c})`} stopOpacity={a} />
              <Stop offset="0.7" stopColor={`rgb(${c2 || c})`} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#sky)" />
        {RADIALS.map(([cx, cy, rx, ry], i) => <Ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#r${i})`} />)}
      </Svg>
      {dark && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.38)' }]} />}
    </View>
  );
}

/* ---------- Glass: translucent panel, blurred where the platform can do it cheaply ---------- */
const canBlur = Platform.OS === 'ios' || Platform.OS === 'web';
export function Glass({ t, rgb, alpha, radius = 14, blur = false, edge = true, shadow, style, children, pointerEvents }: {
  t: Theme; rgb: string; alpha: number; radius?: number; blur?: boolean; edge?: boolean; shadow?: string;
  style?: StyleProp<ViewStyle>; children?: ReactNode; pointerEvents?: ViewStyle['pointerEvents'];
}) {
  const useBlur = blur && canBlur && t.blur > 0;
  const a = useBlur ? alpha : Math.max(alpha, blur ? 0.96 : alpha);
  return (
    <View pointerEvents={pointerEvents} style={[{ borderRadius: radius, boxShadow: shadow } as ViewStyle, style]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} pointerEvents="none">
        {useBlur && <BlurView intensity={Platform.OS === 'web' ? 60 : 40} tint={t.dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: rgba(rgb, a) }]} />
        {edge && <View style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: StyleSheet.hairlineWidth, borderColor: t.glassEdge }]} />}
      </View>
      {children}
    </View>
  );
}

/* ---------- Conic colour disc (the Assistant orb and the "Follow system" swatch) ---------- */
const lerp = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function ConicDisc({ size, colors, from = 0, ring }: { size: number; colors: string[]; from?: number; ring?: boolean }) {
  const N = 72, R = size / 2, stops = colors.map(hex);
  const wedges = [];
  for (let i = 0; i < N; i++) {
    const k = ((i + 0.5) / N) * (stops.length - 1); const j = Math.min(Math.floor(k), stops.length - 2);
    const c = lerp(stops[j], stops[j + 1], k - j);
    const a0 = ((from + (360 * i) / N) * Math.PI) / 180, a1 = ((from + (360 * (i + 1.1)) / N) * Math.PI) / 180;
    const p = (a: number) => `${R + R * Math.sin(a)} ${R - R * Math.cos(a)}`;
    wedges.push(<Path key={i} d={`M${R} ${R}L${p(a0)}A${R} ${R} 0 0 1 ${p(a1)}Z`} fill={`rgb(${c.join(',')})`} />);
  }
  return (
    <Svg width={size} height={size}>
      {wedges}
      {ring && <Circle cx={R} cy={R} r={R - 1.5} stroke="rgba(255,255,255,0.55)" strokeWidth={3} fill="none" />}
    </Svg>
  );
}
export const Orb = ({ size = 22 }: { size?: number }) => (
  <ConicDisc size={size} from={200} ring colors={['#FF8A5B', '#FF5FA2', '#A06BFF', '#4C8DFF', '#3FD3C2', '#FFCF5B', '#FF8A5B']} />
);

/* ---------- Pressable with hover state (web) ---------- */
export function Btn({ style, children, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  style?: (s: { hovered: boolean; pressed: boolean }) => StyleProp<ViewStyle>;
  children?: ReactNode | ((s: { hovered: boolean; pressed: boolean }) => ReactNode);
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      {...rest}
      onHoverIn={e => { setHovered(true); rest.onHoverIn?.(e); }}
      onHoverOut={e => { setHovered(false); rest.onHoverOut?.(e); }}
      style={({ pressed }) => style?.({ hovered, pressed }) as any}
    >
      {({ pressed }) => (typeof children === 'function' ? children({ hovered, pressed }) : children)}
    </Pressable>
  );
}

export function IconBtn({ t, name, onPress, on, color, hoverBg, size = 16, label, style, onPressWithEvent }: {
  t: Theme; name: IconName; onPress?: () => void; on?: boolean; color?: string; hoverBg?: string; size?: number; label: string;
  style?: StyleProp<ViewStyle>; onPressWithEvent?: (e: GestureResponderEvent) => void;
}) {
  return (
    <Btn accessibilityRole="button" accessibilityLabel={label} onPress={e => { onPressWithEvent?.(e); onPress?.(); }} hitSlop={6}
      style={({ hovered, pressed }) => [{ width: 30, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
        backgroundColor: on ? rgba(t.accentRgb, 0.12) : hovered || pressed ? (hoverBg || t.hover) : 'transparent' }, style]}>
      {({ hovered }) => <Icon name={name} size={size} color={on ? t.accent : hovered ? (color ? color : t.fg) : (color || t.mute)} />}
    </Btn>
  );
}

/* ---------- Switch ---------- */
export function Switch({ t, value, onChange, label }: { t: Theme; value: boolean; onChange: (v: boolean) => void; label?: string }) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => { Animated.timing(x, { toValue: value ? 1 : 0, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start(); }, [value]);
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} onPress={() => onChange(!value)} hitSlop={8}
      style={{ width: 32, height: 19, borderRadius: 999, backgroundColor: value ? t.accent : t.active, justifyContent: 'center' }}>
      <Animated.View style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: '#fff', marginLeft: 2, boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
        transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 13] }) }] } as any} />
    </Pressable>
  );
}

/* ---------- Slider (range input) ---------- */
export function Slider({ t, value, min, max, onChange, label }: { t: Theme; value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  const ref = useRef<ViewInstance>(null); const box = useRef({ x: 0, w: 1 });
  const k = (value - min) / (max - min);
  const measure = () => ref.current?.measureInWindow((x, _y, w) => { box.current = { x, w: Math.max(1, w) }; });
  const at = (pageX: number) => { const v = Math.round(min + Math.min(1, Math.max(0, (pageX - box.current.x) / box.current.w)) * (max - min)); if (v !== value) onChange(v); };
  return (
    <View ref={ref} onLayout={(_e: LayoutChangeEvent) => measure()} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={e => { measure(); at(e.nativeEvent.pageX); }} onResponderMove={e => at(e.nativeEvent.pageX)}
      style={{ height: 24, justifyContent: 'center', flex: 1, maxWidth: 260 }}>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: t.active }}>
        <View style={{ width: `${k * 100}%`, height: 4, borderRadius: 2, backgroundColor: t.accent }} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: `${k * 100}%`, marginLeft: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.3), 0 0 0 0.5px rgba(0,0,0,0.1)' } as any} />
    </View>
  );
}

/* ---------- Segmented controls ---------- */
export interface SegOpt<V extends string> { value: V; label?: string; icon?: IconName }
export function Seg<V extends string>({ t, opts, value, onChange, variant = 'settings', style, grow }: {
  t: Theme; opts: SegOpt<V>[]; value: V; onChange: (v: V) => void; variant?: 'toolbar' | 'chrome' | 'settings'; style?: StyleProp<ViewStyle>; grow?: boolean;
}) {
  const tb = variant === 'toolbar';
  const bg = tb ? t.codeBg : t.field;
  return (
    <View accessibilityRole="tablist" style={[{ flexDirection: 'row', backgroundColor: bg, borderRadius: tb ? 10 : 9, padding: 2, gap: 2, alignSelf: grow ? 'stretch' : tb ? 'center' : 'flex-start' }, style]}>
      {opts.map(o => {
        const on = o.value === value;
        const fg = tb ? (on ? t.ink : t.ink2) : (on ? t.fg : t.mute);
        return (
          <Btn key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={o.label || o.value[0].toUpperCase() + o.value.slice(1)} onPress={() => onChange(o.value)}
            style={({ hovered }) => ({
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flex: grow ? 1 : undefined,
              height: tb || variant === 'chrome' ? 26 : 24, paddingHorizontal: tb ? (o.label ? 11 : 9) : 12, borderRadius: tb ? 8 : 7,
              backgroundColor: on ? (tb ? t.raise : rgba(t.glassRgb, 1)) : 'transparent',
              boxShadow: on ? (tb ? '0 1px 2px rgba(0,0,0,0.12), 0 0 0 0.5px rgba(0,0,0,0.06)' : '0 1px 2px rgba(0,0,0,0.12)') : undefined,
              opacity: hovered && !on ? 0.85 : 1,
            } as ViewStyle)}>
            {o.icon && <Icon name={o.icon} size={14} color={fg} />}
            {!!o.label && <Text style={[ui(500), { fontSize: tb ? 12.5 : 12.5, color: fg }]}>{o.label}</Text>}
          </Btn>
        );
      })}
    </View>
  );
}

export const Kbd = ({ t, children, style }: { t: Theme; children: ReactNode; style?: StyleProp<TextStyle> }) => (
  <Text style={[ui(500), { fontSize: 11, color: t.faint, borderWidth: 0.5, borderColor: t.sep, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' }, style]}>{children}</Text>
);

/* ---------- Buttons ---------- */
export function Button({ t, label, onPress, primary, disabled, small, style }: { t: Theme; label: string; onPress?: () => void; primary?: boolean; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Btn accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ hovered, pressed }) => [{ height: small ? 26 : 30, paddingHorizontal: 14, borderRadius: 9, alignItems: 'center', justifyContent: 'center',
        backgroundColor: primary ? t.accent : hovered || pressed ? t.active : t.field, opacity: disabled ? 0.5 : primary && (hovered || pressed) ? 0.92 : 1,
        boxShadow: primary ? '0 1px 2px rgba(0,0,0,0.15)' : `inset 0 0 0 0.5px ${t.sep}` } as ViewStyle, style]}>
      <Text style={[ui(600), { fontSize: small ? 12 : 13, color: primary ? t.onAccent : t.fg }]}>{label}</Text>
    </Btn>
  );
}

/* ---------- Fade/slide-in wrapper for overlays ---------- */
export function useAppear(visible: boolean, duration = 200) {
  const v = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(v, { toValue: visible ? 1 : 0, duration, useNativeDriver: Platform.OS !== 'web' }).start(({ finished }) => { if (finished && !visible) setMounted(false); });
  }, [visible]);
  return { v, mounted };
}
