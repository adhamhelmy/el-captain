import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/** Toggle chip like the web's `.chip` / `.chip.on`. */
export function Chip({ label, on, onPress }: Readonly<{ label: string; on: boolean; onPress: () => void }>) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[styles.chip, { borderColor: on ? colors.focus : colors.border, backgroundColor: on ? colors.accent : colors.surface }]}>
      <Text variant="label" weight="semibold" style={{ color: on ? colors.onAccent : colors.text2 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({ chip: { borderWidth: 1, borderRadius: 100, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' } });
