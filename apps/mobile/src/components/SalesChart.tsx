import { View } from 'react-native';
import type { Bar } from '@/lib/date-range';
import { money } from '@/lib/format';
import { fonts, radius } from '@/theme';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

const BAR_HEIGHT = 120;

/** Revenue bars (days or months); the current day or month is highlighted. */
export function SalesChart({ bars, currency }: { bars: Bar[]; currency?: string }) {
  const styles = useStyles();
  const colors = useColors();
  const max = Math.max(...bars.map((b) => b.revenue), 1);
  const dense = bars.length > 12;
  return (
    <View
      style={[styles.bars, { gap: dense ? 3 : 8 }]}
      accessible
      accessibilityLabel={`Sales: ${bars.map((b) => `${b.label || b.key} ${money(b.revenue, currency)}`).join(', ')}`}
    >
      {bars.map((b) => (
        <View key={b.key} style={styles.col}>
          <View style={styles.track}>
            <View
              style={[
                styles.bar,
                dense && styles.barDense,
                { height: Math.max(4, (b.revenue / max) * BAR_HEIGHT) },
                { backgroundColor: b.current ? colors.primary : b.revenue ? colors.caramel : colors.muted },
              ]}
            />
          </View>
          <Text numberOfLines={1} style={[styles.label, b.current && styles.current]}>
            {b.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  bars: { flexDirection: 'row', alignItems: 'flex-end' },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  track: { height: BAR_HEIGHT, justifyContent: 'flex-end', width: '100%' },
  bar: { width: '100%', borderRadius: radius.sm },
  barDense: { borderRadius: 3 },
  // Wider than a thin column on purpose: labels are thinned out, so they may overflow into empty neighbours.
  // Fixed height so columns with a blank label line up with labelled ones.
  label: { width: 44, height: 16, lineHeight: 16, textAlign: 'center', fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  current: { color: colors.primary, fontFamily: fonts.bold },
}));
