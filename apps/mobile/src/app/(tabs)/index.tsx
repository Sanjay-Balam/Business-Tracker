import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { CategoryChip } from '@/components/CategoryChip';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { ItemGrid } from '@/components/ItemGrid';
import { LoadError } from '@/components/LoadError';
import { SessionCard } from '@/components/SessionCard';
import { TodayCard } from '@/components/TodayCard';
import { Bone, Busy, ItemGridSkeleton } from '@/components/Skeleton';
import { StatCard } from '@/components/StatCard';
import { Text } from '@/components/Text';
import { greeting, stockLevel } from '@/lib/format';
import { useCategories, useItems, useMe, useRefresh, useSales } from '@/lib/queries';
import { fonts, radius, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

type StockFilter = 'all' | 'low' | 'out';

export default function Home() {
  const styles = useStyles();
  const colors = useColors();
  const me = useMe();
  const categories = useCategories();
  const items = useItems();
  const sales = useSales({ days: 7 });
  const refresh = useRefresh(me, categories, items, sales);

  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [search, setSearch] = useState('');

  const all = items.data ?? [];
  const lowCount = all.filter((i) => stockLevel(i) === 'low').length;
  const outCount = all.filter((i) => stockLevel(i) === 'out').length;
  const today = sales.data?.at(-1);
  const currency = me.data?.currency;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter(
      (i) =>
        (!categoryId || i.categoryId === categoryId) &&
        (stockFilter === 'all' || stockLevel(i) === stockFilter) &&
        (!q || i.name.toLowerCase().includes(q)),
    );
  }, [all, categoryId, stockFilter, search]);

  if (items.isPending || categories.isPending || me.isPending) {
    return (
      <SafeAreaView style={styles.fill} edges={['top']}>
        <Busy style={styles.skeleton}>
          <View style={styles.topRow}>
            <Bone width={52} height={52} radius={26} />
            <View style={[styles.greeting, styles.skeletonLines]}>
              <Bone width={90} height={12} />
              <Bone width={170} height={22} />
            </View>
            <Bone width={44} height={44} radius={22} />
          </View>
          <Bone height={132} radius={radius.xl} />
          <View style={styles.stats}>
            {[0, 1, 2].map((i) => (
              <Bone key={i} height={86} radius={radius.md} style={styles.fillRow} />
            ))}
          </View>
          <Bone height={50} radius={radius.pill} />
          <View style={[styles.chips, styles.chipRow]}>
            <Bone width={80} height={44} radius={radius.pill} />
            <Bone width={130} height={44} radius={radius.pill} />
            <Bone width={110} height={44} radius={radius.pill} />
          </View>
          <ItemGridSkeleton />
        </Busy>
      </SafeAreaView>
    );
  }
  if (items.isError || categories.isError || me.isError) {
    return (
      <SafeAreaView style={styles.fill}>
        <LoadError error={items.error ?? categories.error ?? me.error} onRetry={refresh.onRefresh} />
      </SafeAreaView>
    );
  }

  const hasCategories = categories.data.length > 0;
  const toggleStock = (f: StockFilter) => setStockFilter((cur) => (cur === f ? 'all' : f));

  const header = (
    <View style={styles.header}>
      <View style={styles.topRow}>
        <Avatar name={me.data.name} uri={me.data.logoUrl} size={52} />
        <View style={styles.greeting}>
          <Text variant="label">{greeting()},</Text>
          <Text variant="title" numberOfLines={1}>
            {me.data.name}
          </Text>
        </View>
        <IconButton
          icon="add"
          label="Add item"
          variant="primary"
          onPress={() => router.push(hasCategories ? '/item-form' : '/category-form')}
        />
      </View>

      <TodayCard
        revenue={today?.revenue ?? 0}
        units={today?.units ?? 0}
        currency={currency}
        loading={sales.isPending}
        onPress={() => router.navigate('/activity')}
      />

      {me.data?.sessionsEnabled ? <SessionCard /> : null}

      <View style={styles.stats}>
        <StatCard icon="cube-outline" value={all.length} label="Products" />
        <StatCard
          icon="alert-circle-outline"
          value={lowCount}
          label="Running low"
          tint={colors.warning}
          selected={stockFilter === 'low'}
          onPress={() => toggleStock('low')}
        />
        <StatCard
          icon="close-circle-outline"
          value={outCount}
          label="Sold out"
          tint={colors.danger}
          selected={stockFilter === 'out'}
          onPress={() => toggleStock('out')}
        />
      </View>

      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search your menu"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search items"
          returnKeyType="search"
          style={styles.searchInput}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} accessibilityLabel="Clear search" hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {hasCategories ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="tablist">
          <CategoryChip label="All" selected={!categoryId} onPress={() => setCategoryId(null)} />
          {categories.data.map((c) => (
            <CategoryChip
              key={c.id}
              label={c.name}
              imageUrl={c.imageUrl}
              selected={categoryId === c.id}
              onPress={() => setCategoryId(c.id)}
            />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );

  const empty = !hasCategories ? (
    <EmptyState
      icon="albums-outline"
      title="Set up your menu"
      message="Start with a category, like Cheesecakes. Then add the items you sell inside it."
      actionLabel="Create a category"
      onAction={() => router.push('/category-form')}
    />
  ) : all.length === 0 ? (
    <EmptyState
      icon="ice-cream-outline"
      title="Add your first item"
      message="Add a product with its price and how many you have in stock."
      actionLabel="Add item"
      onAction={() => router.push('/item-form')}
    />
  ) : (
    <EmptyState icon="search-outline" title="Nothing here" message="No items match this filter." />
  );

  return (
    <SafeAreaView style={styles.fill} edges={['top']}>
      <ItemGrid
        items={visible}
        currency={currency}
        header={header}
        empty={empty}
        refreshing={refresh.refreshing}
        onRefresh={refresh.onRefresh}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  skeleton: { padding: space(5), gap: space(5) },
  skeletonLines: { gap: space(2) },
  fillRow: { flex: 1 },
  chipRow: { flexDirection: 'row' },
  header: { gap: space(5), marginBottom: space(1) },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  greeting: { flex: 1 },
  stats: { flexDirection: 'row', gap: space(3) },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    paddingHorizontal: space(4),
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  chips: { gap: space(2), paddingRight: space(5) },
}));
