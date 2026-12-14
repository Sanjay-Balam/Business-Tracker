import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';

type Props<T extends string | number> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
};

/** Pill-shaped choice of a few options, one selected (same look as the stock sheet's tabs). */
export function Segmented<T extends string | number>({ options, value, onChange, label }: Props<T>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.option, on && styles.optionOn]}
          >
            <Text style={[styles.text, on && styles.textOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.muted },
  option: { flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: radius.pill, alignItems: 'center' },
  optionOn: { backgroundColor: colors.card },
  text: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  textOn: { fontFamily: fonts.semibold, color: colors.text },
});
