import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from 'react-native';
import { fonts, radius } from '@/theme';
import type { IconName } from './IconButton';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

type Props = {
  icon: IconName;
  value: number | string;
  label: string;
  tint?: string;
  selected?: boolean;
  onPress?: () => void;
};

export function StatCard({ icon, value, label, tint: tintProp, selected, onPress }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const tint = tintProp ?? colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { selected } : undefined}
      accessibilityLabel={`${value} ${label}`}
      style={({ pressed }) => [styles.card, selected && { borderColor: tint }, pressed && { opacity: 0.8 }]}
    >
      <Ionicons name={icon} size={18} color={tint} />
      <Text style={styles.value}>{value}</Text>
      <Text variant="caption" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    flex: 1,
    gap: 4,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  value: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.text },
}));
