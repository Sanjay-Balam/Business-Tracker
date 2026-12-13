import { StyleSheet, TextInput, View } from 'react-native';
import { colors, fonts } from '@/theme';
import { IconButton } from './IconButton';

type Props = { value: number; onChange: (value: number) => void; min?: number; max?: number; label: string };

/** − [number] + ; the number can also be typed. */
export function QuantityStepper({ value, onChange, min = 0, max = 100_000, label }: Props) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <View style={styles.row}>
      <IconButton icon="remove" label={`Decrease ${label}`} size={52} onPress={() => onChange(clamp(value - 1))} disabled={value <= min} />
      <TextInput
        value={String(value)}
        onChangeText={(text) => onChange(clamp(Number(text.replace(/\D/g, '')) || 0))}
        keyboardType="number-pad"
        accessibilityLabel={label}
        selectTextOnFocus
        style={styles.input}
      />
      <IconButton icon="add" label={`Increase ${label}`} size={52} variant="primary" onPress={() => onChange(clamp(value + 1))} disabled={value >= max} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  input: { minWidth: 90, textAlign: 'center', fontFamily: fonts.display, fontSize: 40, color: colors.text, padding: 0 },
});
