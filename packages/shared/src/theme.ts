import { z } from 'zod';

/* ---------- Color math (hex #RRGGBB) ---------- */

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb: number[]) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

/** `t` of the way from `a` to `b`: mix(a, b, 0) = a, mix(a, b, 1) = b. */
export const mix = (a: string, b: string, t: number) => {
  const to = channels(b);
  return toHex(channels(a).map((c, i) => c + (to[i]! - c) * t));
};

/** WCAG 2 relative luminance, 0 (black) to 1 (white). */
export const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

/** WCAG 2 contrast ratio, 1 (same) to 21 (black on white). Body text needs 4.5. */
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

/** The first candidate readable on `bg`, else the most readable one. */
const readableOn = (bg: string, ...candidates: string[]) =>
  candidates.find((c) => contrast(c, bg) >= 4.5) ??
  candidates.reduce((best, c) => (contrast(c, bg) > contrast(best, bg) ? c : best));

/* ---------- Business theme ---------- */

/** The five colors an owner picks; every other shade is worked out from them. */
export const THEME_ROLES = ['primary', 'secondary', 'dark', 'background', 'text'] as const;
export type ThemeRole = (typeof THEME_ROLES)[number];
export type Theme = Record<ThemeRole, string>;

export const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
const hex = z.string().regex(HEX_COLOR, 'Use a color code like #8B5E3C');

/** The app's built-in Café palette, hand-tuned. A business with no theme uses exactly this. */
export const DEFAULT_COLORS = {
  bg: '#F7F0E6',
  surface: '#FFFBF5',
  card: '#FFFFFF',
  muted: '#EFE3D3',
  border: '#E6D8C6',
  primary: '#8B5E3C',
  primaryPressed: '#734C30',
  /** Text and icons on a primary button. */
  onPrimary: '#FFFFFF',
  espresso: '#2B1D14',
  caramel: '#C8955F',
  /** Text and icons on a secondary (caramel) highlight. */
  onSecondary: '#2B1D14',
  text: '#2B1D14',
  textMuted: '#8A7666',
  textOnDark: '#FBF5EC',
  success: '#4E7A4A',
  successBg: '#E5EFDF',
  warning: '#B8731F',
  warningBg: '#F8E9D2',
  danger: '#B3473B',
  dangerBg: '#F6DEDA',
  white: '#FFFFFF',
};
export type Palette = typeof DEFAULT_COLORS;

const WHITE = '#FFFFFF';
const BLACK = '#000000';

/** The full palette for a business: the Café defaults, or one derived from its five colors. */
export function paletteFrom(theme: Theme | null | undefined): Palette {
  if (!theme) return DEFAULT_COLORS;
  const { primary, secondary, dark, background, text } = theme;
  const lightBackground = luminance(background) > 0.4;
  return {
    ...DEFAULT_COLORS, // status colors stay fixed so "sold out" always looks like a warning
    bg: background,
    surface: lightBackground ? mix(background, WHITE, 0.5) : mix(background, WHITE, 0.04),
    card: lightBackground ? WHITE : mix(background, WHITE, 0.08),
    muted: mix(background, text, 0.07),
    border: mix(background, text, 0.12),
    primary,
    primaryPressed: mix(primary, BLACK, 0.15),
    onPrimary: readableOn(primary, WHITE, dark, BLACK),
    espresso: dark,
    caramel: secondary,
    onSecondary: readableOn(secondary, dark, WHITE, BLACK),
    text,
    textMuted: mix(text, background, 0.35),
    textOnDark: readableOn(dark, mix(background, WHITE, 0.6), WHITE, BLACK),
  };
}

/** What would be hard to read with these colors. Empty when the theme is fine to apply. */
export function themeIssues(theme: Theme): string[] {
  const p = paletteFrom(theme);
  const checks: [string, string, number, string][] = [
    [p.text, p.bg, 4.5, 'Text is hard to read on the Background. Make one darker and the other lighter.'],
    [p.text, p.card, 4.5, 'Text is hard to read on cards. Pick a darker Text color.'],
    [p.onPrimary, p.primary, 4.5, 'Button labels are hard to read on the Primary color. Pick a darker or lighter Primary.'],
    [p.textOnDark, p.espresso, 4.5, "Text on the sales card and tab bar is hard to read. Pick a darker Dark color."],
    [p.onSecondary, p.caramel, 4.5, 'The selected tab is hard to read on the Secondary color. Pick a lighter Secondary.'],
    [p.caramel, p.espresso, 4.5, `The Secondary color is hard to read on the Dark color ("Today's sales"). Make one lighter or the other darker.`],
    [p.primary, p.bg, 3, 'Primary is hard to see on the Background (links, icons, outlined buttons).'],
  ];
  return checks.filter(([a, b, min]) => contrast(a, b) < min).map(([, , , message]) => message);
}

/** A business's five colors, refused when any text would be hard to read. */
export const themeSchema = z
  .object({ primary: hex, secondary: hex, dark: hex, background: hex, text: hex })
  .superRefine((theme, ctx) => {
    for (const message of themeIssues(theme)) ctx.addIssue({ code: 'custom', message });
  });

/** Ready-made starting points. The first is the default Café look. */
export const THEME_PRESETS: { name: string; theme: Theme }[] = [
  { name: 'Café', theme: { primary: '#8B5E3C', secondary: '#C8955F', dark: '#2B1D14', background: '#F7F0E6', text: '#2B1D14' } },
  { name: 'Pistachio', theme: { primary: '#3F6B3A', secondary: '#A8C686', dark: '#1F2D1C', background: '#F3F5EC', text: '#1F2D1C' } },
  { name: 'Berry', theme: { primary: '#9C2F5A', secondary: '#E7A3BC', dark: '#2E1320', background: '#FBF2F5', text: '#2E1320' } },
  { name: 'Ocean', theme: { primary: '#1F5F8B', secondary: '#7FC1DE', dark: '#0F2433', background: '#EEF4F8', text: '#0F2433' } },
  { name: 'Charcoal & Gold', theme: { primary: '#3A3A3A', secondary: '#D4A73C', dark: '#1C1C1C', background: '#F5F3EE', text: '#1C1C1C' } },
  { name: 'Rose', theme: { primary: '#B4505F', secondary: '#F2B8A8', dark: '#3B1F22', background: '#FDF4F2', text: '#3B1F22' } },
];
