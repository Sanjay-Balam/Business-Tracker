import type { DaySession } from '@bt/shared';
import Ionicons from '@expo/vector-icons/Ionicons';
import { format, parseISO } from 'date-fns';
import { enIN } from 'date-fns/locale';
import { router } from 'expo-router';
import type { ReactElement } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { timeOfDay } from '@/lib/format';
import { useRefresh, useSessions } from '@/lib/queries';
import { fonts, radius, shadow, space } from '@/theme';
import { EmptyState } from './EmptyState';
import { LoadError } from './LoadError';
import { LoadMore, loadNext } from './LoadMore';
import { RowsSkeleton } from './Skeleton';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

function SessionRow({ session: s }: { session: DaySession }) {
  const styles = useStyles();
  const colors = useColors();
  const when = `${timeOfDay(s.openedAt)} – ${s.closedAt ? timeOfDay(s.closedAt) : 'open'}`;
  const counts = `${s.soldOut} sold out · ${s.leftover} left over${s.leftoversCleared && s.leftover ? ' (cleared)' : ''}`;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.rowText}>
        <Text style={styles.date}>{format(parseISO(s.openedAt), 'EEE, d MMM yyyy', { locale: enIN })}</Text>
        <Text variant="caption">{when}</Text>
        <Text variant="caption">{counts}</Text>
      </View>
      <View style={styles.units}>
        <Text style={styles.unitsCount}>{s.unitsSold}</Text>
        <Text variant="caption">sold</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

/** Ended daily sessions, newest first, 10 at a time. */
export function SessionList({ header }: { header: ReactElement }) {
  const styles = useStyles();
  const colors = useColors();
  const sessions = useSessions();
  const refresh = useRefresh(sessions);
  const rows = sessions.data?.pages.flatMap((p) => p.sessions) ?? [];

  return (
    <FlatList
      data={rows}
      keyExtractor={(s) => s.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header}
      renderItem={({ item }) => <SessionRow session={item} />}
      ItemSeparatorComponent={() => <View style={styles.gap} />}
      ListEmptyComponent={
        sessions.isPending ? (
          <RowsSkeleton count={5} />
        ) : sessions.isError ? (
          <LoadError error={sessions.error} onRetry={refresh.onRefresh} />
        ) : (
          <EmptyState
            icon="time-outline"
            title="No ended sessions yet"
            message="When you end a session from Home, the stock of every item is saved here."
          />
        )
      }
      ListFooterComponent={rows.length ? <LoadMore query={sessions} endText="That's every session" /> : undefined}
      onEndReached={() => loadNext(sessions)}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    />
  );
}

const useStyles = makeStyles((colors) => ({
  content: { padding: space(5), paddingBottom: space(10) },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    padding: space(4),
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    ...shadow,
  },
  rowText: { flex: 1, gap: 2 },
  date: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  units: { alignItems: 'center' },
  unitsCount: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  gap: { height: space(3) },
}));
