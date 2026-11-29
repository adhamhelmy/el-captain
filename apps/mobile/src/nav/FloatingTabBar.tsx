import { router, usePathname, type Href } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslations } from 'use-intl';
import { useAuth } from '@/auth/AuthProvider';
import { homeFor } from '@/auth/home';
import { useTheme } from '@/theme/ThemeProvider';
import { shadowUp } from '@/theme/tokens';
import { barFor, TABS, type Tab } from './tabs';

/** Height of the bar above the bottom safe-area inset; screens pad their content by this plus a gap. */
export const TAB_BAR_HEIGHT = 58;
export const TAB_BAR_GAP = 8;

/** The tab navigator's bar. */
export function FloatingTabBar({ state, emitter, navigateToTab, tabs }: BottomTabBarProps & { tabs: Tab[] }) {
  const current = state.routes[state.index]?.name ?? null;
  const select = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (name !== current && !event.defaultPrevented) navigateToTab(route.key);
  };
  return <TabBarView tabs={tabs} active={current} onSelect={select} />;
}

/** The same bar on a page outside the tab groups (a session, a coach): tapping a tab goes back to that tab. */
export function DetailTabBar() {
  const { user } = useAuth();
  const bar = barFor(usePathname(), homeFor(user));
  const typing = useKeyboardShown();
  // Hidden while typing, as the tab navigator's own bar is, so it never sits on top of a form's field or button.
  if (!bar || typing) return null;
  return <TabBarView tabs={TABS[bar.audience]} active={bar.active} onSelect={(name) => router.navigate(`/${bar.audience}/${name}` as Href)} />;
}

function useKeyboardShown() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    // iOS announces the keyboard before it moves; Android only after.
    const [show, hide] = Platform.OS === 'ios' ? (['keyboardWillShow', 'keyboardWillHide'] as const) : (['keyboardDidShow', 'keyboardDidHide'] as const);
    const subs = [Keyboard.addListener(show, () => setShown(true)), Keyboard.addListener(hide, () => setShown(false))];
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  return shown;
}

/**
 * White bar pinned to the bottom, with equal icon-only tabs (each named for screen readers). The active icon sits in a lime pill.
 * Row order follows the layout direction, so it mirrors in Arabic.
 */
function TabBarView({ tabs, active, onSelect }: Readonly<{ tabs: Tab[]; active: string | null; onSelect: (name: string) => void }>) {
  const { colors } = useTheme();
  const t = useTranslations();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.bar, shadowUp, { paddingBottom: insets.bottom + 10, backgroundColor: colors.barBg, borderTopColor: colors.border }]}
      accessibilityRole="tablist">
      {tabs.map((tab) => {
        const focused = tab.name === active;
        const Icon = tab.icon;
        return (
          <Pressable
            key={tab.name}
            onPress={() => onSelect(tab.name)}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={t(tab.labelKey)}
            style={styles.item}>
            <View style={[styles.icon, focused && { backgroundColor: colors.accent }]}>
              <Icon size={22} strokeWidth={1.9} color={focused ? colors.onAccent : colors.text3} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    flexDirection: 'row',
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  item: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 56, height: 36, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
