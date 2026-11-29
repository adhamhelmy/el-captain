// First, before anything formats a message: the phone's JS engine lacks parts of Intl.
import '@/i18n/polyfills';
import { Cairo_500Medium, Cairo_700Bold } from '@expo-google-fonts/cairo';
import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold, DMSans_800ExtraBold } from '@expo-google-fonts/dm-sans';
import { Outfit_800ExtraBold } from '@expo-google-fonts/outfit';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { IntlProvider } from '@/i18n/IntlProvider';
import { DetailTabBar } from '@/nav/FloatingTabBar';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { NoticeBanner } from '@/ui/NoticeBanner';

void SplashScreen.preventAutoHideAsync();

function Root({ fontsReady }: Readonly<{ fontsReady: boolean }>) {
  const { colors } = useTheme();
  const { status } = useAuth();
  const ready = fontsReady && status === 'ready';

  // The splash stays up until fonts are loaded and the saved sign-in is checked, so nothing flashes.
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  return (
    <>
      {/* Light only: dark content on light screens. Navy panels set their own. */}
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      {/* Detail pages sit outside the tab groups; this keeps the bar on them, still while they slide in. */}
      <DetailTabBar />
      <NoticeBanner />
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Outfit_800ExtraBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    Cairo_500Medium,
    Cairo_700Bold,
  });

  return (
    <ThemeProvider>
      <IntlProvider>
        <AuthProvider>
          <Root fontsReady={loaded || !!error} />
        </AuthProvider>
      </IntlProvider>
    </ThemeProvider>
  );
}
