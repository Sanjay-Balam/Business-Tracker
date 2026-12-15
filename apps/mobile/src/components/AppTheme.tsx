import { type Theme, luminance, paletteFrom } from '@bt/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useMe } from '@/lib/queries';
import { ThemeProvider } from '@/lib/theme';

const KEY = 'business-theme';

/**
 * The signed-in business's colors for the whole app (the default Café look when signed out).
 * The last theme is kept on the phone so a reopened app doesn't flash the default colors.
 */
export function AppTheme({ children }: { children: ReactNode }) {
  const { ready, signedIn } = useAuth();
  const me = useMe(signedIn);
  // undefined while reading the saved theme; the splash screen stays up meanwhile
  const [saved, setSaved] = useState<Theme | null | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((value) => setSaved(value ? (JSON.parse(value) as Theme) : null))
      .catch(() => setSaved(null));
  }, []);

  const serverTheme = me.data?.theme;
  useEffect(() => {
    if (!ready) return;
    if (!signedIn || serverTheme === null) void AsyncStorage.removeItem(KEY);
    else if (serverTheme) void AsyncStorage.setItem(KEY, JSON.stringify(serverTheme));
  }, [ready, signedIn, serverTheme]);

  const theme = !signedIn ? null : me.data ? me.data.theme : saved;
  const palette = useMemo(() => paletteFrom(theme), [theme]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.bg);
  }, [palette.bg]);

  if (saved === undefined) return null;
  return (
    <ThemeProvider palette={palette}>
      <StatusBar style={luminance(palette.bg) > 0.4 ? 'dark' : 'light'} />
      {children}
    </ThemeProvider>
  );
}
