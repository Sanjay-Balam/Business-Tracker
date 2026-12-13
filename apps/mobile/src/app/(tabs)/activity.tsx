import type { Movement } from '@bt/shared';
import { useMemo } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '@/components/EmptyState';
import { LoadError } from '@/components/LoadError';
import { MovementRow } from '@/components/MovementRow';
import { SalesChart } from '@/components/SalesChart';
import { Text } from '@/components/Text';
import { dayLabel, money } from '@/lib/format';
import { useMe, useMovements, useRefresh, useSales } from '@/lib/queries';
import { colors, radius, shadow, space } from '@/theme';

export default function Activity() {
  const me = useMe();
  const sales = useSales(7);
  const movements = useMovements();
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

  const today = sales.data?.at(-1);

  const header = (
    <View style={styles.header}>
      <Text variant="display">Activity</Text>
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View>
            <Text variant="label">Today</Text>
            <Text variant="title">{money(today?.revenue ?? 0, currency)}</Text>
          </View>
          <Text variant="label">{today?.units ?? 0} sold</Text>
        </View>
        {sales.data ? <SalesChart days={sales.data} currency={currency} /> : <ActivityIndicator color={colors.primary} />}
      </View>
    </View>
  );

  if (movements.isError) {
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
        renderItem={({ item }) => <MovementRow movement={item} currency={currency} />}
        ListEmptyComponent={
          movements.isPending ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <EmptyState icon="receipt-outline" title="No activity yet" message="Sales, restocks and stock corrections will show up here." />
          )
        }
        ListFooterComponent={movements.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined}
        onEndReached={() => {
          if (movements.hasNextPage && !movements.isFetchingNextPage) void movements.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} tintColor={colors.primary} />}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space(5), paddingBottom: space(10) },
  header: { gap: space(4), marginBottom: space(2) },
  card: { padding: space(5), gap: space(4), borderRadius: radius.xl, backgroundColor: colors.card, ...shadow },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  section: { marginTop: space(4), marginBottom: space(1) },
});
