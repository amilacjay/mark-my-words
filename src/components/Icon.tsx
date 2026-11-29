import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/* The original's 16×16 line icons, stroke 1.45 with round caps and joins. */
type El = ['p', string, boolean?] | ['r', number, number, number, number, number, boolean?] | ['c', number, number, number, boolean?];
const ICONS: Record<string, El[]> = {
  sidebar: [['r', 1.75, 2.75, 12.5, 10.5, 2.25], ['p', 'M6 3v10']],
  sparkle: [['p', 'M7.5 1.75l1.25 3.5 3.5 1.25-3.5 1.25L7.5 11.25 6.25 7.75 2.75 6.5l3.5-1.25z'], ['p', 'M12.25 10.25l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55z']],
  focus: [['p', 'M2 5.5v-2A1.5 1.5 0 0 1 3.5 2h2M10.5 2h2A1.5 1.5 0 0 1 14 3.5v2M14 10.5v2a1.5 1.5 0 0 1-1.5 1.5h-2M5.5 14h-2A1.5 1.5 0 0 1 2 12.5v-2'], ['p', 'M5 6.5h6M5 9.5h4']],
  plus: [['p', 'M8 3.25v9.5M3.25 8h9.5']],
  gear: [['c', 8, 8, 2.1], ['p', 'M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05'], ['c', 8, 8, 4.4]],
  search: [['c', 7, 7, 4.5], ['p', 'M10.4 10.4l3.35 3.35']],
  md: [['p', 'M4 1.75h5.25L12.5 5v8.25a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1V2.75a1 1 0 0 1 1-1z'], ['p', 'M9 1.75v3.5h3.5M5.5 8.5h5M5.5 11h3.5']],
  txt: [['p', 'M4 1.75h5.25L12.5 5v8.25a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1V2.75a1 1 0 0 1 1-1z'], ['p', 'M9 1.75v3.5h3.5M5.5 7.5h5M5.5 9.75h5M5.5 12h3']],
  json: [['p', 'M6 2.5c-1.6 0-1.6 1-1.6 2.2s0 2.3-1.65 3.3c1.65 1 1.65 2.1 1.65 3.3s0 2.2 1.6 2.2M10 2.5c1.6 0 1.6 1 1.6 2.2s0 2.3 1.65 3.3c-1.65 1-1.65 2.1-1.65 3.3s0 2.2-1.6 2.2']],
  csv: [['r', 2, 2.75, 12, 10.5, 1.75], ['p', 'M2 6.25h12M2 9.75h12M6.5 2.75v10.5']],
  folder: [['p', 'M1.75 4.25a1 1 0 0 1 1-1h3.2l1.5 1.6h5.8a1 1 0 0 1 1 1v6.4a1 1 0 0 1-1 1H2.75a1 1 0 0 1-1-1z']],
  folderFill: [['p', 'M1.5 4.1A1.35 1.35 0 0 1 2.85 2.75h3.1c.36 0 .7.15.95.4l1.3 1.35h4.95c.75 0 1.35.6 1.35 1.35v6.3c0 .75-.6 1.35-1.35 1.35H2.85c-.75 0-1.35-.6-1.35-1.35z', true]],
  chev: [['p', 'M6 3.5L10.5 8 6 12.5']],
  chevDown: [['p', 'M3.5 6L8 10.5 12.5 6']],
  pencil: [['p', 'M10.9 2.6l2.5 2.5-7.6 7.6-3.2.7.7-3.2z'], ['p', 'M9.4 4.1l2.5 2.5']],
  split: [['r', 1.75, 2.75, 12.5, 10.5, 2], ['p', 'M8 2.75v10.5']],
  book: [['p', 'M8 4.1C6.5 2.9 4.5 2.6 2 2.9v9.5c2.5-.3 4.5 0 6 1.2 1.5-1.2 3.5-1.5 6-1.2V2.9c-2.5-.3-4.5 0-6 1.2zM8 4.1v9.5']],
  up: [['p', 'M8 13V3.5M4 7.25L8 3.25l4 4']],
  check: [['p', 'M3.5 8.5l3 3 6-7']],
  x: [['p', 'M4.25 4.25l7.5 7.5M11.75 4.25l-7.5 7.5']],
  share: [['p', 'M8 9.75V1.75M5.25 4.25L8 1.5l2.75 2.75M5 6.75h-1.25a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h8.5a1 1 0 0 0 1-1v-5.5a1 1 0 0 0-1-1H11']],
  half: [['c', 8, 8, 6], ['p', 'M8 2a6 6 0 0 1 0 12z', true]],
  cmd: [['p', 'M6 6V4.25A1.75 1.75 0 1 0 4.25 6H6zm0 0h4M6 6v4m4-4V4.25A1.75 1.75 0 1 1 11.75 6H10zm0 0v4m0 0h1.75A1.75 1.75 0 1 1 10 11.75V10zm0 0H6m0 0v1.75A1.75 1.75 0 1 1 4.25 10H6z']],
  hash: [['p', 'M6 2.5L5 13.5M11 2.5l-1 11M2.75 6h11M2.25 10h11']],
  trash: [['p', 'M2.75 4.25h10.5M6.25 4.25V2.75h3.5v1.5M4 4.25l.7 9a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-9']],
  more: [['c', 3.5, 8, 0.9, true], ['c', 8, 8, 0.9, true], ['c', 12.5, 8, 0.9, true]],
  undo: [['p', 'M5.5 3.25L2.75 6 5.5 8.75'], ['p', 'M2.75 6h6.5a3.75 3.75 0 0 1 0 7.5H6.5']],
  redo: [['p', 'M10.5 3.25L13.25 6 10.5 8.75'], ['p', 'M13.25 6h-6.5a3.75 3.75 0 0 0 0 7.5H9.5']],
  bold: [['p', 'M4.75 2.75h4a2.6 2.6 0 0 1 0 5.2h-4zM4.75 7.95h4.75a2.65 2.65 0 0 1 0 5.3H4.75z']],
  italic: [['p', 'M7 2.75h5M4 13.25h5M10 2.75L7 13.25']],
  code: [['p', 'M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5']],
  task: [['r', 2.25, 2.25, 11.5, 11.5, 2.5], ['p', 'M5 8.25l2 2 4-4.5']],
  link: [['p', 'M6.75 9.25a2.75 2.75 0 0 0 3.9 0l2-2a2.75 2.75 0 0 0-3.9-3.9l-.9.9'], ['p', 'M9.25 6.75a2.75 2.75 0 0 0-3.9 0l-2 2a2.75 2.75 0 0 0 3.9 3.9l.9-.9']],
  heading: [['p', 'M3.5 2.75v10.5M12.5 2.75v10.5M3.5 8h9']],
  keyboardDown: [['r', 1.75, 2.75, 12.5, 7.5, 1.5], ['p', 'M4.5 5.5h.01M7 5.5h.01M9.5 5.5h.01M12 5.5h.01M5 8h6M6 12l2 1.75L10 12']],
};
export type IconName = keyof typeof ICONS;
export const FT_ICON: Record<string, IconName> = { md: 'md', txt: 'txt', json: 'json', csv: 'csv' };

export default function Icon({ name, size = 16, color = '#000', strokeWidth = 1.45 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const els = ICONS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      {els.map((e, i) => {
        if (e[0] === 'p') return <Path key={i} d={e[1]} fill={e[2] ? color : 'none'} stroke={e[2] ? 'none' : color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />;
        if (e[0] === 'r') return <Rect key={i} x={e[1]} y={e[2]} width={e[3]} height={e[4]} rx={e[5]} fill={e[6] ? color : 'none'} stroke={color} strokeWidth={strokeWidth} />;
        return <Circle key={i} cx={e[1]} cy={e[2]} r={e[3]} fill={e[4] ? color : 'none'} stroke={e[4] ? 'none' : color} strokeWidth={strokeWidth} />;
      })}
    </Svg>
  );
}
