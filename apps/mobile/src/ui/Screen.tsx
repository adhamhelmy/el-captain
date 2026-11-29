import { router } from 'expo-router';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslations } from 'use-intl';
import { useAuth } from '@/auth/AuthProvider';
import { homeFor } from '@/auth/home';
import { useLocale } from '@/i18n/IntlProvider';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from '@/nav/FloatingTabBar';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, shadowUp } from '@/theme/tokens';
import { initialsOf } from '@/ui/Avatar';
import { Logo } from '@/ui/Logo';
import { FadeIn } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';

/** A round arrow to the start side, as in phone apps: back to the last screen, or home when there's none. */
function BackButton() {
  const { colors } = useTheme();
  const { isRTL } = useLocale();
  const t = useTranslations('common');
  const Arrow = isRTL ? ArrowRight : ArrowLeft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('back')}
      hitSlop={8}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={[styles.back, { backgroundColor: colors.surface2 }]}>
      <Arrow size={22} color={colors.text} />
    </Pressable>
  );
}

/**
 * The top bar. Members get it on every page with the tab bar, as on the web's phone view: the logo (or a back arrow
 * on a page opened from another), and their initials opening Profile. Anyone else gets it only for the back arrow.
 */
function TopBar({ name, back }: Readonly<{ name?: string; back: boolean }>) {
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
      {back ? (
        <BackButton />
      ) : (
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/user/dashboard')}>
          <Logo />
        </Pressable>
      )}
      {name !== undefined && (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('profile')}
          onPress={() => router.navigate('/user/profile')}
          style={[styles.avatar, { backgroundColor: colors.navy }]}>
          <Text style={[styles.initials, { color: colors.onHero }]}>{initialsOf(name)}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Room the page leaves under its content for a `footer` bar. */
const FOOTER_SPACE = 84;

/**
 * A scrolling page that clears the status bar and the tab bar; `fade` eases it in over its placeholder.
 * Members get the top bar on every page that shows the tab bar. `footer` is a bar pinned above the tab bar
 * (a session's price and Book button). `back` puts a back arrow at the top, for pages opened from another.
 */
export function Screen({
  children,
  tabs = true,
  fade = false,
  back = false,
  footer,
}: Readonly<{ children: ReactNode; tabs?: boolean; fade?: boolean; back?: boolean; footer?: ReactNode }>) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const member = tabs && !!user && homeFor(user).startsWith('/user/');
  const bar = insets.bottom + (tabs ? TAB_BAR_HEIGHT + TAB_BAR_GAP : 0);
  const bottom = insets.bottom + (tabs ? TAB_BAR_HEIGHT + TAB_BAR_GAP * 2 : 24) + (footer ? FOOTER_SPACE : 0);
  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      {(member || back) && <TopBar name={member ? user.name : undefined} back={back} />}
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.content, { paddingTop: member || back ? 20 : insets.top + 16, paddingBottom: bottom }]}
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
  back: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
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
