import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslations } from 'use-intl';
import { useTheme } from '@/theme/ThemeProvider';
import { LinkText } from './LinkText';
import { Text } from './Text';

/** A short panel that rises from the bottom over a dimmed page, for a quick choice. Tapping outside closes it. */
export function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: Readonly<{ visible: boolean; title: string; onClose: () => void; children: ReactNode }>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tc = useTranslations('common');
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.fill}>
        <Pressable accessibilityLabel={tc('close')} style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop }]} onPress={onClose} />
        <View style={[styles.panel, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.head}>
            <Text variant="title">{title}</Text>
            <LinkText label={tc('close')} onPress={onClose} muted />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  panel: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
