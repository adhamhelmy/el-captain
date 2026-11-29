import { Platform, type ViewStyle } from 'react-native';

/**
 * The web's design tokens (apps/web/app/globals.css), as React Native values. The app is light only:
 * see docs/design_h2/README.md §1. Lime (`accent`) is a fill only, with `onAccent` ink; accent text is `accentText` (blue).
 */
export const colors = {
  bg: '#f3f6fa',
  surface: '#ffffff',
  surface2: '#eaf0f7',
  surface3: '#e2eaf3',
  border: '#dce5ef',
  borderSoft: '#e6edf5',
  text: '#102b4d',
  text2: '#556a84',
  text3: '#64788f',
  accent: '#d7ff3d',
  onAccent: '#20380b',
  accentText: '#0759ad',
  accentTint: 'rgba(7, 89, 173, 0.07)',
  accentTag: 'rgba(7, 89, 173, 0.10)',
  focus: '#0d6ed0',
  focusBorder: '#0d6ed0',
  navy: '#073b78',
  heroA: '#06468e',
  heroB: '#0871c9',
  onHero: '#ffffff',
  onHero2: '#dbe8f7',
  onHeroLine: 'rgba(255, 255, 255, 0.35)',
  warn: '#c4351a',
  warnTint: '#fde6e0',
  pending: '#9a6400',
  pendingTint: '#fdf1d6',
  pastTint: '#eef2f7',
  backdrop: 'rgba(16, 43, 77, 0.35)',
  barBg: '#ffffff',
  stripeA: '#eaf0f7',
  stripeB: '#e2eaf3',
  /** Labels drawn over photos. */
  onMedia: '#ffffff',
  mediaScrim: 'rgba(7, 59, 120, 0.7)',
  /** Full-screen photo viewer. */
  viewerBackdrop: 'rgba(7, 26, 51, 0.92)',
};

/** The lime accent at a given opacity, for the decorative circles on navy panels. */
export const limeGlow = (opacity: number) => `rgba(215, 255, 61, ${opacity})`;

export type Palette = typeof colors;

/** The navy gradient panel (§4): next session, auth brand panel. 125° from the top-start corner. */
export const heroGradient = { colors: [colors.heroA, colors.heroB] as const, start: { x: 0, y: 0 }, end: { x: 1, y: 0.7 } };
/** The session-card banner. */
export const bannerGradient = { colors: [colors.navy, colors.focus] as const, start: { x: 0, y: 0 }, end: { x: 1, y: 1 } };

/** The web's --shadow: navy at ~6%, 20 blur, 6 down on iOS; elevation 2 on Android. */
export const shadow: ViewStyle = Platform.select({
  android: { elevation: 2 },
  default: { shadowColor: colors.text, shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
});
/** The web's --shadow-hero, for navy panels. */
export const shadowHero: ViewStyle = Platform.select({
  android: { elevation: 6 },
  default: { shadowColor: colors.navy, shadowOpacity: 0.22, shadowRadius: 15, shadowOffset: { width: 0, height: 12 } },
});
/** Bars pinned to the bottom of the screen. */
export const shadowUp: ViewStyle = Platform.select({
  android: { elevation: 8 },
  default: { shadowColor: colors.text, shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: -6 } },
});

/** Font family names as loaded by the root layout (@expo-google-fonts). Arabic text uses Cairo for both. */
export const fonts = {
  display: 'Outfit_800ExtraBold',
  ui: 'DMSans_500Medium',
  uiRegular: 'DMSans_400Regular',
  uiSemibold: 'DMSans_600SemiBold',
  uiBold: 'DMSans_700Bold',
  uiExtraBold: 'DMSans_800ExtraBold',
  arabic: 'Cairo_500Medium',
  arabicBold: 'Cairo_700Bold',
};

/** Radii went up by about 4 with the new look. */
export const radius = { pill: 100, card: 20, row: 16, input: 12, button: 14, hero: 22 };

export type Weight = 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';

/** UI text font for the current language: Cairo in Arabic, which DM Sans doesn't cover. */
export function uiFont(rtl: boolean, weight: Weight = 'regular') {
  if (rtl) return weight === 'regular' || weight === 'medium' ? fonts.arabic : fonts.arabicBold;
  return { regular: fonts.uiRegular, medium: fonts.ui, semibold: fonts.uiSemibold, bold: fonts.uiBold, extrabold: fonts.uiExtraBold }[weight];
}

/** Display font (Outfit 800) for the current language; Arabic falls back to Cairo bold. */
export const displayFont = (rtl: boolean) => (rtl ? fonts.arabicBold : fonts.display);
