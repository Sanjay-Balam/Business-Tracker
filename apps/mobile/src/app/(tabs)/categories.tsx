import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { LoadError } from '@/components/LoadError';
import { Bone, Busy } from '@/components/Skeleton';
import { Text } from '@/components/Text';
import { stockLevel } from '@/lib/format';
import { useCategories, useItems, useMe, useRefresh } from '@/lib/queries';
import { fonts, radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

export default function Categories() {
  const styles = useStyles();
  const colors = useColors();
  const me = useMe();
  const categories = useCategories();
  const items = useItems();
  const refresh = useRefresh(me, categories, items);

  if (categories.isPending || me.isPending) {
    return (
      <SafeAreaView style={styles.fill} edges={['top']}>
        <Busy style={styles.content}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text variant="display" style={styles.title}>
                Categories
              </Text>
              <Bone width={44} height={44} radius={22} />
            </View>
            <View style={styles.usage}>
              <Bone height={8} radius={radius.pill} />
              <Bone width={90} height={12} />
            </View>
          </View>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.row}>
              <Bone width={64} height={64} radius={radius.md} />
              <View style={styles.rowBody}>
                <Bone width="55%" height={18} />
                <Bone width="30%" height={12} />
              </View>
            </View>
          ))}
        </Busy>
      </SafeAreaView>
    );
  }
  if (categories.isError || me.isError) {
    return (
      <SafeAreaView style={styles.fill}>
        <LoadError error={categories.error ?? me.error} onRetry={refresh.onRefresh} />
      </SafeAreaView>
    );
  }

  const max = me.data.limits.maxCategories;
  const used = categories.data.length;
  const atCap = used >= max;

  const add = () =>
    atCap
      ? Alert.alert('Category limit reached', `You can have up to ${max} categories. Delete one you no longer use to add another.`)
      : router.push('/category-form');

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text variant="display" style={styles.title}>
          Categories
        </Text>
        <IconButton icon="add" label="Add category" variant="primary" onPress={add} />
      </View>
      <View style={styles.usage} accessibilityLabel={`${used} of ${max} categories used`}>
        <View style={styles.usageTrack}>
          <View style={[styles.usageFill, { width: `${Math.min(100, (used / max) * 100)}%` }, atCap && { backgroundColor: colors.warning }]} />
        </View>
        <Text variant="label">
          {used} of {max} used
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.fill} edges={['top']}>
      <FlatList
        data={categories.data}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon="albums-outline"
            title="No categories yet"
            message="Group what you sell, for example Cheesecakes, Brownies or Cupcakes."
            actionLabel="Create a category"
            onAction={add}
          />
        }
        renderItem={({ item: c }) => {
          const inCategory = (items.data ?? []).filter((i) => i.categoryId === c.id);
          const low = inCategory.filter((i) => stockLevel(i) !== 'ok').length;
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${c.name}, ${inCategory.length} items`}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
            >
              {c.imageUrl ? (
                <Image source={c.imageUrl} style={styles.thumb} contentFit="cover" />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty]}>
                  <Ionicons name="image-outline" size={24} color={colors.caramel} />
                </View>
              )}
              <View style={styles.rowBody}>
                <Text style={styles.name} numberOfLines={1}>
                  {c.name}
                </Text>
                <Text variant="label">
                  {inCategory.length} {inCategory.length === 1 ? 'item' : 'items'}
                  {low ? (
                    <Text variant="label" color={colors.warning}>
                      {'  ·  '}
                      {low} need restock
                    </Text>
                  ) : null}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          );
        }}
        refreshControl={<RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} tintColor={colors.primary} />}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space(5), gap: space(3), paddingBottom: space(10) },
  header: { gap: space(3), marginBottom: space(2) },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  usage: { gap: space(2) },
  usageTrack: { height: 8, borderRadius: radius.pill, backgroundColor: colors.muted, overflow: 'hidden' },
  usageFill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(4),
    padding: space(3),
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    ...shadow,
  },
  thumb: { width: 64, height: 64, borderRadius: radius.md },
  thumbEmpty: { backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, gap: 4 },
  name: { fontFamily: fonts.displaySemi, fontSize: 18, color: colors.text },
}));
