import Ionicons from '@expo/vector-icons/Ionicons';
import type { Item } from '@bt/shared';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';
import { money } from '@/lib/format';
import { fonts, radius, shadow } from '@/theme';
import { IconButton } from './IconButton';
import { StockBadge } from './StockBadge';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

type Props = { item: Item; currency?: string; inBill: number; onPress: () => void; onAdd: () => void };

/** Photo-on-top product card with a quick "add one to the bill" button (reference designs 2 and 3). */
export function ItemCard({ item, currency, inBill, onPress, onAdd }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${money(item.price, currency)}, ${item.stock} in stock`}
      style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <View style={styles.imageWrap}>
        {item.imageUrl ? (
          <Image source={item.imageUrl} style={styles.image} contentFit="cover" transition={150} />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Ionicons name="image-outline" size={30} color={colors.caramel} />
          </View>
        )}
        <View style={styles.badge}>
          <StockBadge stock={item.stock} lowStockThreshold={item.lowStockThreshold} />
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.price}>{money(item.price, currency)}</Text>
          <View>
            <IconButton
              icon="add"
              label={inBill ? `Add another ${item.name} to the bill, ${inBill} in bill` : `Add ${item.name} to the bill`}
              variant="primary"
              size={36}
              onPress={onAdd}
              disabled={item.stock === 0}
            />
            {inBill ? (
              <View style={styles.count} pointerEvents="none">
                <Text style={styles.countText}>{inBill}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  imageWrap: { aspectRatio: 1, backgroundColor: colors.muted },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 10, left: 10 },
  body: { padding: 12, gap: 8, flex: 1, justifyContent: 'space-between' },
  name: { fontFamily: fonts.displaySemi, fontSize: 16, lineHeight: 21, color: colors.text },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontFamily: fonts.semibold, fontSize: 15, color: colors.primary },
  count: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.caramel,
    borderWidth: 2,
    borderColor: colors.card,
  },
  countText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 13, color: colors.onSecondary },
}));
