import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useStore } from '../../store';
import { useTheme, useLayout } from '../../theme/useTheme';
import { cssFamily } from '../../theme/fonts';
import { scrollBus } from '../../lib/bus';
import { lineStart } from '../../lib/text';
import { segCSS, useEditorModel } from './shared';

/* Web editor: the original's technique. A transparent <textarea> sits exactly on top of a
   highlighted <pre> with identical metrics, so the caret, selection, IME, spellcheck and
   accessibility all come from the browser while the colours come from the highlighter. */
export default function Editor() {
  const t = useTheme();
  const { layout } = useLayout();
  const { f, settings: S, content, segs, placeholder } = useEditorModel();
  const mode = useStore(s => s.mode);
  const forcedSel = useStore(s => s.forcedSel);
  const jump = useStore(s => s.jump);
  const scrollRef = useRef<HTMLDivElement>(null), taRef = useRef<HTMLTextAreaElement>(null), mirrorRef = useRef<HTMLDivElement>(null), innerRef = useRef<HTMLDivElement>(null);
  const pad = layout === 'compact' ? '22px 20px 320px' : '28px 48px 320px';

  const metrics: React.CSSProperties = {
    margin: 0, padding: pad, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'normal', font: 'inherit', lineHeight: 'inherit',
    letterSpacing: 'inherit', tabSize: 4, boxSizing: 'border-box', border: 0,
  };

  /* caret → scroll position, measured with an invisible mirror of the text before the caret */
  const caretY = (pos: number) => {
    const m = mirrorRef.current, inner = innerRef.current; if (!m || !inner) return null;
    m.textContent = content.slice(0, pos); const mk = document.createElement('span'); mk.textContent = '​'; m.appendChild(mk);
    return { y: inner.offsetTop + mk.offsetTop, h: mk.offsetHeight || 28 };
  };
  const caretIntoView = () => {
    const ta = taRef.current, sc = scrollRef.current; if (!ta || !sc || mode === 'read') return;
    const c = caretY(ta.selectionEnd); if (!c) return; const h = sc.clientHeight;
    if (useStore.getState().settings.typewriter) { sc.scrollTop = c.y - h / 2 + c.h / 2; return; }
    if (c.y + c.h > sc.scrollTop + h - 60) sc.scrollTop = c.y + c.h - h + 120;
    else if (c.y < sc.scrollTop + 20) sc.scrollTop = Math.max(0, c.y - 60);
  };

  /* apply selections requested by the store (open file, transforms, assistant edits, undo) */
  useLayoutEffect(() => {
    const ta = taRef.current; if (!ta || !forcedSel) return;
    const st = useStore.getState();
    const busy = st.renaming || st.palette || st.np || st.settingsOpen || st.welcome || st.hud;
    if (!busy && mode !== 'read' && document.activeElement !== ta) ta.focus({ preventScroll: true });
    try { ta.setSelectionRange(forcedSel.start, forcedSel.end); } catch {}
    if (forcedSel.start === 0 && forcedSel.end === 0 && scrollRef.current) scrollRef.current.scrollTop = 0;
    else caretIntoView();
  }, [forcedSel?.n]);

  useEffect(() => {
    if (!jump || mode === 'read') return; const sc = scrollRef.current; const c = caretY(lineStart(content, jump.line));
    if (sc && c) sc.scrollTo({ top: c.y - 80, behavior: 'smooth' });
  }, [jump?.n]);

  /* split-view scroll sync */
  useEffect(() => scrollBus.on((src, r) => {
    const sc = scrollRef.current; if (src === 'editor' || !sc || useStore.getState().mode !== 'split') return;
    sc.scrollTop = r * (sc.scrollHeight - sc.clientHeight);
  }), []);

  /* keep the store's selection current */
  useEffect(() => {
    const onSel = () => { const ta = taRef.current; if (ta && document.activeElement === ta) useStore.getState().setSel({ start: ta.selectionStart, end: ta.selectionEnd }); };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  useEffect(() => { requestAnimationFrame(caretIntoView); }, [S.font, S.wsize, S.measure]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const st = useStore.getState(); const mod = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
    const go = (fn: () => void) => { e.preventDefault(); e.stopPropagation(); fn(); };
    if (!mod && !e.altKey && e.key === 'Tab') return go(() => st.indent(e.shiftKey));
    if (!mod) { if (e.key.startsWith('Arrow') || e.key.startsWith('Page')) requestAnimationFrame(caretIntoView); return; }
    if (k === 'z' && !e.shiftKey) return go(st.undo);
    if ((k === 'z' && e.shiftKey) || k === 'y') return go(st.redo);
    if (k === 'b') return go(() => st.wrapSel('**'));
    if (k === 'i' && !e.shiftKey) return go(() => st.wrapSel('*'));
    if (k === 't' && e.shiftKey) return go(st.toggleTaskLine);
    if (k === 'c' && e.shiftKey) return go(() => st.wrapSel('`'));
    if (k === 'k' && st.sel.end > st.sel.start) return go(() => st.wrapSel('[', '](https://)'));
  };

  const css = useMemo(() => `
    .mmw-ta::selection{background:${t.sel}}
    .mmw-ta::placeholder{color:${t.ink3};-webkit-text-fill-color:${t.ink3}}
    .mmw-scroll{scrollbar-width:thin;scrollbar-color:${t.mk} transparent}
  `, [t]);

  return (
    <div ref={scrollRef} className="mmw-scroll" style={{ flex: 1, minHeight: 0, minWidth: 0, overflow: 'auto', position: 'relative', height: '100%' }}
      onScroll={e => { if (useStore.getState().mode !== 'split') return; const sc = e.currentTarget; scrollBus.emit('editor', sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight)); }}>
      <style>{css}</style>
      <div ref={innerRef} style={{ position: 'relative', maxWidth: `calc(${S.measure}ch + 96px)`, margin: '0 auto', minHeight: '100%', fontFamily: cssFamily(S.font), fontSize: S.wsize, lineHeight: 1.68, fontVariantLigatures: 'none', letterSpacing: 0 }}>
        <pre aria-hidden style={{ ...metrics, color: t.ink, minHeight: '100%', pointerEvents: 'none' }}>
          {segs.map((s, i) => (s.cls.length ? <span key={i} style={segCSS(s.cls, t) as React.CSSProperties}>{s.text}</span> : s.text))}
          {'\n '}
        </pre>
        <textarea
          ref={taRef} className="mmw-ta" aria-label="Document text" spellCheck={S.spell} placeholder={placeholder} value={content}
          onChange={e => { const st = useStore.getState(); st.typed(e.target.value); if (st.settings.hideTb) st.setTyping(true); requestAnimationFrame(caretIntoView); }}
          onSelect={e => { const ta = e.currentTarget; useStore.getState().setSel({ start: ta.selectionStart, end: ta.selectionEnd }); }}
          onKeyDown={onKeyDown}
          onFocus={() => useStore.getState().setEditorFocused(true)}
          onBlur={() => useStore.getState().setEditorFocused(false)}
          style={{ ...metrics, position: 'absolute', inset: 0, width: '100%', height: '100%', resize: 'none', overflow: 'hidden', background: 'transparent', color: 'transparent',
            caretColor: t.accent, outline: 'none', WebkitTextFillColor: 'transparent' } as React.CSSProperties}
        />
        <div ref={mirrorRef} aria-hidden style={{ ...metrics, position: 'absolute', left: 0, right: 0, top: 0, visibility: 'hidden', pointerEvents: 'none' }} />
      </div>
    </div>
  );
}
