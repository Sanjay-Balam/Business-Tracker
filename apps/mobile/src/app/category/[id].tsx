import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BillBar } from '@/components/BillBar';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { ItemGrid } from '@/components/ItemGrid';
import { Bone, Busy, ItemGridSkeleton } from '@/components/Skeleton';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import { useCategories, useDeleteCategory, useItems, useMe, useRefresh } from '@/lib/queries';
import { radius, space } from '@/theme';
import { makeStyles } from '@/lib/theme';

export default function CategoryDetail() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const categories = useCategories();
  const items = useItems();
  const remove = useDeleteCategory();
  const refresh = useRefresh(categories, items);
  const insets = useSafeAreaInsets();

  if (categories.isPending || items.isPending) {
    return (
      <SafeAreaView style={styles.fill} edges={['top']}>
        <View style={[styles.pad, styles.header]}>
          <Header />
          <Busy style={styles.header}>
            <Bone height={180} radius={radius.xl} />
            <View style={styles.titleText}>
              <Bone width="60%" height={30} />
              <Bone width={90} height={12} />
            </View>
            <ItemGridSkeleton rows={1} />
          </Busy>
        </View>
      </SafeAreaView>
    );
  }

  const category = categories.data?.find((c) => c.id === id);
  if (!category) {
    return (
      <SafeAreaView style={styles.fill}>
        <View style={styles.pad}>
          <Header />
        </View>
        <EmptyState icon="albums-outline" title="Category not found" message="It may have been deleted." />
      </SafeAreaView>
    );
  }

  const inCategory = (items.data ?? []).filter((i) => i.categoryId === id);
  const max = me.data?.limits.maxItemsPerCategory ?? 50;
  const atCap = inCategory.length >= max;

  const addItem = () =>
    atCap
      ? Alert.alert('Category is full', `A category can hold up to ${max} items. Delete one or use another category.`)
      : router.push({ pathname: '/item-form', params: { categoryId: id } });

  const confirmDelete = () =>
    Alert.alert(
      `Delete ${category.name}?`,
      `Its ${inCategory.length} items will be removed from your menu. Past sales stay in your activity history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await remove.mutateAsync(category.id);
              router.back();
            } catch (error) {
              Alert.alert("Couldn't delete", errorMessage(error));
            }
          },
        },
      ],
    );

  const header = (
    <View style={styles.header}>
      <Header
        right={
          <>
            <IconButton
              icon="create-outline"
              label="Edit category"
              onPress={() => router.push({ pathname: '/category-form', params: { id: category.id } })}
            />
            <IconButton icon="trash-outline" label="Delete category" onPress={confirmDelete} />
          </>
        }
      />
      {category.imageUrl ? <Image source={category.imageUrl} style={styles.cover} contentFit="cover" transition={150} /> : null}
      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <Text variant="display" numberOfLines={2}>
            {category.name}
          </Text>
          <Text variant="label">
            {inCategory.length} of {max} items
          </Text>
        </View>
      </View>
      {inCategory.length ? <Button title="Add item" icon="add" variant="secondary" onPress={addItem} /> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.fill} edges={['top']}>
      <ItemGrid
        items={inCategory}
        currency={me.data?.currency}
        header={header}
        empty={
          <EmptyState
            icon="ice-cream-outline"
            title="No items yet"
            message={`Add what you sell in ${category.name}, with its price and stock.`}
            actionLabel="Add item"
            onAction={addItem}
          />
        }
        refreshing={refresh.refreshing}
        onRefresh={refresh.onRefresh}
      />
      <BillBar style={[styles.bill, { paddingBottom: insets.bottom + space(3) }]} />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  pad: { padding: space(5) },
  header: { gap: space(4), marginBottom: space(1) },
  cover: { width: '100%', height: 180, borderRadius: radius.xl, backgroundColor: colors.muted },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end' },
  titleText: { flex: 1, gap: space(1) },
  bill: { paddingHorizontal: space(5), paddingTop: space(2) },
}));
