import type { DaySessionItem } from '@bt/shared';
import Ionicons from '@expo/vector-icons/Ionicons';
import { format, parseISO } from 'date-fns';
import { enIN } from 'date-fns/locale';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Header } from '@/components/Header';
import { LoadError } from '@/components/LoadError';
import { Screen } from '@/components/Screen';
import { RowsSkeleton } from '@/components/Skeleton';
import { StatCard } from '@/components/StatCard';
import { Text } from '@/components/Text';
import { timeOfDay } from '@/lib/format';
import { useSessionDetail } from '@/lib/queries';
import { fonts, radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

function ItemRow({ item, cleared }: { item: DaySessionItem; cleared: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const moves = [`Sold ${item.sold}`, item.restocked ? `restocked ${item.restocked}` : null, item.adjusted ? `corrected ${item.adjusted > 0 ? '+' : ''}${item.adjusted}` : null];
  return (
    <View style={styles.row} accessible accessibilityLabel={`${item.name}, ${moves.filter(Boolean).join(', ')}, ${item.stockLeft} left`}>
      <View style={styles.rowText}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text variant="caption">{moves.filter(Boolean).join(' · ')}</Text>
      </View>
      <View style={styles.left}>
        <Text style={[styles.leftCount, { color: item.stockLeft ? colors.text : colors.danger }]}>{item.stockLeft} left</Text>
        {cleared && item.stockLeft ? (
          <Text variant="caption" color={colors.danger}>
            cleared to 0
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Section({ title, items, cleared }: { title: string; items: DaySessionItem[]; cleared: boolean }) {
  const styles = useStyles();
  if (!items.length) return null;
  return (
    <View style={styles.section}>
      <Text variant="heading" accessibilityRole="header">
        {title} ({items.length})
      </Text>
      <View style={styles.card}>
        {items.map((item, i) => (
          <View key={item.itemId}>
            {i ? <View style={styles.divider} /> : null}
            <ItemRow item={item} cleared={cleared} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** One ended session: what sold out and what was left over. */
export default function SessionDetail() {
  const styles = useStyles();
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSessionDetail(id);

  if (session.isPending) {
    return (
      <Screen scroll>
        <Header title="Session" />
        <RowsSkeleton count={6} />
      </Screen>
    );
  }
  if (session.isError) {
    return (
      <Screen>
        <Header title="Session" />
        <LoadError error={session.error} onRetry={() => void session.refetch()} />
      </Screen>
    );
  }

  const s = session.data;
  const soldOut = s.items.filter((i) => i.stockLeft === 0);
  const leftover = s.items.filter((i) => i.stockLeft > 0);

  return (
    <Screen scroll>
      <Header title={format(parseISO(s.openedAt), 'EEE, d MMM yyyy', { locale: enIN })} />
      <Text variant="caption" style={styles.times}>
        {timeOfDay(s.openedAt)} – {s.closedAt ? timeOfDay(s.closedAt) : 'open'}
      </Text>

      <View style={styles.stats}>
        <StatCard icon="close-circle-outline" value={s.soldOut} label="Sold out" tint={colors.danger} />
        <StatCard icon="cube-outline" value={s.leftover} label="Left over" tint={colors.warning} />
        <StatCard icon="trending-up" value={s.unitsSold} label="Units sold" />
      </View>

      {s.leftoversCleared && leftover.length ? (
        <View style={styles.notice}>
          <Ionicons name="trash-bin-outline" size={18} color={colors.danger} />
          <Text style={styles.noticeText}>Leftovers were set to 0 when this session ended.</Text>
        </View>
      ) : null}

      <Section title="Sold out" items={soldOut} cleared={s.leftoversCleared} />
      <Section title="Left over" items={leftover} cleared={s.leftoversCleared} />
      {s.items.length ? null : <Text variant="caption">No items were on the menu when this session ended.</Text>}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  times: { textAlign: 'center', marginTop: -space(2) },
  stats: { flexDirection: 'row', gap: space(3) },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space(2), padding: space(4), borderRadius: radius.lg, backgroundColor: colors.dangerBg },
  noticeText: { flex: 1 },
  section: { gap: space(3) },
  card: { borderRadius: radius.xl, backgroundColor: colors.card, paddingHorizontal: space(4), ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(3) },
  rowText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  left: { alignItems: 'flex-end' },
  leftCount: { fontFamily: fonts.bold, fontSize: 15 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
}));
