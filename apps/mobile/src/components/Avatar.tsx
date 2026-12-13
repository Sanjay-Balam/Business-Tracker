import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { initials } from '@/lib/format';
import { colors, fonts } from '@/theme';
import { Text } from './Text';

/** Business logo, or the business initials when there is no logo yet. */
export function Avatar({ name, uri, size = 48 }: { name: string; uri?: string | null; size?: number }) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={uri} style={[box, styles.image]} contentFit="cover" accessibilityLabel={`${name} logo`} />;
  return (
    <View style={[box, styles.fallback]} accessibilityLabel={`${name} logo`}>
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.38, color: colors.primary }}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.muted },
  fallback: { backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
});
