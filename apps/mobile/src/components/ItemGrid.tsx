import type { Item } from '@bt/shared';
import { router } from 'expo-router';
import type { ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { colors, space } from '@/theme';
import { ItemCard } from './ItemCard';

type Props = {
  items: Item[];
  currency?: string;
  header?: ReactElement;
  empty?: ReactElement;
  refreshing: boolean;
  onRefresh: () => void;
};

/** Two-column product grid; tapping a card opens it, the round button sells one. */
export function ItemGrid({ items, currency, header, empty, refreshing, onRefresh }: Props) {
  // Pad odd lists so the last card keeps its half width.
  const data: (Item | null)[] = items.length % 2 ? [...items, null] : items;
  return (
    <FlatList
      data={data}
      keyExtractor={(item, i) => item?.id ?? `spacer-${i}`}
      numColumns={2}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      renderItem={({ item }) =>
        item ? (
          <ItemCard
            item={item}
            currency={currency}
            onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
            onSell={() => router.push({ pathname: '/stock', params: { itemId: item.id, type: 'sale' } })}
          />
        ) : (
          <View style={styles.spacer} />
        )
      }
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: space(5), gap: space(4), paddingBottom: space(10) },
  row: { gap: space(4) },
  spacer: { flex: 1 },
});
