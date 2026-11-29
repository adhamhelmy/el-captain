import type { ReactNode } from 'react';
import { Text as RNText, type TextProps } from 'react-native';
import { useLocale } from '@/i18n/IntlProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { displayFont, uiFont, type Weight } from '@/theme/tokens';

type Variant = 'display' | 'title' | 'body' | 'label' | 'eyebrow';
type Props = TextProps & { variant?: Variant; muted?: boolean; weight?: Weight };

/** Outfit 800 for display text, DM Sans for UI; Cairo for both in Arabic (neither has Arabic glyphs). */
export function Text({ variant = 'body', muted, weight, style, ...rest }: Props) {
  const { colors } = useTheme();
  const { isRTL } = useLocale();
  const ar = isRTL;

  // Display type is sentence case with slightly negative tracking; Arabic gets no tracking, which breaks joined letters.
  const base = {
    display: { fontFamily: displayFont(ar), fontSize: 36, lineHeight: ar ? undefined : 39, letterSpacing: ar ? 0 : -0.4, color: colors.text },
    title: { fontFamily: displayFont(ar), fontSize: 18, letterSpacing: ar ? 0 : -0.2, color: colors.text },
    body: { fontFamily: uiFont(ar), fontSize: 15, lineHeight: 24, color: colors.text },
    label: { fontFamily: uiFont(ar, 'medium'), fontSize: 13, color: colors.text2 },
    eyebrow: { fontFamily: uiFont(ar, 'extrabold'), fontSize: 12, letterSpacing: ar ? 0 : 1.2, color: colors.text2, textTransform: 'uppercase' as const },
  }[variant];

  // `weight` picks a heavier UI font (DM Sans, or Cairo bold in Arabic) for body and label text.
  return <RNText style={[base, weight && { fontFamily: uiFont(ar, weight) }, muted && { color: colors.text2 }, style]} {...rest} />;
}

/**
 * A tag in `t.rich` text, drawn as Text with these props (a colour, a tap). Made outside components, so the tag
 * isn't a new component on every render.
 */
export const richText = (props: Props) =>
  function RichText(chunks: ReactNode) {
    return <Text {...props}>{chunks}</Text>;
  };
