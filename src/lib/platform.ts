import { Platform } from 'react-native';

export const isWeb = Platform.OS === 'web';
export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';
const nav: any = typeof navigator !== 'undefined' ? navigator : null;

/** The Electron desktop app exposes `window.mmw` from its preload script. */
export const desktop: DesktopAPI | null = isWeb && typeof window !== 'undefined' ? ((window as any).mmw ?? null) : null;
export const isDesktop = !!desktop;
const desktopOS = desktop?.platform;

/** Mac, iPhone or iPad, natively or in a browser. Decides between ⌘ and Ctrl and some wording. */
export const isApple = isIOS || desktopOS === 'darwin' || (isWeb && !desktop && !!nav && /Mac|iPhone|iPad|iPod/i.test(nav.platform || nav.userAgent || ''));
/** Keyboard shortcuts are only advertised where a hardware keyboard is the norm. */
export const showKeys = isWeb;

/** Turns the original's Mac shortcut strings (⇧⌘N) into Ctrl+Shift+N on Windows, Linux and Android. */
export const kbd = (s?: string) => {
  if (!s) return '';
  if (isApple) return s;
  return s.replace(/⌥⇧⌘/g, 'Ctrl+Alt+Shift+').replace(/⇧⌘/g, 'Ctrl+Shift+').replace(/⌥⌘/g, 'Ctrl+Alt+').replace(/⌘/g, 'Ctrl+');
};

export const deviceWord = isIOS ? ((Platform as any).isPad ? 'iPad' : 'iPhone')
  : desktopOS === 'darwin' ? 'Mac' : desktopOS ? 'PC' : isWeb ? 'device' : 'phone';
/** On iOS the Assistant keeps the original's Apple Intelligence branding; elsewhere it is generic. */
export const assistantName = isIOS ? 'Apple Intelligence' : 'On-device model';
/** What the system file browser is called. */
export const fileBrowser = desktopOS === 'darwin' ? 'Finder' : 'File Explorer';

export interface DesktopLibrary { root: string; sep: string; entries: { rel: string; content: string; mtime: number }[]; dirs: string[] }
export interface DesktopAPI {
  platform: string;
  loadLibrary(): Promise<DesktopLibrary>;
  write(rel: string, content: string): Promise<void>;
  rename(from: string, to: string): Promise<boolean>;
  trash(rel: string): Promise<void>;
  mkdir(rel: string): Promise<void>;
  reveal(rel: string): Promise<void>;
  saveFile(name: string, data: string): Promise<boolean>;
  exportPDF(html: string, name: string): Promise<boolean>;
  setTitleBar(symbolColor: string): void;
  showMenu(x: number, y: number): void;
  onCommand(cb: (cmd: string) => void): () => void;
}
