import { useMemo } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { useStore } from '../store';
import { Theme, makeTheme } from './tokens';

export function useIsDark() {
  const scheme = useColorScheme();
  const theme = useStore(s => s.settings.theme);
  return theme === 'dark' || (theme === 'auto' && scheme === 'dark');
}

export function useTheme(): Theme {
  const dark = useIsDark();
  const accent = useStore(s => s.settings.accent);
  const ed = useStore(s => s.settings.ed);
  const glass = useStore(s => s.settings.glass);
  return useMemo(() => makeTheme(dark, accent, ed, glass), [dark, accent, ed, glass]);
}

export type Layout = 'wide' | 'medium' | 'compact';
/** wide: sidebar + editor + inspector side by side, like the Mac window.
    medium: sidebar inline, inspector floats over the page.
    compact (phones): sidebar and inspector slide over the page; Split stacks vertically. */
export function useLayout(): { layout: Layout; width: number; height: number } {
  const { width, height } = useWindowDimensions();
  const layout: Layout = width >= 1100 ? 'wide' : width >= 760 ? 'medium' : 'compact';
  return { layout, width, height };
}
