import type { SalesDay } from '@bt/shared';
import { StyleSheet, View } from 'react-native';
import { money, weekdayShort } from '@/lib/format';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';

const BAR_HEIGHT = 120;

/** One bar per day; today (the last day) is highlighted. */
export function SalesChart({ days, currency }: { days: SalesDay[]; currency?: string }) {
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const total = days.reduce((sum, d) => sum + d.revenue, 0);
  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityLabel={`Sales over the last ${days.length} days: ${days
        .map((d) => `${weekdayShort(d.day)} ${money(d.revenue, currency)}`)
        .join(', ')}`}
    >
      <View style={styles.bars}>
        {days.map((d, i) => {
          const today = i === days.length - 1;
          return (
            <View key={d.day} style={styles.col}>
              <View style={styles.track}>
                <View
                  style={[
                    styles.bar,
                    { height: Math.max(4, (d.revenue / max) * BAR_HEIGHT) },
                    { backgroundColor: today ? colors.primary : d.revenue ? colors.caramel : colors.muted },
                  ]}
                />
              </View>
              <Text style={[styles.day, today && styles.today]}>{today ? 'Today' : weekdayShort(d.day)}</Text>
            </View>
          );
        })}
      </View>
      <Text variant="caption">
        {days.length}-day total: <Text style={styles.total}>{money(total, currency)}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  track: { height: BAR_HEIGHT, justifyContent: 'flex-end', width: '100%' },
  bar: { width: '100%', borderRadius: radius.sm },
  day: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  today: { color: colors.primary, fontFamily: fonts.bold },
  total: { fontFamily: fonts.semibold, color: colors.text },
});
