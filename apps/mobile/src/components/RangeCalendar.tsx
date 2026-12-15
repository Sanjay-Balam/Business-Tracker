import Ionicons from '@expo/vector-icons/Ionicons';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isFirstDayOfMonth,
  isLastDayOfMonth,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { enIN } from 'date-fns/locale';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { formatSpan } from '@/lib/date-range';
import { fonts, space } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CELL = 44;

type Props = {
  initial: { from: Date; to: Date };
  onApply: (from: Date, to: Date) => void;
  onCancel: () => void;
};

/** Month calendar for picking a start and an end day. Days after today cannot be picked. */
export function RangeCalendar({ initial, onApply, onCancel }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(() => startOfMonth(initial.to));
  const [start, setStart] = useState<Date | null>(initial.from);
  const [end, setEnd] = useState<Date | null>(initial.to);

  // First tap (or a tap before the start) begins a new range; the next tap ends it.
  const pick = (d: Date) => {
    if (!start || end || isBefore(d, start)) {
      setStart(d);
      setEnd(null);
    } else setEnd(d);
  };

  // Whole weeks (Monday first) covering the month; days of the next or previous month render as blanks.
  const weekStart = { weekStartsOn: 1 } as const;
  const cells = eachDayOfInterval({ start: startOfWeek(month, weekStart), end: endOfWeek(endOfMonth(month), weekStart) });
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const atCurrentMonth = isSameMonth(month, today);

  const ranged = !!start && !!end && isAfter(end, start);
  const summary = start ? (end ? formatSpan(start, end) : `${formatSpan(start, start)} – pick an end date`) : 'Pick a start date';

  return (
    <View style={styles.wrap}>
      <View style={styles.monthRow}>
        <Pressable onPress={() => setMonth(subMonths(month, 1))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month" style={styles.nav}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text variant="heading">{format(month, 'MMMM yyyy', { locale: enIN })}</Text>
        <Pressable
          onPress={() => setMonth(addMonths(month, 1))}
          disabled={atCurrentMonth}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={{ disabled: atCurrentMonth }}
          style={[styles.nav, atCurrentMonth && styles.disabled]}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.week}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={styles.weekday}>
            {w.slice(0, 2)}
          </Text>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={styles.week}>
          {week.map((d, di) => {
            if (!isSameMonth(d, month)) return <View key={di} style={styles.cell} />;
            const isStart = !!start && isSameDay(d, start);
            const isEnd = !!end && isSameDay(d, end);
            const inside = ranged && isAfter(d, start!) && isBefore(d, end!);
            const future = isAfter(d, today);
            const selected = isStart || isEnd;
            return (
              <Pressable
                key={di}
                onPress={() => pick(d)}
                disabled={future}
                accessibilityRole="button"
                accessibilityLabel={format(d, 'EEEE d MMMM', { locale: enIN })}
                accessibilityState={{ disabled: future, selected }}
                style={styles.cell}
              >
                {/* The shaded pill joins the start and end circles; it is rounded where a week row starts or ends. */}
                {(inside || (ranged && (isStart || isEnd))) && (
                  <View
                    style={[
                      styles.strip,
                      isStart && { left: '50%' },
                      isEnd && { right: '50%' },
                      (di === 0 || isFirstDayOfMonth(d)) && styles.stripLeft,
                      (di === 6 || isLastDayOfMonth(d)) && styles.stripRight,
                    ]}
                  />
                )}
                {/* collapsable={false}: otherwise Android drops the rounded corners when a plain day becomes selected. */}
                <View
                  collapsable={false}
                  style={[styles.day, selected && styles.daySelected, !selected && isSameDay(d, today) && styles.dayToday]}
                >
                  <Text style={[styles.dayText, selected && styles.dayTextSelected, future && styles.dayTextFuture]}>{format(d, 'd')}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <Text variant="label" style={styles.summary}>
        {summary}
      </Text>
      <View style={styles.actions}>
        <Button title="Cancel" variant="secondary" onPress={onCancel} style={styles.action} />
        <Button title="Apply" disabled={!start} onPress={() => start && onApply(start, end ?? start)} style={styles.action} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: space(2) },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space(2) },
  nav: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.muted },
  disabled: { opacity: 0.35 },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  cell: { flex: 1, height: CELL, alignItems: 'center', justifyContent: 'center' },
  strip: { position: 'absolute', left: 0, right: 0, top: 4, bottom: 4, backgroundColor: colors.muted },
  stripLeft: { borderTopLeftRadius: (CELL - 8) / 2, borderBottomLeftRadius: (CELL - 8) / 2 },
  stripRight: { borderTopRightRadius: (CELL - 8) / 2, borderBottomRightRadius: (CELL - 8) / 2 },
  day: { width: CELL - 6, height: CELL - 6, borderRadius: (CELL - 6) / 2, alignItems: 'center', justifyContent: 'center' },
  daySelected: { backgroundColor: colors.primary },
  dayToday: { borderWidth: 1.5, borderColor: colors.caramel },
  dayText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  dayTextSelected: { color: colors.onPrimary, fontFamily: fonts.bold },
  dayTextFuture: { color: colors.border },
  summary: { textAlign: 'center', marginTop: space(2) },
  actions: { flexDirection: 'row', gap: space(3), marginTop: space(2) },
  action: { flex: 1 },
}));
