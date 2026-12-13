import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { colors, shadow } from '@/theme';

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
  const fg = variant === 'surface' ? colors.text : colors.white;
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

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  surface: { backgroundColor: colors.card, ...shadow },
  primary: { backgroundColor: colors.primary },
  overlay: { backgroundColor: 'rgba(43,29,20,0.45)' },
});
