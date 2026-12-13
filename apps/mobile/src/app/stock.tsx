import type { MovementType } from '@bt/shared';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { QuantityStepper } from '@/components/QuantityStepper';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import { money } from '@/lib/format';
import { useItems, useMe, useStockChange } from '@/lib/queries';
import { colors, fonts, radius, space } from '@/theme';

const TABS: { type: MovementType; label: string }[] = [
  { type: 'sale', label: 'Sell' },
  { type: 'restock', label: 'Add stock' },
  { type: 'adjustment', label: 'Set count' },
];

/** Bottom sheet: sell, restock, or correct the count of one item. */
export default function StockSheet() {
  const { itemId, type: initialType } = useLocalSearchParams<{ itemId: string; type?: MovementType }>();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const items = useItems();
  const change = useStockChange();
  const item = items.data?.find((i) => i.id === itemId);

  const [type, setType] = useState<MovementType>(initialType ?? 'sale');
  const [qty, setQty] = useState(type === 'adjustment' ? (item?.stock ?? 0) : 1);

  if (!item) {
    return (
      <View style={styles.sheet}>
        <Text>This item is no longer available.</Text>
      </View>
    );
  }

  const currency = me.data?.currency;
  const choose = (next: MovementType) => {
    setType(next);
    setQty(next === 'adjustment' ? item.stock : 1);
    change.reset();
  };

  const soldOut = type === 'sale' && item.stock === 0;
  const unchanged = type === 'adjustment' && qty === item.stock;
  const delta = qty - item.stock;

  const submit = async () => {
    try {
      await change.mutateAsync({ id: item.id, input: { type, quantity: qty } });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space(4) }]}>
      <View style={styles.itemRow}>
        {item.imageUrl ? <Image source={item.imageUrl} style={styles.thumb} contentFit="cover" /> : <View style={styles.thumb} />}
        <View style={styles.itemText}>
          <Text variant="heading" numberOfLines={1}>
            {item.name}
          </Text>
          <Text variant="label">
            {item.stock} in stock · {money(item.price, currency)} each
          </Text>
        </View>
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => (
          <Pressable
            key={t.type}
            onPress={() => choose(t.type)}
            accessibilityRole="tab"
            accessibilityState={{ selected: type === t.type }}
            style={[styles.tab, type === t.type && styles.tabOn]}
          >
            <Text style={[styles.tabText, type === t.type && styles.tabTextOn]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {soldOut ? (
        <Text style={styles.note} color={colors.danger}>
          This item is sold out. Add stock first.
        </Text>
      ) : (
        <>
          <QuantityStepper
            value={qty}
            onChange={setQty}
            min={type === 'adjustment' ? 0 : 1}
            max={type === 'sale' ? item.stock : 100_000}
            label={type === 'adjustment' ? 'exact count' : 'quantity'}
          />
          <Text style={styles.note}>
            {type === 'sale'
              ? `Total ${money(qty * item.price, currency)} · ${item.stock - qty} will be left`
              : type === 'restock'
                ? `New stock: ${item.stock + qty}`
                : `Counted your shelf? Set the exact number. Change: ${delta > 0 ? '+' : ''}${delta}`}
          </Text>
        </>
      )}

      {change.error ? (
        <Text color={colors.danger} style={styles.note} accessibilityLiveRegion="polite">
          {errorMessage(change.error)}
        </Text>
      ) : null}

      <Button
        title={type === 'sale' ? `Sell ${qty}` : type === 'restock' ? `Add ${qty}` : `Set to ${qty}`}
        onPress={submit}
        loading={change.isPending}
        disabled={soldOut || unchanged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: space(5), paddingTop: space(6), gap: space(5), backgroundColor: colors.surface },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  thumb: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.muted },
  itemText: { flex: 1, gap: 2 },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.muted },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radius.pill, alignItems: 'center' },
  tabOn: { backgroundColor: colors.card },
  tabText: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  tabTextOn: { fontFamily: fonts.semibold, color: colors.text },
  note: { textAlign: 'center', fontFamily: fonts.medium, color: colors.textMuted },
});
