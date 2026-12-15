import { useEffect, type ReactNode } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

type BoneProps = { width?: DimensionValue; height?: DimensionValue; radius?: number; style?: StyleProp<ViewStyle> };

/** A placeholder block that gently pulses while content loads. Without a width it fills its parent. */
export function Bone({ width, height = 14, radius: r = radius.sm, style }: BoneProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    opacity.set(withRepeat(withTiming(0.45, { duration: 850, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[{ width, height, borderRadius: r, backgroundColor: colors.muted }, style, pulse]} />;
}

/** Wraps a skeleton so screen readers announce "Loading" once instead of reading empty blocks. */
export function Busy({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style} accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
      {children}
    </View>
  );
}

/** Same shape as ItemCard: square photo, name, price and the round sell button. */
function ItemCardSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <View style={styles.square}>
        <Bone height="100%" radius={0} />
      </View>
      <View style={styles.cardBody}>
        <Bone width="85%" height={16} />
        <Bone width="55%" height={16} />
        <View style={styles.cardFooter}>
          <Bone width={56} height={16} />
          <Bone width={36} height={36} radius={18} />
        </View>
      </View>
    </View>
  );
}

/** Two-column grid of item cards, matching ItemGrid's spacing. */
export function ItemGridSkeleton({ rows = 2 }: { rows?: number }) {
  const styles = useStyles();
  return (
    <View style={styles.grid}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.gridRow}>
          <ItemCardSkeleton />
          <ItemCardSkeleton />
        </View>
      ))}
    </View>
  );
}

/** Rows shaped like MovementRow: thumbnail, two lines of text, amount. */
export function RowsSkeleton({ count = 4 }: { count?: number }) {
  const styles = useStyles();
  return (
    <Busy>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.row}>
          <Bone width={46} height={46} radius={radius.sm} />
          <View style={styles.rowBody}>
            <Bone width="60%" height={14} />
            <Bone width="35%" height={12} />
          </View>
          <Bone width={52} height={14} />
        </View>
      ))}
    </Busy>
  );
}

const BAR_HEIGHTS = [45, 70, 55, 90, 60, 100, 75];

/** Bars at the same height as SalesChart, so the card doesn't jump when the data arrives. */
export function ChartSkeleton() {
  const styles = useStyles();
  return (
    <Busy style={styles.chart}>
      {BAR_HEIGHTS.map((h, i) => (
        <View key={i} style={styles.barTrack}>
          <Bone height={`${h}%`} radius={radius.sm} />
        </View>
      ))}
    </Busy>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  square: { aspectRatio: 1 },
  cardBody: { padding: 12, gap: 8 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  grid: { gap: space(4) },
  gridRow: { flexDirection: 'row', gap: space(4) },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowBody: { flex: 1, gap: 6 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: space(2), height: 136, paddingBottom: 16 },
  barTrack: { flex: 1, height: 120, justifyContent: 'flex-end' },
}));
