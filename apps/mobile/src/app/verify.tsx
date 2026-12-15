import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { z } from 'zod';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { OtpInput } from '@/components/OtpInput';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { FormField } from '@/components/TextField';
import { authErrorMessage, uploadSignUpLogo, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fonts, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

// Supabase's default email code length; keep "Email OTP Length" at 6 in the dashboard.
const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

const passwordSchema = z
  .object({
    password: z.string().min(8, 'At least 8 characters').max(72, 'At most 72 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

type VerifyParams = { email: string; type: 'signup' | 'recovery'; logoUri?: string };

/** Enter the emailed code. type=signup confirms a new account; type=recovery resets the password. */
export default function Verify() {
  const params = useLocalSearchParams<VerifyParams>();
  // Opened without an email (a bare link, or a stale screen restored by the router): there is no code to check.
  if (!params.email) return <Redirect href="/welcome" />;
  return <VerifyForm {...params} />;
}

function VerifyForm({ email, type, logoUri }: VerifyParams) {
  const styles = useStyles();
  const colors = useColors();
  const { setHold } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<'code' | 'password'>('code');
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (token: string) => {
    setBusy(true);
    setError(undefined);
    setHold(true); // stay here while the logo uploads or the new password is chosen
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token,
      type: type === 'recovery' ? 'recovery' : 'email',
    });
    if (verifyError) {
      setHold(false);
      setError(authErrorMessage(verifyError));
      setCode('');
      setBusy(false);
      return;
    }
    if (type === 'recovery') {
      setStep('password');
      setBusy(false);
      return;
    }
    await uploadSignUpLogo(logoUri || undefined);
    setHold(false);
  };

  useEffect(() => {
    if (code.length === CODE_LENGTH && !busy) void verify(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to a completed code
  }, [code]);

  const resend = async () => {
    setError(undefined);
    const { error: resendError } =
      type === 'recovery'
        ? await supabase.auth.resetPasswordForEmail(email)
        : await supabase.auth.resend({ type: 'signup', email });
    if (resendError) setError(authErrorMessage(resendError));
    else setWait(RESEND_SECONDS);
  };

  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const savePassword = form.handleSubmit(async ({ password }) => {
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      form.setError('root', { message: authErrorMessage(updateError) });
      return;
    }
    Alert.alert('Password updated', 'You are now signed in.');
    setHold(false);
  });

  if (step === 'password') {
    return (
      <Screen scroll footer={<Button title="Save password" onPress={savePassword} loading={form.formState.isSubmitting} />}>
        <Header leading="none" />
        <View style={styles.intro}>
          <Text variant="display">New password</Text>
          <Text color={colors.textMuted}>Choose a new password for {email}.</Text>
        </View>
        <View style={styles.form}>
          <FormField control={form.control} name="password" label="New password" icon="lock-closed-outline" secure hint="At least 8 characters" autoComplete="new-password" textContentType="newPassword" />
          <FormField control={form.control} name="confirmPassword" label="Confirm password" icon="lock-closed-outline" secure autoComplete="new-password" textContentType="newPassword" onSubmitEditing={() => void savePassword()} />
          {form.formState.errors.root ? <Text color={colors.danger}>{form.formState.errors.root.message}</Text> : null}
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Header />
      <View style={styles.intro}>
        <Text variant="display">Check your email</Text>
        <Text color={colors.textMuted}>
          Enter the {CODE_LENGTH}-digit code we sent to <Text style={styles.strong}>{email}</Text>
        </Text>
      </View>

      <OtpInput value={code} onChange={setCode} length={CODE_LENGTH} error={!!error} />
      {busy ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? (
        <Text color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <View style={styles.resend}>
        {wait > 0 ? (
          <Text variant="label">Resend code in {wait}s</Text>
        ) : (
          <Pressable onPress={resend} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.link}>Resend code</Text>
          </Pressable>
        )}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  intro: { gap: space(2) },
  form: { gap: space(4) },
  strong: { fontFamily: fonts.semibold, color: colors.text },
  resend: { alignItems: 'center' },
  link: { fontFamily: fonts.semibold, color: colors.primary },
}));
