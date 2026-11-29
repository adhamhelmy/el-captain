import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/** Mark + wordmark, as the web's <Logo> (apps/web/components/ui.tsx). `light` is white ink for navy panels. */
export function Logo({ light }: Readonly<{ light?: boolean }>) {
  const t = useTranslations('brand');
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Image source={require('@/assets/images/logo.png')} style={styles.mark} accessibilityIgnoresInvertColors />
      <Text variant="title" style={[styles.text, light && { color: colors.onHero }]}>
        {t('name')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 28, height: 28, borderRadius: 7 },
  // The wordmark stays uppercase, unlike other display text.
  text: { fontSize: 15, letterSpacing: 0.6, textTransform: 'uppercase' },
});
