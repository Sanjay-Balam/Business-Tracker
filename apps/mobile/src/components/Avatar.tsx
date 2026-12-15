import { Image } from 'expo-image';
import { View } from 'react-native';
import { initials } from '@/lib/format';
import { fonts } from '@/theme';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

/** Business logo, or the business initials when there is no logo yet. */
export function Avatar({ name, uri, size = 48 }: { name: string; uri?: string | null; size?: number }) {
  const styles = useStyles();
  const colors = useColors();
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={uri} style={[box, styles.image]} contentFit="cover" accessibilityLabel={`${name} logo`} />;
  return (
    <View style={[box, styles.fallback]} accessibilityLabel={`${name} logo`}>
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.38, color: colors.primary }}>{initials(name)}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  image: { backgroundColor: colors.muted },
  fallback: { backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
}));
