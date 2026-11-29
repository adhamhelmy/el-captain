import { Pressable, StyleSheet } from 'react-native';
import { useTranslations } from 'use-intl';
import { useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { Card } from '@/ui/Card';
import { Text } from '@/ui/Text';

/** The member's Log out card on Profile, as on the web's phone view. */
export function ProfileLinks() {
  const tc = useTranslations('common');
  const { colors } = useTheme();
  const { signOut } = useAuth();
  return (
    <Card style={styles.card}>
      <Pressable accessibilityRole="button" onPress={() => signOut()} style={styles.row}>
        <Text weight="semibold" style={{ color: colors.warn }}>
          {tc('logOut')}
        </Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 4, paddingHorizontal: 18, gap: 0 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
