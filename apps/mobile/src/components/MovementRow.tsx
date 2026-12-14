import Ionicons from '@expo/vector-icons/Ionicons';
import type { Movement } from '@bt/shared';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { money, paymentLabel, timeOfDay } from '@/lib/format';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';

function describe(m: Movement, currency?: string) {
  if (m.type === 'sale') {
    const sold = -m.quantity;
    const paid = m.bill ? ` · Bill #${m.bill.number} · ${paymentLabel(m.bill)}` : '';
    return { text: `Sold ${sold} · ${money(sold * (m.unitPrice ?? 0), currency)}${paid}`, color: colors.success, icon: 'arrow-up' as const };
  }
  if (m.type === 'restock') return { text: `Restocked +${m.quantity}`, color: colors.primary, icon: 'add' as const };
  return { text: `Count corrected (${m.quantity > 0 ? '+' : ''}${m.quantity})`, color: colors.warning, icon: 'create-outline' as const };
}

export function MovementRow({ movement, currency, showItem = true }: { movement: Movement; currency?: string; showItem?: boolean }) {
  const { text, color, icon } = describe(movement, currency);
  return (
    <View style={styles.row}>
      {showItem && movement.item.imageUrl ? (
        <Image source={movement.item.imageUrl} style={styles.thumb} contentFit="cover" />
      ) : (
        <View style={[styles.thumb, styles.iconThumb]}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
      )}
      <View style={styles.body}>
        {showItem ? (
          <Text style={styles.name} numberOfLines={1}>
            {movement.item.name}
          </Text>
        ) : null}
        <Text style={[styles.what, { color }]}>{text}</Text>
      </View>
      <View style={styles.meta}>
        <Text variant="caption">{timeOfDay(movement.createdAt)}</Text>
        <Text variant="caption">{movement.stockAfter} left</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  thumb: { width: 46, height: 46, borderRadius: radius.sm, backgroundColor: colors.muted },
  iconThumb: { alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  what: { fontFamily: fonts.medium, fontSize: 14 },
  meta: { alignItems: 'flex-end', gap: 2 },
});
