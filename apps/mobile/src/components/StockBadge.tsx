import { StyleSheet, View } from 'react-native';
import { stockLevel } from '@/lib/format';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';

const look = {
  ok: { bg: colors.successBg, fg: colors.success },
  low: { bg: colors.warningBg, fg: colors.warning },
  out: { bg: colors.dangerBg, fg: colors.danger },
} as const;

export function StockBadge({ stock, lowStockThreshold }: { stock: number; lowStockThreshold: number }) {
  const level = stockLevel({ stock, lowStockThreshold });
  const text = level === 'out' ? 'Sold out' : level === 'low' ? `Low · ${stock} left` : `${stock} in stock`;
  return (
    <View style={[styles.badge, { backgroundColor: look[level].bg }]}>
      <Text style={[styles.text, { color: look[level].fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  text: { fontFamily: fonts.semibold, fontSize: 12 },
});
