import { createContext, useContext, type ReactNode } from 'react';
import { colors, type Palette } from './tokens';

/** The app is light only (app.json sets userInterfaceStyle "light"), so the theme is fixed. */
type ThemeValue = { colors: Palette };
const value: ThemeValue = { colors };
const ThemeContext = createContext<ThemeValue>(value);

export function ThemeProvider({ children }: Readonly<{ children: ReactNode }>) {
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
