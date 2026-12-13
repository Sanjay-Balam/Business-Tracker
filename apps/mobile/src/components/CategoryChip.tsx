import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';

type Props = { label: string; imageUrl?: string | null; selected: boolean; onPress: () => void; count?: number };

/** Pill with a small round photo; filled brown when selected (reference design 3). */
export function CategoryChip({ label, imageUrl, selected, onPress, count }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && { opacity: 0.8 }]}
    >
      <View style={[styles.thumb, selected && { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
        {imageUrl ? (
          <Image source={imageUrl} style={styles.thumbImage} contentFit="cover" />
        ) : (
          <Ionicons name="grid-outline" size={14} color={selected ? colors.white : colors.primary} />
        )}
      </View>
      <Text style={[styles.label, selected && { color: colors.white }]} numberOfLines={1}>
        {label}
        {count !== undefined ? ` · ${count}` : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 5,
    paddingRight: 14,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  thumb: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImage: { width: 32, height: 32 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.text, maxWidth: 160 },
});
