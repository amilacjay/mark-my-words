import { Platform, TextStyle } from 'react-native';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_400Regular_Italic } from '@expo-google-fonts/inter/400Regular_Italic';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader/400Regular_Italic';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader/600SemiBold';
import { Literata_400Regular } from '@expo-google-fonts/literata/400Regular';
import { Literata_400Regular_Italic } from '@expo-google-fonts/literata/400Regular_Italic';
import { Literata_600SemiBold } from '@expo-google-fonts/literata/600SemiBold';
import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible/400Regular';
import { AtkinsonHyperlegible_400Regular_Italic } from '@expo-google-fonts/atkinson-hyperlegible/400Regular_Italic';
import { AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible/700Bold';
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono/400Regular';
import { IBMPlexMono_400Regular_Italic } from '@expo-google-fonts/ibm-plex-mono/400Regular_Italic';
import { IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono/600SemiBold';

/** Every face the app uses. Loaded once at start-up with expo-font. */
export const FONT_FILES = {
  Inter_400Regular, Inter_400Regular_Italic, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  Newsreader_400Regular, Newsreader_400Regular_Italic, Newsreader_500Medium, Newsreader_600SemiBold,
  Literata_400Regular, Literata_400Regular_Italic, Literata_600SemiBold,
  AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_400Regular_Italic, AtkinsonHyperlegible_700Bold,
  IBMPlexMono_400Regular, IBMPlexMono_400Regular_Italic, IBMPlexMono_600SemiBold,
};

export type Face = 'regular' | 'italic' | 'semibold';
export type FontKey = 'newsreader' | 'sans' | 'mono' | 'literata' | 'atkinson';

const IOS = Platform.OS === 'ios';

/* The original used Apple's system fonts with Google-font fallbacks (New York → Newsreader,
   SF Pro → Inter, SF Mono → IBM Plex Mono). A cross-platform app ships the fallbacks so the
   page looks the same everywhere; on iOS the sans option still uses the system font. */
export const FONTS: Record<FontKey, { name: string; short?: string; faces: Record<Face, TextStyle> }> = {
  newsreader: {
    name: 'Newsreader',
    faces: { regular: { fontFamily: 'Newsreader_400Regular' }, italic: { fontFamily: 'Newsreader_400Regular_Italic' }, semibold: { fontFamily: 'Newsreader_600SemiBold' } },
  },
  sans: IOS
    ? { name: 'SF Pro', faces: { regular: { fontWeight: '400' }, italic: { fontStyle: 'italic' }, semibold: { fontWeight: '600' } } }
    : { name: 'Inter', faces: { regular: { fontFamily: 'Inter_400Regular' }, italic: { fontFamily: 'Inter_400Regular_Italic' }, semibold: { fontFamily: 'Inter_600SemiBold' } } },
  mono: {
    name: 'Plex Mono',
    faces: { regular: { fontFamily: 'IBMPlexMono_400Regular' }, italic: { fontFamily: 'IBMPlexMono_400Regular_Italic' }, semibold: { fontFamily: 'IBMPlexMono_600SemiBold' } },
  },
  literata: {
    name: 'Literata',
    faces: { regular: { fontFamily: 'Literata_400Regular' }, italic: { fontFamily: 'Literata_400Regular_Italic' }, semibold: { fontFamily: 'Literata_600SemiBold' } },
  },
  atkinson: {
    name: 'Atkinson Hyperlegible', short: 'Atkinson',
    faces: { regular: { fontFamily: 'AtkinsonHyperlegible_400Regular' }, italic: { fontFamily: 'AtkinsonHyperlegible_400Regular_Italic' }, semibold: { fontFamily: 'AtkinsonHyperlegible_700Bold' } },
  },
};

export const face = (k: FontKey, f: Face = 'regular'): TextStyle => FONTS[k].faces[f];

/** CSS font-family for the web editor overlay (the textarea and highlight layer must match). */
export const cssFamily = (k: FontKey): string => ({
  newsreader: 'Newsreader_400Regular, Georgia, serif',
  sans: 'Inter_400Regular, system-ui, sans-serif',
  mono: 'IBMPlexMono_400Regular, Menlo, monospace',
  literata: 'Literata_400Regular, Georgia, serif',
  atkinson: 'AtkinsonHyperlegible_400Regular, system-ui, sans-serif',
}[k]);

/** Approximate width of "0" in em, used for the line-width (measure) setting, like CSS `ch`. */
export const CH_EM: Record<FontKey, number> = { newsreader: 0.5, sans: 0.55, mono: 0.6, literata: 0.55, atkinson: 0.56 };

type W = 400 | 500 | 600 | 700;
const INTER: Record<W, string> = { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' };

/** Interface (chrome) font: SF Pro on iOS, Inter elsewhere (the original's own fallback). */
export const ui = (w: W = 400): TextStyle => IOS ? { fontWeight: String(w) as TextStyle['fontWeight'] } : { fontFamily: INTER[w] };
/** Display serif used for the wordmark and theme swatches. */
export const display = (): TextStyle => ({ fontFamily: 'Newsreader_500Medium' });
export const mono = (w: 400 | 600 = 400): TextStyle => ({ fontFamily: w === 600 ? 'IBMPlexMono_600SemiBold' : 'IBMPlexMono_400Regular' });
