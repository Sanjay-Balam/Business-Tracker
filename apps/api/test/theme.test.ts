import { describe, expect, test } from 'bun:test';
import { DEFAULT_COLORS, THEME_PRESETS, contrast, mix, paletteFrom, themeIssues, themeSchema } from '@bt/shared';

const cafe = THEME_PRESETS[0]!.theme;

describe('color math', () => {
  test('contrast follows WCAG 2', () => {
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#777777')).toBe(1);
  });
  test('mix goes from one color to the other', () => {
    expect(mix('#000000', '#FFFFFF', 0)).toBe('#000000');
    expect(mix('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });
});

describe('business theme', () => {
  test('no theme is exactly the default palette', () => {
    expect(paletteFrom(null)).toBe(DEFAULT_COLORS);
  });

  test('every preset is readable', () => {
    for (const { name, theme } of THEME_PRESETS) expect([name, themeIssues(theme)]).toEqual([name, []]);
  });

  test('button text turns dark on a light primary', () => {
    const p = paletteFrom({ ...cafe, primary: '#F5C518' });
    expect(p.onPrimary).not.toBe('#FFFFFF');
    expect(contrast(p.onPrimary, p.primary)).toBeGreaterThanOrEqual(4.5);
  });

  test('light text on a light background is refused, with the reason', () => {
    const theme = { ...cafe, text: '#E0D6CC' };
    expect(themeIssues(theme)[0]).toContain('Text is hard to read');
    const parsed = themeSchema.safeParse(theme);
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toContain('Text is hard to read');
  });

  test('only #RRGGBB colors are accepted', () => {
    expect(themeSchema.safeParse({ ...cafe, primary: 'red' }).success).toBe(false);
    expect(themeSchema.safeParse({ ...cafe, primary: '#8b5e3c' }).success).toBe(true);
  });
});
