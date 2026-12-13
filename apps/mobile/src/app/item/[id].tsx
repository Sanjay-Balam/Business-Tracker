import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { MovementRow } from '@/components/MovementRow';
import { StockBadge } from '@/components/StockBadge';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import { money } from '@/lib/format';
import { useCategories, useDeleteItem, useItems, useMe, useMovements } from '@/lib/queries';
import { colors, fonts, radius, shadow, space } from '@/theme';

const HERO = 340;

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const items = useItems();
  const categories = useCategories();
  const history = useMovements({ itemId: id });
  const remove = useDeleteItem();

  if (items.isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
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
  const recent = history.data?.pages[0]?.movements.slice(0, 10) ?? [];
  const openStock = (type: 'sale' | 'restock' | 'adjustment') =>
    router.push({ pathname: '/stock', params: { itemId: item.id, type } });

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
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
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
            <Button title="Set exact count" icon="create-outline" variant="ghost" onPress={() => openStock('adjustment')} />
          </View>

          <Text variant="heading">Recent activity</Text>
          {history.isPending ? (
            <ActivityIndicator color={colors.primary} />
          ) : recent.length ? (
            <View>
              {recent.map((m) => (
                <MovementRow key={m.id} movement={m} currency={currency} showItem={false} />
              ))}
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
        <Button title="Add stock" icon="add" variant="secondary" onPress={() => openStock('restock')} style={styles.action} />
        <Button
          title={item.stock === 0 ? 'Sold out' : 'Sell'}
          icon="remove"
          onPress={() => openStock('sale')}
          disabled={item.stock === 0}
          style={styles.action}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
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
    flexDirection: 'row',
    gap: space(3),
    paddingHorizontal: space(5),
    paddingTop: space(3),
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  action: { flex: 1 },
});
