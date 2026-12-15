import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { shadow } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  icon: IconName;
  label: string;
  onPress?: () => void;
  variant?: 'surface' | 'primary' | 'overlay';
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Round icon button. `label` is read by screen readers, since there is no visible text. */
export function IconButton({ icon, label, onPress, variant = 'surface', size = 44, disabled, style }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const fg = variant === 'surface' ? colors.text : variant === 'primary' ? colors.onPrimary : colors.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        { width: size, height: size, borderRadius: size / 2 },
        pressed && { opacity: 0.75 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Ionicons name={icon} size={size * 0.45} color={fg} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  base: { alignItems: 'center', justifyContent: 'center' },
  surface: { backgroundColor: colors.card, ...shadow },
  primary: { backgroundColor: colors.primary },
  overlay: { backgroundColor: `${colors.espresso}73` },
}));
