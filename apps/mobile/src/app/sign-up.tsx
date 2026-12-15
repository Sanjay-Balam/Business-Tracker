import { signUpSchema, type SignUpInput } from '@bt/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { ImageField } from '@/components/ImageField';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { FormField } from '@/components/TextField';
import { authErrorMessage, uploadSignUpLogo, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fonts, radius, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

/** Two steps: (1) the business, (2) the owner's account. */
export default function SignUp() {
  const styles = useStyles();
  const colors = useColors();
  const { setHold } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const { control, handleSubmit, trigger, setError, formState } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', phone: '', email: '', password: '', confirmPassword: '' },
    mode: 'onTouched',
  });

  const next = async () => {
    if (await trigger(['name', 'phone'])) setStep(2);
  };

  const submit = handleSubmit(async ({ name, phone, email, password }) => {
    // If email confirmation is off, signUp signs in at once; stay here until the logo is uploaded.
    setHold(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { business_name: name, phone } },
    });
    if (error) {
      setHold(false);
      setError('root', { message: authErrorMessage(error) });
      return;
    }
    if (data.session) {
      await uploadSignUpLogo(logoUri ?? undefined);
      setHold(false);
      return;
    }
    setHold(false);
    router.push({ pathname: '/verify', params: { email: email.trim(), type: 'signup', logoUri: logoUri ?? '' } });
  });

  return (
    <Screen
      scroll
      footer={
        step === 1 ? (
          <Button title="Continue" onPress={next} />
        ) : (
          <Button title="Create account" onPress={submit} loading={formState.isSubmitting} />
        )
      }
    >
      <Header leading={step === 1 ? 'back' : 'none'} />
      <View style={styles.progress} accessibilityLabel={`Step ${step} of 2`}>
        <View style={[styles.bar, styles.barOn]} />
        <View style={[styles.bar, step === 2 && styles.barOn]} />
      </View>

      {step === 1 ? (
        <>
          <View style={styles.intro}>
            <Text variant="display">Your business</Text>
            <Text color={colors.textMuted}>This is how your business appears in the app.</Text>
          </View>
          <View style={styles.logo}>
            <ImageField uri={logoUri} onChange={setLogoUri} shape="circle" size={120} label="Add logo" />
            <Text variant="caption">Logo is optional, you can add it later.</Text>
          </View>
          <View style={styles.form}>
            <FormField control={control} name="name" label="Business name" icon="storefront-outline" placeholder="e.g. Sweet Crumbs Bakery" autoCapitalize="words" />
            <FormField control={control} name="phone" label="Phone" icon="call-outline" placeholder="+91 98765 43210" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
          </View>
        </>
      ) : (
        <>
          <View style={styles.intro}>
            <Text variant="display">Your account</Text>
            <Text color={colors.textMuted}>We'll email you a code to confirm it's you.</Text>
          </View>
          <View style={styles.form}>
            <FormField control={control} name="email" label="Email" icon="mail-outline" placeholder="you@business.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
            <FormField control={control} name="password" label="Password" icon="lock-closed-outline" secure hint="At least 8 characters" autoComplete="new-password" textContentType="newPassword" />
            <FormField control={control} name="confirmPassword" label="Confirm password" icon="lock-closed-outline" secure autoComplete="new-password" textContentType="newPassword" onSubmitEditing={() => void submit()} />
            {formState.errors.root ? <Text color={colors.danger}>{formState.errors.root.message}</Text> : null}
          </View>
          <Pressable onPress={() => setStep(1)} accessibilityRole="button" style={styles.back}>
            <Text style={styles.link}>Back to business details</Text>
          </Pressable>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  progress: { flexDirection: 'row', gap: space(2) },
  bar: { flex: 1, height: 5, borderRadius: radius.pill, backgroundColor: colors.muted },
  barOn: { backgroundColor: colors.primary },
  intro: { gap: space(2) },
  logo: { alignItems: 'center', gap: space(2) },
  form: { gap: space(4) },
  back: { alignItems: 'center' },
  link: { fontFamily: fonts.semibold, color: colors.primary },
}));
