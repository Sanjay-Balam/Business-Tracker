import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { FormField } from '@/components/TextField';
import { authErrorMessage } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';
import { useColors } from '@/lib/theme';

const schema = z.object({ email: z.email('Enter a valid email') });

export default function ForgotPassword() {
  const colors = useColors();
  const { control, handleSubmit, setError, formState } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const submit = handleSubmit(async ({ email }) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      setError('root', { message: authErrorMessage(error) });
      return;
    }
    router.replace({ pathname: '/verify', params: { email: email.trim(), type: 'recovery' } });
  });

  return (
    <Screen scroll footer={<Button title="Send code" onPress={submit} loading={formState.isSubmitting} />}>
      <Header />
      <View style={styles.intro}>
        <Text variant="display">Reset password</Text>
        <Text color={colors.textMuted}>Enter your account email and we'll send you a code to set a new password.</Text>
      </View>
      <FormField
        control={control}
        name="email"
        label="Email"
        icon="mail-outline"
        placeholder="you@business.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        onSubmitEditing={() => void submit()}
      />
      {formState.errors.root ? <Text color={colors.danger}>{formState.errors.root.message}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ intro: { gap: space(2) } });
