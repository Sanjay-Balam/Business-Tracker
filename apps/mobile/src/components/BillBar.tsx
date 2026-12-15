import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useBill } from '@/lib/cart';
import { money } from '@/lib/format';
import { useMe } from '@/lib/queries';
import { fonts, radius, space } from '@/theme';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

/** "🧾 3 items · ₹480 ›", opens the bill. Shown only while the bill has items. */
export function BillBar({ style }: { style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const colors = useColors();
  const bill = useBill();
  const me = useMe();
  if (!bill.units) return null;

  const summary = `${bill.units} ${bill.units === 1 ? 'item' : 'items'} · ${money(bill.total, me.data?.currency)}`;
  return (
    <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(150)} style={style}>
      <Pressable
        onPress={() => router.push('/checkout')}
        accessibilityRole="button"
        accessibilityLabel={`View bill, ${summary}`}
        style={({ pressed }) => [styles.bar, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          <Ionicons name="receipt-outline" size={16} color={colors.onSecondary} />
        </View>
        <Text style={styles.summary} numberOfLines={1}>
          {summary}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textOnDark} />
      </Pressable>
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  bar: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    minHeight: 44,
    paddingLeft: space(1.5),
    paddingRight: space(2.5),
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  pressed: { backgroundColor: colors.primaryPressed },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.caramel,
  },
  summary: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textOnDark },
}));
