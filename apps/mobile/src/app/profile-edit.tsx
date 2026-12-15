import { businessProfileSchema, type BusinessProfileInput } from '@bt/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { ImageField } from '@/components/ImageField';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { FormField } from '@/components/TextField';
import { errorMessage } from '@/lib/api';
import { useMe, useUpdateProfile } from '@/lib/queries';
import { space } from '@/theme';
import { useColors } from '@/lib/theme';

export default function ProfileEdit() {
  const colors = useColors();
  const me = useMe();
  const update = useUpdateProfile();
  const [logoUri, setLogoUri] = useState<string | null>(me.data?.logoUrl ?? null);
  const { control, handleSubmit, setError, formState } = useForm<BusinessProfileInput>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues: { name: me.data?.name ?? '', phone: me.data?.phone ?? '', foodLicense: me.data?.foodLicense ?? '' },
  });

  const submit = handleSubmit(async (input) => {
    try {
      const { photoError } = await update.mutateAsync({ input, logoUri });
      if (photoError) Alert.alert('Saved without the logo', photoError);
      router.back();
    } catch (error) {
      setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <Screen scroll footer={<Button title="Save changes" onPress={submit} loading={formState.isSubmitting} />}>
      <Header leading="close" title="Business details" />
      <View style={styles.logo}>
        <ImageField uri={logoUri} onChange={setLogoUri} shape="circle" size={120} label="Add logo" />
      </View>
      <FormField control={control} name="name" label="Business name" icon="storefront-outline" autoCapitalize="words" />
      <FormField control={control} name="phone" label="Phone" icon="call-outline" keyboardType="phone-pad" />
      <FormField
        control={control}
        name="foodLicense"
        label="Food licence number"
        icon="document-text-outline"
        placeholder="Optional, printed on receipts"
        autoCapitalize="characters"
      />
      <View style={styles.email}>
        <Text variant="label">Sign-in email</Text>
        <Text>{me.data?.email}</Text>
      </View>
      {formState.errors.root ? <Text color={colors.danger}>{formState.errors.root.message}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center' },
  email: { gap: space(1) },
});
