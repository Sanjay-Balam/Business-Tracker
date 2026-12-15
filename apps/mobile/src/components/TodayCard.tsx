import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';
import { money } from '@/lib/format';
import { makeStyles, useColors } from '@/lib/theme';
import { fonts, radius, space } from '@/theme';
import { Bone } from './Skeleton';
import { Text } from './Text';

type Props = { revenue: number; units: number; currency?: string; loading?: boolean; onPress?: () => void };

/** Home's dark "Today's sales" card (also shown in the App colors preview). */
export function TodayCard({ revenue, units, currency, loading, onPress }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`Today's sales ${money(revenue, currency)}, ${units} items sold.${onPress ? ' Open activity.' : ''}`}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
    >
      <View style={styles.text}>
        <Text variant="label" color={colors.caramel}>
          Today's sales
        </Text>
        {loading ? (
          <View style={styles.lines}>
            <Bone width={140} height={34} style={styles.bone} />
            <Bone width={90} height={12} style={styles.bone} />
          </View>
        ) : (
          <>
            <Text style={styles.amount}>{money(revenue, currency)}</Text>
            <Text variant="caption" color={colors.textOnDark}>
              {units} {units === 1 ? 'item' : 'items'} sold
            </Text>
          </>
        )}
      </View>
      <View style={styles.icon}>
        <Ionicons name="trending-up" size={24} color={colors.onSecondary} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { flexDirection: 'row', alignItems: 'center', padding: space(5), borderRadius: radius.xl, backgroundColor: colors.espresso },
  text: { flex: 1, gap: 2 },
  lines: { gap: space(2) },
  bone: { backgroundColor: 'rgba(255, 255, 255, 0.14)' },
  amount: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: colors.textOnDark },
  icon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.caramel, alignItems: 'center', justifyContent: 'center' },
}));
