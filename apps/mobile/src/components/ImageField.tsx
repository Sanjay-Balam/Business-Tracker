import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { pickImage } from '@/lib/pick-image';
import { radius } from '@/theme';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

type Props = {
  uri?: string | null;
  onChange: (uri: string) => void;
  shape?: 'square' | 'circle';
  size?: number;
  label?: string;
};

/** Tap to take or choose a photo. Shows the current photo, or a placeholder. */
export function ImageField({ uri, onChange, shape = 'square', size = 140, label = 'Add photo' }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const rounded = shape === 'circle' ? size / 2 : radius.lg;
  const pick = async () => {
    const picked = await pickImage(shape === 'circle' ? [1, 1] : [4, 3]);
    if (picked) onChange(picked);
  };
  return (
    <Pressable
      onPress={pick}
      accessibilityRole="button"
      accessibilityLabel={uri ? 'Change photo' : label}
      style={({ pressed }) => [
        styles.box,
        { width: shape === 'circle' ? size : '100%', height: size, borderRadius: rounded },
        pressed && { opacity: 0.85 },
      ]}
    >
      {uri ? (
        <Image source={uri} style={[StyleSheet.absoluteFill, { borderRadius: rounded }]} contentFit="cover" transition={150} />
      ) : (
        <View style={styles.placeholder}>
          <Ionicons name="camera-outline" size={28} color={colors.primary} />
          <Text variant="label" color={colors.primary}>
            {label}
          </Text>
        </View>
      )}
      {uri ? (
        <View style={styles.badge}>
          <Ionicons name="pencil" size={14} color={colors.onPrimary} />
        </View>
      ) : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  box: {
    alignSelf: 'center',
    backgroundColor: colors.muted,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.caramel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { alignItems: 'center', gap: 6 },
  badge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
