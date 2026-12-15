import Ionicons from '@expo/vector-icons/Ionicons';
import type { Movement } from '@bt/shared';
import { format, parseISO } from 'date-fns';
import { enIN } from 'date-fns/locale';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { money, paymentLabel } from '@/lib/format';
import { fonts, radius, space } from '@/theme';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

const TITLES: Record<Movement['type'], string> = {
  sale: 'Sale',
  restock: 'Restock',
  adjustment: 'Count corrected',
  clear: 'Leftover cleared',
};

/** Every detail we have about one movement, as label/value rows. */
function details(m: Movement, currency?: string): [string, string][] {
  const rows: [string, string][] = [['Date & time', format(parseISO(m.createdAt), 'EEE, d MMM yyyy, h:mm aaa', { locale: enIN })]];
  if (m.type === 'sale') {
    const sold = -m.quantity;
    const price = m.unitPrice ?? 0;
    rows.push(['Quantity sold', String(sold)], ['Price each', money(price, currency)], ['Amount', money(sold * price, currency)]);
    if (m.bill) {
      rows.push(['Bill', `#${m.bill.number}`], ['Payment', paymentLabel(m.bill)], ['Bill total', money(m.bill.paidCash + m.bill.paidUpi, currency)]);
      if (m.bill.paidCash > 0 && m.bill.paidUpi > 0) {
        rows.push(['Paid in cash', money(m.bill.paidCash, currency)], ['Paid by UPI', money(m.bill.paidUpi, currency)]);
      }
    }
  } else if (m.type === 'restock') {
    rows.push(['Added', `+${m.quantity}`]);
  } else if (m.type === 'clear') {
    rows.push(['Cleared at session end', String(m.quantity)]);
  } else {
    rows.push(['Change', `${m.quantity > 0 ? '+' : ''}${m.quantity}`]);
  }
  rows.push(['Stock after', `${m.stockAfter} left`]);
  return rows;
}

type Props = {
  movement: Movement | null;
  currency?: string;
  onClose: () => void;
  /** Off on the item's own page, where "View item" would open the same page again. */
  showItemLink?: boolean;
};

/** Bottom sheet with the full details of a tapped activity row. */
export function MovementSheet({ movement, currency, onClose, showItemLink = true }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!movement} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      {/* May grow to the full screen (below the status bar); the ✕ button always closes it. */}
      <View style={[styles.backdrop, { paddingTop: insets.top + space(2) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close details" />
        {movement ? (
          <View style={[styles.sheet, { paddingBottom: insets.bottom + space(5) }]}>
            <View style={styles.header}>
              <View style={styles.handle} />
              <View style={styles.top}>
                {movement.item.imageUrl ? (
                  <Image source={movement.item.imageUrl} style={styles.thumb} contentFit="cover" />
                ) : (
                  <View style={[styles.thumb, styles.noImage]}>
                    <Ionicons name="image-outline" size={24} color={colors.caramel} />
                  </View>
                )}
                <View style={styles.topText}>
                  <Text variant="label" color={colors.caramel}>
                    {TITLES[movement.type].toUpperCase()}
                  </Text>
                  <Text variant="title">{movement.item.name}</Text>
                </View>
                <IconButton icon="close" label="Close details" onPress={onClose} size={40} />
              </View>
            </View>

            {/* Long details (a split payment adds rows) scroll inside the sheet instead of covering the screen. */}
            <ScrollView style={styles.scroll} contentContainerStyle={styles.card} showsVerticalScrollIndicator={false}>
              {details(movement, currency).map(([label, value], i) => (
                <View key={label} style={[styles.row, i > 0 && styles.divider]}>
                  <Text color={colors.textMuted}>{label}</Text>
                  <Text style={styles.value}>{value}</Text>
                </View>
              ))}
            </ScrollView>

            {showItemLink ? (
              <Button
                title="View item"
                variant="secondary"
                icon="arrow-forward"
                onPress={() => {
                  onClose();
                  router.push({ pathname: '/item/[id]', params: { id: movement.item.id } });
                }}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: `${colors.espresso}73` },
  sheet: {
    flexShrink: 1,
    gap: space(4),
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space(5),
    paddingTop: space(3),
  },
  header: { gap: space(3) },
  // ScrollView grows by default; this makes it fit its rows and shrink only when space runs out.
  scroll: { flexGrow: 0, flexShrink: 1, borderRadius: radius.lg },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border },
  top: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  thumb: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.muted },
  noImage: { alignItems: 'center', justifyContent: 'center' },
  topText: { flex: 1, gap: 2 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: space(4) },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space(3), paddingVertical: space(3) },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  value: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semibold, color: colors.text },
}));
