import { StyleSheet, View } from 'react-native';
import { stockLevel } from '@/lib/format';
import { useColors } from '@/lib/theme';
import { fonts, radius } from '@/theme';
import { Text } from './Text';

export function StockBadge({ stock, lowStockThreshold }: { stock: number; lowStockThreshold: number }) {
  const colors = useColors();
  const level = stockLevel({ stock, lowStockThreshold });
  const look = {
    ok: { bg: colors.successBg, fg: colors.success },
    low: { bg: colors.warningBg, fg: colors.warning },
    out: { bg: colors.dangerBg, fg: colors.danger },
  }[level];
  const text = level === 'out' ? 'Sold out' : level === 'low' ? `Low · ${stock} left` : `${stock} in stock`;
  return (
    <View style={[styles.badge, { backgroundColor: look.bg }]}>
      <Text style={[styles.text, { color: look.fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  text: { fontFamily: fonts.semibold, fontSize: 12 },
});
