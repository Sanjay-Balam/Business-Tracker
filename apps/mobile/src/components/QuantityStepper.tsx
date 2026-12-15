import { TextInput, View } from 'react-native';
import { fonts, radius } from '@/theme';
import { IconButton } from './IconButton';
import { makeStyles, useColors } from '@/lib/theme';

type Props = { value: number; onChange: (value: number) => void; min?: number; max?: number; label: string };

/**
 * − [number] + ; the number is a field that can be typed into, never above max.
 * While the field is cleared to type a new number, onChange gets 0 even if min is higher: the caller disables submit.
 */
export function QuantityStepper({ value, onChange, min = 0, max = 100_000, label }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <View style={styles.row}>
      <IconButton icon="remove" label={`Decrease ${label}`} size={52} onPress={() => onChange(clamp(value - 1))} disabled={value <= min} />
      <TextInput
        value={value < min ? '' : String(value)}
        onChangeText={(text) => onChange(Math.min(max, Number(text.replace(/\D/g, '')) || 0))}
        keyboardType="number-pad"
        maxLength={String(max).length}
        placeholder={String(min)}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={`${label}, up to ${max}`}
        selectTextOnFocus
        style={styles.input}
      />
      <IconButton icon="add" label={`Increase ${label}`} size={52} variant="primary" onPress={() => onChange(clamp(value + 1))} disabled={value >= max} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  input: {
    minWidth: 110,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    textAlign: 'center',
    fontFamily: fonts.display,
    fontSize: 40,
    color: colors.text,
  },
}));
