import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslations } from 'use-intl';
import { useAuth } from '@/auth/AuthProvider';
import { homeFor } from '@/auth/home';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from '@/nav/FloatingTabBar';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, shadowUp } from '@/theme/tokens';
import { initialsOf } from '@/ui/Avatar';
import { Logo } from '@/ui/Logo';
import { FadeIn } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';

/** The member's top bar, as on the web's phone view: logo and wordmark, and their initials opening Profile. */
function MemberTopBar({ name }: Readonly<{ name: string }>) {
  const { colors } = useTheme();
  const t = useTranslations('nav');
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.top,
        {
          paddingTop: insets.top + 10,
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}>
      <Pressable accessibilityRole="link" onPress={() => router.navigate('/user/dashboard')}>
        <Logo />
      </Pressable>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('profile')}
        onPress={() => router.navigate('/user/profile')}
        style={[styles.avatar, { backgroundColor: colors.navy }]}>
        <Text style={[styles.initials, { color: colors.onHero }]}>{initialsOf(name)}</Text>
      </Pressable>
    </View>
  );
}

/** Room the page leaves under its content for a `footer` bar. */
const FOOTER_SPACE = 84;

/**
 * A scrolling page that clears the status bar and the tab bar; `fade` eases it in over its placeholder.
 * Members get the top bar on every page that shows the tab bar. `footer` is a bar pinned above the tab bar
 * (a session's price and Reserve button).
 */
export function Screen({ children, tabs = true, fade = false, footer }: Readonly<{ children: ReactNode; tabs?: boolean; fade?: boolean; footer?: ReactNode }>) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const member = tabs && !!user && homeFor(user).startsWith('/user/');
  const bar = insets.bottom + (tabs ? TAB_BAR_HEIGHT + TAB_BAR_GAP : 0);
  const bottom = insets.bottom + (tabs ? TAB_BAR_HEIGHT + TAB_BAR_GAP * 2 : 24) + (footer ? FOOTER_SPACE : 0);
  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      {member && <MemberTopBar name={user.name} />}
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.content, { paddingTop: member ? 20 : insets.top + 16, paddingBottom: bottom }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets>
        {fade ? <FadeIn>{children}</FadeIn> : children}
      </ScrollView>
      {footer && (
        <View
          style={[
            styles.footer,
            shadowUp,
            {
              bottom: bar,
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
            !tabs && { paddingBottom: insets.bottom + 12 },
          ]}>
          {footer}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 16 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  initials: { fontFamily: fonts.uiExtraBold, fontSize: 13, lineHeight: 16 },
});
