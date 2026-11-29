/* Design tokens, ported 1:1 from the CSS custom properties of the original prototype.
   "chrome" tokens colour the glass UI, "paper" tokens colour the writing surface. */

export type ThemeName = 'auto' | 'light' | 'dark';
export type AccentKey = 'ink' | 'highlighter' | 'rose' | 'mint' | 'graphite' | 'system';
export type EditorTheme = 'default' | 'paper' | 'night' | 'contrast';
export type GlassLevel = 'off' | 'subtle' | 'full';

export interface Chrome {
  fg: string; mute: string; faint: string; hover: string; active: string; sep: string;
  glassRgb: string; winRgb: string; glassEdge: string; popRgb: string; field: string;
}
export interface Paper {
  paper: string; ink: string; ink2: string; ink3: string; mk: string; rule: string; codeBg: string; raise: string;
  tokStr: string; tokNum: string; tokKw: string; ok: string; bad: string;
}

const CHROME_LIGHT: Chrome = {
  fg: '#1E1F24', mute: 'rgba(30,31,36,0.58)', faint: 'rgba(30,31,36,0.38)', hover: 'rgba(30,31,36,0.06)', active: 'rgba(30,31,36,0.1)', sep: 'rgba(30,31,36,0.1)',
  glassRgb: '250,250,252', winRgb: '238,239,243', glassEdge: 'rgba(255,255,255,0.7)', popRgb: '246,246,249', field: 'rgba(30,31,36,0.06)',
};
const CHROME_DARK: Chrome = {
  fg: '#ECEDF1', mute: 'rgba(236,237,241,0.6)', faint: 'rgba(236,237,241,0.38)', hover: 'rgba(255,255,255,0.07)', active: 'rgba(255,255,255,0.12)', sep: 'rgba(255,255,255,0.1)',
  glassRgb: '44,45,51', winRgb: '26,27,31', glassEdge: 'rgba(255,255,255,0.13)', popRgb: '40,41,47', field: 'rgba(255,255,255,0.08)',
};

const TOK_LIGHT = { tokStr: '#1A7F5A', tokNum: '#B5532A', tokKw: '#8A3FB8', ok: '#1F8A4C', bad: '#C8372D' };
const TOK_DARK = { tokStr: '#7FD1A8', tokNum: '#F0A070', tokKw: '#C79BFF', ok: '#5FD08C', bad: '#FF7A70' };

const PAPER_LIGHT: Paper = { paper: '#FCFCFA', ink: '#1F2024', ink2: '#5D616C', ink3: '#9599A3', mk: '#B4B7C0', rule: 'rgba(31,32,36,0.09)', codeBg: 'rgba(31,32,36,0.055)', raise: '#FFFFFF', ...TOK_LIGHT };
const PAPER_DARK: Paper = { paper: '#1C1D21', ink: '#E7E8EC', ink2: '#A7AAB4', ink3: '#6F737E', mk: '#585C67', rule: 'rgba(255,255,255,0.08)', codeBg: 'rgba(255,255,255,0.07)', raise: '#2C2E34', ...TOK_DARK };

