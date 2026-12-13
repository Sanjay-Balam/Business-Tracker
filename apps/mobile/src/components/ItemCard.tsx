import Ionicons from '@expo/vector-icons/Ionicons';
import type { Item } from '@bt/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { money } from '@/lib/format';
import { colors, fonts, radius, shadow } from '@/theme';
import { IconButton } from './IconButton';
import { StockBadge } from './StockBadge';
import { Text } from './Text';

type Props = { item: Item; currency?: string; onPress: () => void; onSell: () => void };

/** Photo-on-top product card with a quick "sell one" button (reference designs 2 and 3). */
export function ItemCard({ item, currency, onPress, onSell }: Props) {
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
          <IconButton
            icon="remove"
            label={`Sell ${item.name}`}
            variant="primary"
            size={36}
            onPress={onSell}
            disabled={item.stock === 0}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  imageWrap: { aspectRatio: 1, backgroundColor: colors.muted },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 10, left: 10 },
  body: { padding: 12, gap: 8, flex: 1, justifyContent: 'space-between' },
  name: { fontFamily: fonts.displaySemi, fontSize: 16, lineHeight: 21, color: colors.text },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontFamily: fonts.semibold, fontSize: 15, color: colors.primary },
});
