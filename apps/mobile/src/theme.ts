/** Warm café palette taken from the reference designs: cream, mocha, espresso. */
export const colors = {
  bg: '#F7F0E6',
  surface: '#FFFBF5',
  card: '#FFFFFF',
  muted: '#EFE3D3',
  border: '#E6D8C6',
  primary: '#8B5E3C',
  primaryPressed: '#734C30',
  espresso: '#2B1D14',
  caramel: '#C8955F',
  text: '#2B1D14',
  textMuted: '#8A7666',
  textOnDark: '#FBF5EC',
  success: '#4E7A4A',
  successBg: '#E5EFDF',
  warning: '#B8731F',
  warningBg: '#F8E9D2',
  danger: '#B3473B',
  dangerBg: '#F6DEDA',
  white: '#FFFFFF',
} as const;

export const fonts = {
  display: 'PlayfairDisplay_700Bold',
  displaySemi: 'PlayfairDisplay_600SemiBold',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
} as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

/** 4-point spacing scale: space(4) = 16 */
export const space = (n: number) => n * 4;

export const shadow = {
  shadowColor: '#5C3B23',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;
