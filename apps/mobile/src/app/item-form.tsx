import { itemInputSchema } from '@bt/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Button } from '@/components/Button';
import { CategoryChip } from '@/components/CategoryChip';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { ImageField } from '@/components/ImageField';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { FormField } from '@/components/TextField';
import { ApiError, errorMessage } from '@/lib/api';
import { parsePrice } from '@/lib/format';
import { useCategories, useItems, useSaveItem } from '@/lib/queries';
import { space } from '@/theme';
import { useColors } from '@/lib/theme';

// Text inputs hold strings; they become numbers on submit, and the API re-validates with itemInputSchema.
const wholeNumber = z.string().trim().regex(/^\d{1,6}$/, 'Enter a whole number');
const formSchema = z.object({
  categoryId: z.string().min(1, 'Choose a category'),
  name: itemInputSchema.shape.name,
  price: z.string().refine((s) => parsePrice(s) !== null, 'Enter a price, e.g. 250'),
  stock: wholeNumber,
  lowStockThreshold: wholeNumber,
});
type Values = z.infer<typeof formSchema>;

/** Create an item (optionally inside `categoryId`), or edit one when `id` is given. */
export default function ItemForm() {
  const colors = useColors();
  const { id, categoryId } = useLocalSearchParams<{ id?: string; categoryId?: string }>();
  const categories = useCategories();
  const items = useItems();
  const save = useSaveItem();
  const existing = id ? items.data?.find((i) => i.id === id) : undefined;
  const [imageUri, setImageUri] = useState<string | null>(existing?.imageUrl ?? null);

  const { control, handleSubmit, setError, formState } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      categoryId: existing?.categoryId ?? categoryId ?? categories.data?.[0]?.id ?? '',
      name: existing?.name ?? '',
      price: existing ? String(existing.price) : '',
      stock: existing ? String(existing.stock) : '',
      lowStockThreshold: String(existing?.lowStockThreshold ?? 5),
    },
  });

  if (categories.data && categories.data.length === 0) {
    return (
      <Screen>
        <Header leading="close" />
        <EmptyState
          icon="albums-outline"
          title="Create a category first"
          message="Items live inside categories, like Cheesecakes or Brownies."
          actionLabel="Create a category"
          onAction={() => router.replace('/category-form')}
        />
      </Screen>
    );
  }

  const submit = handleSubmit(async (v) => {
    const base = {
      categoryId: v.categoryId,
      name: v.name,
      price: parsePrice(v.price)!,
      lowStockThreshold: Number(v.lowStockThreshold),
    };
    try {
      const { photoError } = await save.mutateAsync({
        id,
        input: id ? base : { ...base, stock: Number(v.stock) },
        imageUri,
      });
      if (photoError) Alert.alert('Saved without the photo', photoError);
      router.back();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'duplicate_name') setError('name', { message: 'This category already has an item with this name' });
      else if (error instanceof ApiError && error.code === 'limit_reached') setError('categoryId', { message: error.message });
      else setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <Screen scroll footer={<Button title={id ? 'Save changes' : 'Add item'} onPress={submit} loading={formState.isSubmitting} />}>
      <Header leading="close" title={id ? 'Edit item' : 'New item'} />
      <ImageField uri={imageUri} onChange={setImageUri} size={200} label="Add a product photo" />

      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState }) => (
          <View style={styles.field}>
            <Text variant="label">Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {(categories.data ?? []).map((c) => (
                <CategoryChip key={c.id} label={c.name} imageUrl={c.imageUrl} selected={field.value === c.id} onPress={() => field.onChange(c.id)} />
              ))}
            </ScrollView>
            {fieldState.error ? (
              <Text variant="caption" color={colors.danger}>
                {fieldState.error.message}
              </Text>
            ) : null}
          </View>
        )}
      />

      <FormField control={control} name="name" label="Item name" placeholder="e.g. Biscoff Cheesecake" autoCapitalize="words" />
      <FormField control={control} name="price" label="Selling price (₹)" icon="pricetag-outline" placeholder="250" keyboardType="decimal-pad" />
      {id ? (
        <Text variant="caption">To add stock, use Add stock on the item page.</Text>
      ) : (
        <FormField control={control} name="stock" label="How many do you have now?" icon="cube-outline" placeholder="0" keyboardType="number-pad" />
      )}
      <FormField
        control={control}
        name="lowStockThreshold"
        label="Warn me when stock is at or below"
        icon="alert-circle-outline"
        keyboardType="number-pad"
      />
      {formState.errors.root ? <Text color={colors.danger}>{formState.errors.root.message}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  chips: { gap: space(2) },
});
