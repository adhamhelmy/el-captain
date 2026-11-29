import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadowHero } from '@/theme/tokens';
import { HeroPanel } from './Gradient';
import { Logo } from './Logo';
import { Text } from './Text';

/** The headline's accent word, in the given colour. */
const accentIn = (color: string) =>
  function Accent(chunks: ReactNode) {
    return (
      <Text variant="display" style={[styles.title, { color }]}>
        {chunks}
      </Text>
    );
  };

/** The web's auth brand panel on a phone: navy gradient, white logo, headline with its accent word in lime. */
export function AuthBrand({ coach }: Readonly<{ coach?: boolean }>) {
  const t = useTranslations('authBrand');
  const th = useTranslations('home');
  const { colors } = useTheme();
  return (
    <View style={[styles.shadow, shadowHero]}>
      <HeroPanel style={styles.panel}>
        <Logo light />
        <Text variant="display" style={[styles.title, { color: colors.onHero }]}>
          {t.rich(coach ? 'coachTitle' : 'title', {
            br: () => '\n',
            accent: accentIn(colors.accent),
          })}
        </Text>
        <Text style={{ color: colors.onHero2 }}>{coach ? th('coachText') : t('tagline')}</Text>
      </HeroPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { borderRadius: radius.hero },
  panel: { borderRadius: radius.hero, padding: 22, gap: 14 },
  title: { fontSize: 38, lineHeight: 42 },
});
