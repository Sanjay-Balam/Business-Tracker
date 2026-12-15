import type { Movement } from '@bt/shared';
import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '@/components/EmptyState';
import { LoadError } from '@/components/LoadError';
import { LoadMore, loadNext } from '@/components/LoadMore';
import { MovementRow } from '@/components/MovementRow';
import { MovementSheet } from '@/components/MovementSheet';
import { RangeFilter } from '@/components/RangeFilter';
import { SalesChart } from '@/components/SalesChart';
import { Segmented } from '@/components/Segmented';
import { SessionList } from '@/components/SessionList';
import { Bone, ChartSkeleton, RowsSkeleton } from '@/components/Skeleton';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import { addDays } from 'date-fns';
import { type DateRange, presetRange, rangeLabel, toBars } from '@/lib/date-range';
import { dayKey, dayLabel, money } from '@/lib/format';
import { useMe, useMovements, useRefresh, useSales } from '@/lib/queries';
import { radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

const VIEWS = [
  { value: 'sales' as const, label: 'Sales' },
  { value: 'sessions' as const, label: 'Sessions' },
];

export default function Activity() {
  const styles = useStyles();
  const colors = useColors();
  const me = useMe();
  const [view, setView] = useState<'sales' | 'sessions'>('sales');
  const [picked, setPicked] = useState<DateRange>(() => presetRange('week'));
  const [selected, setSelected] = useState<Movement | null>(null);
  // Presets are recomputed each render so "Today" and "This week" move on after midnight.
  const range = picked.preset === 'custom' ? picked : presetRange(picked.preset);
  const sales = useSales({ from: dayKey(range.from), to: dayKey(range.to) });
  const movements = useMovements({ from: range.from.toISOString(), to: addDays(range.to, 1).toISOString() });
  const refresh = useRefresh(sales, movements);
  const currency = me.data?.currency;

  const sections = useMemo(() => {
    const groups = new Map<string, Movement[]>();
    for (const m of movements.data?.pages.flatMap((p) => p.movements) ?? []) {
      const label = dayLabel(m.createdAt);
      groups.set(label, [...(groups.get(label) ?? []), m]);
    }
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [movements.data]);

  const totals = sales.data?.reduce((t, d) => ({ revenue: t.revenue + d.revenue, units: t.units + d.units }), {
    revenue: 0,
    units: 0,
  });
  const bars = useMemo(() => (sales.data ? toBars(sales.data) : undefined), [sales.data]);

  const switcher = me.data?.sessionsEnabled ? (
    <Segmented label="Show" options={VIEWS} value={view} onChange={setView} />
  ) : null;

  if (view === 'sessions' && me.data?.sessionsEnabled) {
    return (
      <SafeAreaView style={styles.fill} edges={['top']}>
        <SessionList
          header={
            <View style={styles.header}>
              <Text variant="display">Activity</Text>
              {switcher}
            </View>
          }
        />
      </SafeAreaView>
    );
  }

  const header = (
    <View style={styles.header}>
      <Text variant="display">Activity</Text>
      {switcher}
      <RangeFilter value={range} onChange={setPicked} />
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.cardTitle}>
            <Text variant="label" numberOfLines={1}>
              {rangeLabel(range)}
            </Text>
            {sales.isPending ? (
              <Bone width={130} height={28} style={styles.totalBone} />
            ) : (
              <Text variant="title">{money(totals?.revenue ?? 0, currency)}</Text>
            )}
          </View>
          {sales.isPending ? <Bone width={54} height={12} /> : <Text variant="label">{totals?.units ?? 0} sold</Text>}
        </View>
        {sales.isError ? (
          <Text variant="caption" color={colors.danger}>
            {errorMessage(sales.error)}
          </Text>
        ) : !bars ? (
          <ChartSkeleton />
        ) : bars.length > 1 ? (
          <SalesChart bars={bars} currency={currency} />
        ) : null}
      </View>
    </View>
  );

  // Full-screen error only when nothing loaded; a failed next page keeps the list (see the footer).
  if (movements.isError && !movements.data) {
    return (
      <SafeAreaView style={styles.fill}>
        <LoadError error={movements.error} onRetry={refresh.onRefresh} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.fill} edges={['top']}>
      <SectionList
        sections={sections}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        renderSectionHeader={({ section }) => (
          <Text variant="heading" style={styles.section}>
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => <MovementRow movement={item} currency={currency} onPress={() => setSelected(item)} />}
        ListEmptyComponent={
          movements.isPending ? (
            <View>
              <Bone width={90} height={18} style={styles.section} />
              <RowsSkeleton count={6} />
            </View>
          ) : (
            <EmptyState
              icon="receipt-outline"
              title="Nothing in these dates"
              message="Sales, restocks and stock corrections in this period will show up here."
            />
          )
        }
        ListFooterComponent={sections.length ? <LoadMore query={movements} endText="That's everything for these dates" /> : undefined}
        onEndReached={() => loadNext(movements)}
        onEndReachedThreshold={0.4}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} tintColor={colors.primary} />}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      />
      <MovementSheet movement={selected} currency={currency} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space(5), paddingBottom: space(10) },
  header: { gap: space(4), marginBottom: space(2) },
  card: { padding: space(5), gap: space(4), borderRadius: radius.xl, backgroundColor: colors.card, ...shadow },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: space(3) },
  cardTitle: { flex: 1 },
  section: { marginTop: space(4), marginBottom: space(1) },
  totalBone: { marginTop: space(1) },
}));
