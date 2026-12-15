import { Text as RNText, type TextProps } from 'react-native';
import { fonts } from '@/theme';
import { makeStyles } from '@/lib/theme';

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';

export function Text({ variant = 'body', color, style, ...props }: TextProps & { variant?: TextVariant; color?: string }) {
  const styles = useStyles();
  return <RNText {...props} style={[styles[variant], color ? { color } : null, style]} />;
}

const useStyles = makeStyles((colors) => ({
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 40, color: colors.text },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 31, color: colors.text },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.text },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.textMuted },
}));
