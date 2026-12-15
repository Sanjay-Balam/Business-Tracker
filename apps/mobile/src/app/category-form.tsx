import { categoryInputSchema, type CategoryInput } from '@bt/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from 'react-native';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { ImageField } from '@/components/ImageField';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { FormField } from '@/components/TextField';
import { ApiError, errorMessage } from '@/lib/api';
import { useCategories, useMe, useSaveCategory } from '@/lib/queries';
import { useColors } from '@/lib/theme';

/** Create a category, or edit one when `id` is given. */
export default function CategoryForm() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const me = useMe();
  const categories = useCategories();
  const save = useSaveCategory();
  const existing = id ? categories.data?.find((c) => c.id === id) : undefined;
  const [imageUri, setImageUri] = useState<string | null>(existing?.imageUrl ?? null);

  const { control, handleSubmit, setError, formState } = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: { name: existing?.name ?? '' },
  });

  const submit = handleSubmit(async (input) => {
    try {
      const { photoError } = await save.mutateAsync({ id, input, imageUri });
      if (photoError) Alert.alert('Saved without the photo', photoError);
      router.back();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'duplicate_name') setError('name', { message: error.message });
      else setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <Screen
      scroll
      footer={<Button title={id ? 'Save changes' : 'Create category'} onPress={submit} loading={formState.isSubmitting} />}
    >
      <Header leading="close" title={id ? 'Edit category' : 'New category'} />
      <ImageField uri={imageUri} onChange={setImageUri} size={190} label="Add a cover photo" />
      <FormField
        control={control}
        name="name"
        label="Category name"
        placeholder="e.g. Cheesecakes"
        autoCapitalize="words"
        autoFocus={!id}
        onSubmitEditing={() => void submit()}
      />
      {!id && me.data && categories.data ? (
        <Text variant="caption">
          You have used {categories.data.length} of {me.data.limits.maxCategories} categories.
        </Text>
      ) : null}
      {formState.errors.root ? <Text color={colors.danger}>{formState.errors.root.message}</Text> : null}
    </Screen>
  );
}
