import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type DateRange, formatSpan, PRESETS, presetRange } from '@/lib/date-range';
import { fonts, radius, space } from '@/theme';
import { RangeCalendar } from './RangeCalendar';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

type Props = { value: DateRange; onChange: (range: DateRange) => void };

/** Quick date presets plus a "Custom" chip that opens a calendar sheet. */
export function RangeFilter({ value, onChange }: Props) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const custom = value.preset === 'custom';

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
        {PRESETS.map((p) => (
          <Chip key={p.id} label={p.label} active={value.preset === p.id} onPress={() => onChange(presetRange(p.id))} />
        ))}
        <Chip icon="calendar-outline" label={custom ? formatSpan(value.from, value.to) : 'Custom'} active={custom} onPress={() => setOpen(true)} />
      </ScrollView>

      <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close calendar" />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + space(5) }]}>
            <View style={styles.handle} />
            <Text variant="title" style={styles.title}>
              Pick dates
            </Text>
            <RangeCalendar
              initial={value}
              onCancel={() => setOpen(false)}
              onApply={(from, to) => {
                onChange({ preset: 'custom', from, to });
                setOpen(false);
              }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

function Chip({ label, active, icon, onPress }: { label: string; active: boolean; icon?: 'calendar-outline'; onPress: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.8 }]}
    >
      {icon && <Ionicons name={icon} size={16} color={active ? colors.onPrimary : colors.primary} />}
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  // Bleed to the screen edges so chips scroll under the list padding instead of being cut off.
  scroll: { marginHorizontal: -space(5) },
  row: { gap: space(2), paddingHorizontal: space(5) },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: space(4),
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  chipTextActive: { color: colors.onPrimary, fontFamily: fonts.semibold },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: `${colors.espresso}73` },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space(5),
    paddingTop: space(3),
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: space(3) },
  title: { marginBottom: space(3) },
}));
