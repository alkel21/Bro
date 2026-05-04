/**
 * Lightweight theme context. Right now we ship dark-mode only, but the
 * provider is in place so we can add a light theme without touching
 * every screen.
 */
import React, { createContext, useContext, useMemo } from 'react';

import { colors, radius, spacing, typography } from '@/theme/colors';

export interface Theme {
  colors: typeof colors;
  radius: typeof radius;
  spacing: typeof spacing;
  typography: typeof typography;
  mode: 'dark';
}

const defaultTheme: Theme = {
  colors,
  radius,
  spacing,
  typography,
  mode: 'dark',
};

const ThemeContext = createContext<Theme>(defaultTheme);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const value = useMemo(() => defaultTheme, []);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
