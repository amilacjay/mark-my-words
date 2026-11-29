import React, { useEffect, useRef } from 'react';
import { desktop } from '../lib/platform';

/* Desktop title bar: the window is frameless, so this strip is the drag area. On Windows the
   system draws minimise / maximise / close on the right (titleBarOverlay); on macOS the traffic
   lights sit on the left. The ≡ button opens the app menu. */
export const TITLE_BAR_H = desktop ? 34 : 0;

export default function TitleBar({ light }: { light: boolean }) {
  const btn = useRef<HTMLButtonElement>(null);
  const symbol = light ? '#1E1F24' : '#FFFFFF';
  useEffect(() => { desktop?.setTitleBar(symbol); }, [symbol]);
  if (!desktop) return null;
  const mac = desktop.platform === 'darwin';
  const fg = light ? 'rgba(30,31,36,0.72)' : 'rgba(255,255,255,0.82)';
  const openMenu = () => { const r = btn.current?.getBoundingClientRect(); if (r) desktop!.showMenu(r.left, r.bottom + 2); };
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: TITLE_BAR_H, display: 'flex', alignItems: 'center', gap: 8,
      paddingLeft: mac ? 84 : 10, paddingRight: mac ? 10 : 150, zIndex: 50, WebkitAppRegion: 'drag', userSelect: 'none',
      font: '500 12px Inter_500Medium, system-ui, sans-serif', color: fg } as React.CSSProperties}>
      {!mac && (
        <button ref={btn} onClick={openMenu} aria-label="Menu" title="Menu (Alt)"
          style={{ WebkitAppRegion: 'no-drag', width: 30, height: 24, border: 0, borderRadius: 6, background: 'transparent', color: fg, display: 'grid', placeItems: 'center', cursor: 'default' } as React.CSSProperties}
          onMouseEnter={e => (e.currentTarget.style.background = light ? 'rgba(30,31,36,0.08)' : 'rgba(255,255,255,0.14)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 4h11M2.5 8h11M2.5 12h11" /></svg>
        </button>
      )}
      <span style={{ flex: 1, textAlign: mac ? 'center' : 'left', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', textShadow: light ? 'none' : '0 0 8px rgba(0,0,0,0.25)' }}>Mark My Words</span>
    </div>
  );
}

/** Alt (like the classic Windows menu bar) opens the app menu. */
export function useAltMenu() {
  useEffect(() => {
    if (!desktop || desktop.platform === 'darwin') return;
    let alone = false;
    const down = (e: KeyboardEvent) => { alone = e.key === 'Alt' && !e.repeat; if (e.key !== 'Alt') alone = false; };
    const up = (e: KeyboardEvent) => { if (e.key === 'Alt' && alone) { e.preventDefault(); desktop!.showMenu(10, TITLE_BAR_H); } alone = false; };
    window.addEventListener('keydown', down, true); window.addEventListener('keyup', up, true);
    return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true); };
  }, []);
}
