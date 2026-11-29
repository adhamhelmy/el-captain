import './globals.css';
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { Cairo, DM_Sans, Outfit } from 'next/font/google';
import { SessionProvider } from '@/components/SessionProvider';
import { appLocale } from '@/i18n/locale';

const outfit = Outfit({ weight: ['800'], subsets: ['latin'], variable: '--font-outfit' });
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo' });
const dm = DM_Sans({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-dm',
});

/** First family only: next/font's metric fallback is local Arial, which has Arabic glyphs and would hide Cairo. */
const primary = (font: { style: { fontFamily: string } }) => font.style.fontFamily.split(',')[0];
const ARABIC_FONTS = {
  '--font-display': `${primary(outfit)}, ${cairo.style.fontFamily}, sans-serif`,
  '--font-ui': `${primary(dm)}, ${cairo.style.fontFamily}, sans-serif`,
} as React.CSSProperties;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return {
    title: { default: t('title'), template: t('template') },
    description: t('description'),
    icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/icon-256.png', type: 'image/png', sizes: '256x256' }], apple: '/apple-touch-icon.png' },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = appLocale(await getLocale());
  return (
    <html
      lang={lang}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className={`${outfit.variable} ${dm.variable} ${cairo.variable}`}
      // The only inline style: these values are font family names next/font generates at build time.
      // eslint-disable-next-line react/forbid-dom-props
      style={lang === 'ar' ? ARABIC_FONTS : undefined}
    >
      <body>
        <NextIntlClientProvider>
          <SessionProvider>{children}</SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
