import { DEFAULT_COLORS, type Palette } from '@bt/shared';
import { createContext, use, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

const ThemeContext = createContext<Palette>(DEFAULT_COLORS);

/** The colors everything inside uses: the business's theme, or a draft one in the preview. */
export function ThemeProvider({ palette, children }: { palette: Palette; children: ReactNode }) {
  return <ThemeContext value={palette}>{children}</ThemeContext>;
}

export const useColors = () => use(ThemeContext);

type Styles = Parameters<typeof StyleSheet.create>[0];

/**
 * Styles that depend on the colors. Returns a hook; the StyleSheet is built once per palette
 * and shared by every component using it, so pass a stable palette object (see AppTheme).
 */
export function makeStyles<S extends Styles>(build: (colors: Palette) => S) {
  const cache = new WeakMap<Palette, Readonly<S>>();
  return function useStyles() {
    const colors = useColors();
    const cached = cache.get(colors);
    if (cached) return cached;
    const styles = StyleSheet.create(build(colors));
    cache.set(colors, styles);
    return styles;
  };
}
