import Ionicons from '@expo/vector-icons/Ionicons';
import type { Movement } from '@bt/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BillBar } from '@/components/BillBar';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { LoadMore, loadNext } from '@/components/LoadMore';
import { MovementRow } from '@/components/MovementRow';
import { MovementSheet } from '@/components/MovementSheet';
import { Bone, Busy, RowsSkeleton } from '@/components/Skeleton';
import { StockBadge } from '@/components/StockBadge';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import { useAddToBill, useCart } from '@/lib/cart';
import { useSessionGate } from '@/lib/session-gate';
import { money } from '@/lib/format';
import { useCategories, useDeleteItem, useItems, useMe, useMovements } from '@/lib/queries';
import { fonts, radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

const HERO = 340;

export default function ItemDetail() {
  const styles = useStyles();
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const items = useItems();
  const categories = useCategories();
  const history = useMovements({ itemId: id });
  const remove = useDeleteItem();
  const cart = useCart();
  const addToBill = useAddToBill();
  const gate = useSessionGate();
  const [selected, setSelected] = useState<Movement | null>(null);

  if (items.isPending) {
    return (
      <View style={styles.fill}>
        <Busy>
          <Bone height={HERO} radius={0} />
          <View style={styles.sheet}>
            <Bone width={90} height={12} />
            <Bone width="70%" height={30} />
            <Bone width={80} height={20} />
            <Bone height={150} radius={radius.xl} style={styles.stockSkeleton} />
            <Bone width={130} height={18} />
            <RowsSkeleton count={3} />
          </View>
        </Busy>
        <View style={[styles.topBar, { top: insets.top + space(2) }]}>
          <IconButton icon="chevron-back" label="Go back" variant="overlay" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  const item = items.data?.find((i) => i.id === id);
  if (!item) {
    return (
      <SafeAreaView style={styles.fill}>
        <View style={styles.pad}>
          <Header />
        </View>
        <EmptyState icon="ice-cream-outline" title="Item not found" message="It may have been deleted." />
      </SafeAreaView>
    );
  }

  const category = categories.data?.find((c) => c.id === item.categoryId);
  const currency = me.data?.currency;
  const recent = history.data?.pages.flatMap((p) => p.movements) ?? [];
  const inBill = cart.lines.find((l) => l.itemId === item.id)?.quantity ?? 0;
  const openStock = () => gate(() => router.push({ pathname: '/stock', params: { itemId: item.id } }));

  const confirmDelete = () =>
    Alert.alert(`Delete ${item.name}?`, 'It will be removed from your menu. Its past sales stay in your activity history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await remove.mutateAsync(item.id);
            router.back();
          } catch (error) {
            Alert.alert("Couldn't delete", errorMessage(error));
          }
        },
      },
    ]);

  return (
    <View style={styles.fill}>
      {/* Room for the bottom buttons, plus the bill bar when it shows. */}
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + (cart.lines.length ? 180 : 110) }}
        showsVerticalScrollIndicator={false}
        // ScrollView has no onEndReached: load the next 10 once within 400 px of the bottom.
        onScroll={({ nativeEvent: { layoutMeasurement, contentOffset, contentSize } }) => {
          if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 400) loadNext(history);
        }}
        scrollEventThrottle={200}
      >
        {item.imageUrl ? (
          <Image source={item.imageUrl} style={styles.hero} contentFit="cover" transition={200} />
        ) : (
          <View style={[styles.hero, styles.heroEmpty]}>
            <Ionicons name="image-outline" size={48} color={colors.caramel} />
          </View>
        )}

        <View style={styles.sheet}>
          {category ? (
            <Text variant="label" color={colors.caramel} style={styles.kicker}>
              {category.name.toUpperCase()}
            </Text>
          ) : null}
          <Text variant="display">{item.name}</Text>
          <Text style={styles.price}>{money(item.price, currency)}</Text>

          <View style={styles.stockCard}>
            <View style={styles.stockMain}>
              <Text style={styles.stockNumber}>{item.stock}</Text>
              <View style={styles.stockText}>
                <Text variant="heading">in stock</Text>
                <StockBadge stock={item.stock} lowStockThreshold={item.lowStockThreshold} />
              </View>
            </View>
            <Text variant="caption">Low-stock alert at {item.lowStockThreshold}</Text>
          </View>

          <Text variant="heading">Recent activity</Text>
          {history.isPending ? (
            <RowsSkeleton count={3} />
          ) : recent.length ? (
            <View>
              {recent.map((m) => (
                <MovementRow key={m.id} movement={m} currency={currency} showItem={false} onPress={() => setSelected(m)} />
              ))}
              <LoadMore query={history} endText="That's all the activity for this item" />
            </View>
          ) : (
            <Text color={colors.textMuted}>No sales or restocks yet.</Text>
          )}
        </View>
      </ScrollView>

      <View style={[styles.topBar, { top: insets.top + space(2) }]}>
        <IconButton icon="chevron-back" label="Go back" variant="overlay" onPress={() => router.back()} />
        <View style={styles.topActions}>
          <IconButton
            icon="create-outline"
            label="Edit item"
            variant="overlay"
            onPress={() => router.push({ pathname: '/item-form', params: { id: item.id } })}
          />
          <IconButton icon="trash-outline" label="Delete item" variant="overlay" onPress={confirmDelete} />
        </View>
      </View>

      <View style={[styles.actions, { paddingBottom: insets.bottom + space(3) }]}>
        <BillBar />
        <View style={styles.actionRow}>
          <Button title="Add stock" icon="add" variant="secondary" onPress={openStock} style={styles.action} />
          <Button
            title={item.stock === 0 ? 'Sold out' : inBill ? `Add to bill (${inBill})` : 'Add to bill'}
            icon="receipt-outline"
            onPress={() => addToBill(item)}
            disabled={item.stock === 0}
            style={styles.action}
          />
        </View>
      </View>

      <MovementSheet movement={selected} currency={currency} onClose={() => setSelected(null)} showItemLink={false} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  stockSkeleton: { marginVertical: space(2) },
  pad: { padding: space(5) },
  hero: { width: '100%', height: HERO, backgroundColor: colors.muted },
  heroEmpty: { alignItems: 'center', justifyContent: 'center' },
  sheet: {
    marginTop: -radius.xl,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.bg,
    padding: space(5),
    gap: space(3),
  },
  kicker: { letterSpacing: 1.5 },
  price: { fontFamily: fonts.semibold, fontSize: 20, color: colors.primary },
  stockCard: {
    marginVertical: space(2),
    padding: space(5),
    paddingBottom: space(2),
    gap: space(2),
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    ...shadow,
  },
  stockMain: { flexDirection: 'row', alignItems: 'center', gap: space(4) },
  stockNumber: { fontFamily: fonts.display, fontSize: 52, lineHeight: 60, color: colors.text },
  stockText: { gap: space(1) },
  topBar: { position: 'absolute', left: space(5), right: space(5), flexDirection: 'row', justifyContent: 'space-between' },
  topActions: { flexDirection: 'row', gap: space(2) },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: space(3),
    paddingHorizontal: space(5),
    paddingTop: space(3),
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionRow: { flexDirection: 'row', gap: space(3) },
  action: { flex: 1 },
}));
