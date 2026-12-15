import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { z } from 'zod';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { FormField } from '@/components/TextField';
import { authErrorMessage } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fonts, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

const schema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
});
type Values = z.infer<typeof schema>;

export default function SignIn() {
  const styles = useStyles();
  const colors = useColors();
  const { control, handleSubmit, setError, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (!error) return; // the auth guard moves to the app
    if (error.code === 'email_not_confirmed') {
      await supabase.auth.resend({ type: 'signup', email });
      router.push({ pathname: '/verify', params: { email, type: 'signup' } });
      return;
    }
    setError('root', { message: authErrorMessage(error) });
  });

  return (
    <Screen
      scroll
      footer={<Button title="Sign in" onPress={submit} loading={formState.isSubmitting} />}
    >
      <Header />
      <View style={styles.intro}>
        <Text variant="display">Welcome back</Text>
        <Text color={colors.textMuted}>Sign in to manage your stock and sales.</Text>
      </View>

      <View style={styles.form}>
        <FormField
          control={control}
          name="email"
          label="Email"
          icon="mail-outline"
          placeholder="you@business.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <FormField
          control={control}
          name="password"
          label="Password"
          icon="lock-closed-outline"
          secure
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={() => void submit()}
        />
        <Pressable onPress={() => router.push('/forgot-password')} accessibilityRole="link" hitSlop={8} style={styles.forgot}>
          <Text style={styles.link}>Forgot password?</Text>
        </Pressable>
        {formState.errors.root ? <Text color={colors.danger}>{formState.errors.root.message}</Text> : null}
      </View>

      <Pressable onPress={() => router.replace('/sign-up')} accessibilityRole="link" style={styles.switch}>
        <Text color={colors.textMuted}>
          New here? <Text style={styles.link}>Create an account</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  intro: { gap: space(2) },
  form: { gap: space(4) },
  forgot: { alignSelf: 'flex-end' },
  link: { fontFamily: fonts.semibold, color: colors.primary },
  switch: { alignItems: 'center', marginTop: 'auto' },
}));
