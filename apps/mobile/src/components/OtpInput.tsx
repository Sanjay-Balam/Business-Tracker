import { useRef, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { fonts, radius } from '@/theme';
import { Text } from './Text';
import { makeStyles } from '@/lib/theme';

type Props = { value: string; onChange: (code: string) => void; length?: number; error?: boolean };

/** Boxes for an email code; one hidden input underneath so paste and SMS/email autofill work. */
export function OtpInput({ value, onChange, length = 6, error }: Props) {
  const styles = useStyles();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => input.current?.focus()} accessibilityLabel={`${length}-digit code`} style={styles.row}>
      {Array.from({ length }, (_, i) => {
        const active = i === Math.min(value.length, length - 1);
        return (
          <View key={i} style={[styles.box, active && styles.active, error && styles.error]}>
            <Text style={styles.digit}>{value[i] ?? ''}</Text>
          </View>
        );
      })}
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        maxLength={length}
        style={styles.hidden}
      />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: {
    flex: 1,
    aspectRatio: 0.85,
    maxWidth: 56,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { borderColor: colors.primary },
  error: { borderColor: colors.danger },
  digit: { fontFamily: fonts.display, fontSize: 26, color: colors.text },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
}));
