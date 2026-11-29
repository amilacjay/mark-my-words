import { useMemo } from 'react';
import { TextStyle } from 'react-native';
import { useStore } from '../../store';
import { Theme } from '../../theme/tokens';
import { FontKey, face } from '../../theme/fonts';
import { Seg, highlightSegments, paraAround } from '../../lib/text';

/** Colour for each highlight class, shared by the web and native editors. */
function classColor(c: string, t: Theme): string | undefined {
  switch (c) {
    case 'mk': return t.mk; case 'h': return t.ink; case 'it': case 'q': case 'c': case 'c4': return t.ink2;
    case 'l': case 'li': case 'k': case 'c0': return t.accent; case 'done': return t.ink3;
    case 'str': case 'c1': return t.tokStr; case 'num': case 'c3': return t.tokNum; case 'kw': case 'c2': return t.tokKw;
  }
}

/** CSS for the web overlay: colour only, plus a faux-bold text shadow, so glyph widths never change. */
export function segCSS(cls: string[], t: Theme): Record<string, string | number> {
  const st: Record<string, string | number> = {};
  for (const c of cls) {
    const col = classColor(c, t); if (col) st.color = col;
    if (c === 'h') st.textShadow = '.5px 0 0 currentColor';
    if (c === 'b') st.textShadow = '.45px 0 0 currentColor';
    if (c === 'st') { st.textDecoration = 'line-through'; st.textDecorationColor = t.mk; }
    if (c === 'c') { st.background = t.codeBg; st.borderRadius = 3; }
  }
  if (cls.includes('dim')) { st.color = t.mk; delete st.textShadow; delete st.background; }
  return st;
}

/** Native editor styles. Alignment doesn't depend on widths here, so real faces are used. */
export function segNative(cls: string[], t: Theme, font: FontKey): TextStyle {
  const st: { -readonly [K in keyof TextStyle]: TextStyle[K] } = {};
  for (const c of cls) {
    const col = classColor(c, t); if (col) st.color = col;
    if (c === 'h' || c === 'b') Object.assign(st, face(font, 'semibold'));
    if (c === 'it') Object.assign(st, face(font, 'italic'));
    if (c === 'st') { st.textDecorationLine = 'line-through'; st.textDecorationColor = t.mk; }
    if (c === 'c') st.backgroundColor = t.codeBg;
  }
  if (cls.includes('dim')) { st.color = t.mk; delete st.backgroundColor; }
  return st;
}

/** Everything both editors need from the store. */
export function useEditorModel() {
  const f = useStore(s => s.files[s.cur]);
  const settings = useStore(s => s.settings);
  const focus = useStore(s => s.focus);
  const editorFocused = useStore(s => s.editorFocused);
  const selStart = useStore(s => s.sel.start);
  const content = f?.content ?? '';
  const ext = f?.ext ?? 'md';
  const dimRange = focus && settings.dim && editorFocused && (ext === 'md' || ext === 'txt') ? paraAround(content, selStart) : null;
  const dimKey = dimRange ? dimRange.join(':') : '';
  const segs: Seg[] = useMemo(() => highlightSegments(content, ext, dimRange), [content, ext, dimKey]);
  return { f, settings, content, ext, segs, placeholder: ext === 'md' ? 'Start with a thought…' : 'Empty file' };
}
