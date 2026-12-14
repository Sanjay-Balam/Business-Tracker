import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useBill } from '@/lib/cart';
import { money } from '@/lib/format';
import { useMe } from '@/lib/queries';
import { colors, fonts, radius, space } from '@/theme';
import { Text } from './Text';

/** "3 items · ₹480 · View bill". Shown only while the bill has items. */
export function BillBar({ style }: { style?: StyleProp<ViewStyle> }) {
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
          <Ionicons name="receipt-outline" size={20} color={colors.espresso} />
        </View>
        <Text style={styles.summary} numberOfLines={1}>
          {summary}
        </Text>
        <Text style={styles.action}>View bill</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textOnDark} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    minHeight: 56,
    paddingLeft: space(2),
    paddingRight: space(4),
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  pressed: { backgroundColor: colors.primaryPressed },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.caramel,
  },
  summary: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.textOnDark },
  action: { fontFamily: fonts.bold, fontSize: 14, color: colors.textOnDark },
});
