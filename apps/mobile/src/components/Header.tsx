import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '@/theme';
import { IconButton } from './IconButton';
import { Text } from './Text';

type Props = {
  title?: string;
  /** "back" shows an arrow, "close" an X (for modals), "none" nothing. */
  leading?: 'back' | 'close' | 'none';
  right?: ReactNode;
};

export function Header({ title, leading = 'back', right }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {leading !== 'none' ? (
          <IconButton
            icon={leading === 'close' ? 'close' : 'chevron-back'}
            label={leading === 'close' ? 'Close' : 'Go back'}
            onPress={() => router.back()}
          />
        ) : null}
      </View>
      {title ? (
        <Text variant="heading" numberOfLines={1} style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      ) : (
        <View style={styles.title} />
      )}
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), minHeight: 48 },
  side: { minWidth: 44, flexDirection: 'row', gap: space(2) },
  right: { justifyContent: 'flex-end' },
  title: { flex: 1, textAlign: 'center' },
});
