import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useLocale } from '@/i18n/IntlProvider';
import { bannerGradient, heroGradient, limeGlow } from '@/theme/tokens';

/** A faint lime circle, the decoration on navy panels. `at` is its centre as a share of the panel. */
function Circle({ size, x, y, opacity }: Readonly<{ size: number; x: number; y: number; opacity: number }>) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        backgroundColor: limeGlow(opacity),
      }}
    />
  );
}

/** Mirrors a gradient's direction and the circle's position in Arabic. */
const flip = (rtl: boolean, x: number) => (rtl ? 1 - x : x);

/** The navy gradient panel (web `--hero-panel`): next session, auth brand panel. Children sit on top. */
export function HeroPanel({ children, style }: Readonly<{ children: ReactNode; style?: StyleProp<ViewStyle> }>) {
  const { isRTL } = useLocale();
  const { start, end } = heroGradient;
  return (
    <View style={[styles.clip, style]}>
      <LinearGradient
        colors={heroGradient.colors}
        start={{ x: flip(isRTL, start.x), y: start.y }}
        end={{ x: flip(isRTL, end.x), y: end.y }}
        style={StyleSheet.absoluteFill}
      />
      <Circle size={140} x={flip(isRTL, 0.95)} y={0.05} opacity={0.2} />
      {children}
    </View>
  );
}

/** The session-card banner (web `--banner`): navy to blue, with a lime circle rising from the bottom. */
export function Banner() {
  const { isRTL } = useLocale();
  const { start, end } = bannerGradient;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={bannerGradient.colors}
        start={{ x: flip(isRTL, start.x), y: start.y }}
        end={{ x: flip(isRTL, end.x), y: end.y }}
        style={StyleSheet.absoluteFill}
      />
      <Circle size={150} x={flip(isRTL, 0.85)} y={1.2} opacity={0.35} />
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
