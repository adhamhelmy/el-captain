import * as WebBrowser from 'expo-web-browser';
import { apiUrl } from '@/api/client';

export type LegalDoc = 'privacy' | 'terms' | 'refunds';

/** Opens one of the website's policy pages in the in-app browser, in the app's language. */
export const openLegal = (doc: LegalDoc, locale: string) => WebBrowser.openBrowserAsync(apiUrl(`/${doc}?lang=${locale}`)).catch(() => {});
