/**
 * Enlune design tokens. `light` is the approved mobile design (period-app-mobile src/theme/colors.ts);
 * `dark` is the same palette for night use: deep plum ground, the pastels turned into
 * low-light fills, accents lifted so text keeps WCAG AA contrast.
 */
export type Palette = {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
  borderInput: string;
  handle: string;
  faint: string;
  surfaceTranslucent: string;
  scrim: string;
  markTrack: string;
  rose: {
    soft: string;
    mid: string;
    strong: string;
    outline: string;
    tint: string;
    bubble: string;
    text: string;
    textDeep: string;
  };
  mint: { soft: string; mid: string; strong: string; text: string; textDeep: string };
  peach: { soft: string; text: string };
  danger: { soft: string; outline: string; text: string };
  lavender: { soft: string; mid: string; strong: string; text: string };
  mood: {
    happy: string;
    calm: string;
    energetic: string;
    sensitive: string;
    irritable: string;
    anxious: string;
    sad: string;
    tear: string;
    /** Face lines: stays dark on the pastel faces in both themes. */
    ink: string;
  };
};

const mood: Palette['mood'] = {
  happy: '#FFE3A3',
  calm: '#CDEDE6',
  energetic: '#FFD2B3',
  sensitive: '#F9C9D6',
  irritable: '#F7B7A8',
  anxious: '#E2D8F7',
  sad: '#D3E2F4',
  tear: '#8FB4E3',
  ink: '#2E2A33',
};

export const palettes: { light: Palette; dark: Palette } = {
  light: {
    bg: '#FFF9FA',
    surface: '#FFFFFF',
    ink: '#2E2A33',
    muted: '#6E6873',
    border: '#F0E6EA',
    borderInput: '#EADFE4',
    handle: '#E8DCE1',
    faint: '#C9C0C5',
    surfaceTranslucent: 'rgba(255,255,255,0.88)',
    scrim: 'rgba(46,42,51,0.35)',
    markTrack: '#F6EEF1',
    rose: {
      soft: '#F9C9D6',
      mid: '#EE8FA9',
      strong: '#D4547C',
      outline: '#F2B3C4',
      tint: '#FFF4F7',
      bubble: '#FDE4EB',
      text: '#8A2846',
      textDeep: '#6E1E3A',
    },
    mint: {
      soft: '#E3F5F0',
      mid: '#CDEDE6',
      strong: '#7FCDB9',
      text: '#1E5E55',
      textDeep: '#0F3D37',
    },
    peach: { soft: '#FFF1E6', text: '#7A4520' },
    danger: { soft: '#FBE3E3', outline: '#F2B8B8', text: '#8A1F1F' },
    lavender: { soft: '#EEE9FA', mid: '#E2D8F7', strong: '#C9B8EE', text: '#4B3E7A' },
    mood,
  },
  dark: {
    bg: '#16121A',
    surface: '#211A24',
    ink: '#F4EDF1',
    muted: '#B3AAB2',
    border: '#342A35',
    borderInput: '#3D323F',
    handle: '#4A3E4A',
    faint: '#6A5F68',
    surfaceTranslucent: 'rgba(33,26,36,0.88)',
    scrim: 'rgba(0,0,0,0.55)',
    markTrack: '#2E2531',
    rose: {
      soft: '#5C2B40',
      mid: '#E58AA5',
      strong: '#F09AB4',
      outline: '#7A3B55',
      tint: '#2A1C24',
      bubble: '#4A2536',
      text: '#FBC9D8',
      textDeep: '#FFDDE7',
    },
    mint: {
      soft: '#17302B',
      mid: '#22463F',
      strong: '#6CC2AC',
      text: '#A8E6D6',
      textDeep: '#0F3D37',
    },
    peach: { soft: '#3A2517', text: '#F5C9A4' },
    danger: { soft: '#3D1C1C', outline: '#7A3434', text: '#F4B4B4' },
    lavender: { soft: '#251F38', mid: '#342B52', strong: '#9D88D8', text: '#D5CBF5' },
    mood,
  },
};

export type ThemeName = keyof typeof palettes;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 } as const;
export const radii = {
  input: 16,
  button: 18,
  card: 28,
  panel: 22,
  check: 7,
  bar: 3,
  sheet: 28,
  pill: 999,
} as const;
export const sizes = {
  buttonHeight: 52,
  inputHeight: 50,
  tabBarHeight: 76,
  touch: 44,
  screenGutter: 24,
  /** Widest the app column gets; on a desktop the app stays a phone-width column. */
  appMaxWidth: 480,
} as const;
export const fontSizes = { xs: 11, sm: 13, md: 15, lg: 16, xl: 22, xxl: 28 } as const;
export const durations = { fast: 150, base: 220, slow: 320 } as const;
export const staggerStep = 60;
export const springs = {
  snappy: { damping: 22, stiffness: 380, mass: 1 },
  gentle: { damping: 26, stiffness: 240, mass: 1 },
} as const;
export const pressScale = 0.97;

/** Flattens a palette into CSS custom properties: rose.soft -> --c-rose-soft. */
export function paletteToCssVars(palette: Palette): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (obj: Record<string, unknown>, prefix: string) => {
    for (const [key, value] of Object.entries(obj)) {
      const name = `${prefix}-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
      if (typeof value === 'string') out[name] = value;
      else walk(value as Record<string, unknown>, name);
    }
  };
  walk(palette, '--c');
  return out;
}

/** Hex "#RRGGBB" -> relative luminance (WCAG 2.1). */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