const ED_OVERRIDES: Record<EditorTheme, { light: Partial<Paper>; dark: Partial<Paper> }> = {
  default: { light: {}, dark: {} },
  paper: {
    light: { paper: '#F6F1E6', ink: '#2B261E', ink2: '#6B6152', ink3: '#9E937F', mk: '#C1B6A1', rule: 'rgba(60,45,20,0.1)', codeBg: 'rgba(60,45,20,0.06)', raise: '#FFFDF7' },
    dark: { paper: '#221E19', ink: '#ECE3D3', ink2: '#B3A893', ink3: '#7F7564', mk: '#62594B', rule: 'rgba(255,240,210,0.08)', codeBg: 'rgba(255,240,210,0.07)', raise: '#302A22' },
  },
  night: {
    light: { paper: '#121726', ink: '#DCE2F4', ink2: '#9DA8C7', ink3: '#66718F', mk: '#465072', rule: 'rgba(160,180,255,0.1)', codeBg: 'rgba(160,180,255,0.08)', raise: '#1D2438', ...TOK_DARK },
    dark: { paper: '#121726', ink: '#DCE2F4', ink2: '#9DA8C7', ink3: '#66718F', mk: '#465072', rule: 'rgba(160,180,255,0.1)', codeBg: 'rgba(160,180,255,0.08)', raise: '#1D2438', ...TOK_DARK },
  },
  contrast: {
    light: { paper: '#FFFFFF', ink: '#000000', ink2: '#1C1C1C', ink3: '#4A4A4A', mk: '#6A6A6A', rule: 'rgba(0,0,0,0.25)', codeBg: 'rgba(0,0,0,0.07)', raise: '#FFFFFF' },
    dark: { paper: '#000000', ink: '#FFFFFF', ink2: '#EDEDED', ink3: '#B8B8B8', mk: '#9A9A9A', rule: 'rgba(255,255,255,0.3)', codeBg: 'rgba(255,255,255,0.12)', raise: '#1A1A1A' },
  },
};

export const ACCENTS: Record<AccentKey, { name: string; l: string; d: string; onL?: string; sys?: boolean }> = {
  ink: { name: 'Ink', l: '#3654D6', d: '#8EA2FF' },
  highlighter: { name: 'Highlighter', l: '#A68F00', d: '#F2DC3A', onL: '#1E1A00' },
  rose: { name: 'Rose', l: '#D2416A', d: '#FF8FAE' },
  mint: { name: 'Mint', l: '#14936F', d: '#5FDDB4' },
  graphite: { name: 'Graphite', l: '#5B6170', d: '#A9AFBD' },
  system: { name: 'Follow system', l: '#007AFF', d: '#0A84FF', sys: true },
};

export const EDT: Record<EditorTheme, string> = { default: 'Default', paper: 'Paper', night: 'Night Ink', contrast: 'Contrast' };
export const EDT_SW: Record<EditorTheme, [string, string]> = { default: ['#FCFCFA', '#1F2024'], paper: ['#F6F1E6', '#2B261E'], night: ['#121726', '#DCE2F4'], contrast: ['#FFFFFF', '#000000'] };
export const PROJ_COLORS = ['#3654D6', '#D2416A', '#14936F', '#E08A2B', '#8A3FB8', '#5B6170'];

const GLASS: Record<GlassLevel, { ga: number; wa: number; blur: number }> = {
  full: { ga: 0.42, wa: 0.3, blur: 32 },
  subtle: { ga: 0.72, wa: 0.66, blur: 44 },
  off: { ga: 1, wa: 1, blur: 0 },
};

export const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; };
export const rgba = (rgb: string, a: number) => `rgba(${rgb},${a})`;

export interface Theme extends Chrome, Paper {
  dark: boolean;
  accent: string; accentRgb: string; onAccent: string; sel: string;
  ga: number; wa: number; blur: number;
}

export function makeTheme(dark: boolean, accent: AccentKey, ed: EditorTheme, glass: GlassLevel): Theme {
  const chrome = dark ? CHROME_DARK : CHROME_LIGHT;
  const paper = { ...(dark ? PAPER_DARK : PAPER_LIGHT), ...ED_OVERRIDES[ed][dark ? 'dark' : 'light'] };
  const a = ACCENTS[accent];
  const hex = dark ? a.d : a.l;
  const accentRgb = hexRgb(hex);
  return {
    ...chrome, ...paper, dark,
    accent: hex, accentRgb,
    onAccent: dark ? '#0E1016' : (a.onL || '#FFFFFF'),
    sel: `rgba(${accentRgb},${dark ? 0.34 : 0.24})`,
    ...GLASS[glass],
  };
}
