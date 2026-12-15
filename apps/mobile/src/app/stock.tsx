import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { QuantityStepper } from '@/components/QuantityStepper';
import { Text } from '@/components/Text';
import { MAX_RESTOCK } from '@bt/shared';
import { errorMessage } from '@/lib/api';
import { money } from '@/lib/format';
import { useItems, useMe, useStockChange } from '@/lib/queries';
import { fonts, radius, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

/** Bottom sheet: add stock to one item. Selling goes through the bill (checkout), so a sale is always recorded with its payment. */
export default function StockSheet() {
  const styles = useStyles();
  const colors = useColors();
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const items = useItems();
  const change = useStockChange();
  const item = items.data?.find((i) => i.id === itemId);

  const [qty, setQty] = useState(1);

  if (!item) {
    return (
      <View style={styles.sheet}>
        <Text>This item is no longer available.</Text>
      </View>
    );
  }

  const currency = me.data?.currency;

  const submit = async () => {
    try {
      await change.mutateAsync({ id: item.id, input: { type: 'restock', quantity: qty } });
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

      <Text variant="heading" style={styles.title}>
        How many are you adding?
      </Text>
      <QuantityStepper value={qty} onChange={setQty} min={1} max={MAX_RESTOCK} label="quantity to add" />
      <Text style={styles.note}>
        {qty > 0 ? `New stock: ${item.stock + qty}` : 'Type a number'} · up to {MAX_RESTOCK} at a time
      </Text>

      {change.error ? (
        <Text color={colors.danger} style={styles.note} accessibilityLiveRegion="polite">
          {errorMessage(change.error)}
        </Text>
      ) : null}

      <Button
        title={qty > 0 ? `Add ${qty}` : 'Add'}
        onPress={submit}
        loading={change.isPending}
        disabled={qty < 1}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  sheet: { padding: space(5), paddingTop: space(6), gap: space(5), backgroundColor: colors.surface },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  thumb: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.muted },
  itemText: { flex: 1, gap: 2 },
  title: { textAlign: 'center' },
  note: { textAlign: 'center', fontFamily: fonts.medium, color: colors.textMuted },
}));
