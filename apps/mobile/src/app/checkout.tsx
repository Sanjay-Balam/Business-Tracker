import Ionicons from '@expo/vector-icons/Ionicons';
import type { Bill, PaymentMethod } from '@bt/shared';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { errorMessage } from '@/lib/api';
import { useBill } from '@/lib/cart';
import { money, parsePrice, paymentLabel } from '@/lib/format';
import { printReceipt, usePrinterSettings } from '@/lib/printer';
import { useCreateBill, useMe } from '@/lib/queries';
import { fonts, radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'partial', label: 'Partial' },
];

/** The bill: change quantities, choose how the customer paid, complete the sale (and print the receipt). */
export default function Checkout() {
  const styles = useStyles();
  const colors = useColors();
  const bill = useBill();
  const me = useMe();
  const printer = usePrinterSettings();
  const create = useCreateBill();
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [upiText, setUpiText] = useState('');
  // Set once the sale is saved; the screen then shows the receipt printing.
  const [saved, setSaved] = useState<Bill | null>(null);
  const [printState, setPrintState] = useState<{ printing: boolean; error?: string }>({ printing: false });

  const currency = me.data?.currency;
  const printing = !!me.data?.printReceipts;

  const print = async (done: Bill) => {
    if (!me.data || !printer.data) return;
    setPrintState({ printing: true });
    try {
      await printReceipt(done, me.data, printer.data);
      router.back();
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setPrintState({ printing: false, error: errorMessage(error) });
    }
  };

  if (saved) {
    return (
      <Screen footer={<Button title="Done" variant={printState.error ? 'secondary' : 'primary'} onPress={() => router.back()} />}>
        <View style={styles.done}>
          <View style={styles.doneIcon}>
            <Ionicons name="checkmark" size={40} color={colors.white} />
          </View>
          <Text variant="title">Bill #{saved.number} saved</Text>
          <Text color={colors.textMuted}>
            {money(saved.total, currency)} · {paymentLabel(saved)}
          </Text>
          {printState.printing ? (
            <Text style={styles.status}>Printing the receipt…</Text>
          ) : printState.error ? (
            <>
              <Text color={colors.danger} style={styles.status} accessibilityLiveRegion="polite">
                The receipt didn&apos;t print. {printState.error}
              </Text>
              {printer.data?.address ? (
                <Button title="Try again" icon="print-outline" onPress={() => void print(saved)} />
              ) : (
                <Button title="Choose your printer" icon="bluetooth-outline" onPress={() => router.replace('/printer')} />
              )}
            </>
          ) : null}
        </View>
      </Screen>
    );
  }

  if (!bill.lines.length) {
    return (
      <Screen>
        <Header leading="close" title="Bill" />
        <EmptyState icon="receipt-outline" title="Your bill is empty" message="Tap + on an item to add it to the bill." />
      </Screen>
    );
  }

  const upi = parsePrice(upiText);
  const upiValid = upi !== null && upi > 0 && upi < bill.total;
  const canComplete = method !== 'partial' || upiValid;

  const complete = async () => {
    try {
      const done = await create.mutateAsync({
        lines: bill.lines.map((l) => ({ itemId: l.item.id, quantity: l.quantity })),
        payment: method === 'partial' ? { method, upiAmount: upi! } : { method },
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      bill.clear();
      if (!printing) {
        router.back();
        return;
      }
      setSaved(done);
      void print(done);
    } catch {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const confirmClear = () =>
    Alert.alert('Clear the bill?', 'All items will be removed from this bill. Nothing is sold.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          bill.clear();
          router.back();
        },
      },
    ]);

  return (
    <Screen
      scroll
      footer={
        <Button
          title={`Complete sale · ${money(bill.total, currency)}`}
          icon="checkmark-circle-outline"
          onPress={complete}
          loading={create.isPending}
          disabled={!canComplete}
        />
      }
    >
      <Header
        leading="close"
        title="Bill"
        right={<IconButton icon="trash-outline" label="Clear the bill" onPress={confirmClear} />}
      />

      <View style={styles.card}>
        {bill.lines.map(({ item, quantity }) => (
          <View key={item.id} style={styles.line}>
            {item.imageUrl ? (
              <Image source={item.imageUrl} style={styles.thumb} contentFit="cover" />
            ) : (
              <View style={[styles.thumb, styles.thumbEmpty]}>
                <Ionicons name="image-outline" size={18} color={colors.caramel} />
              </View>
            )}
            <View style={styles.lineText}>
              <Text style={styles.lineName} numberOfLines={2}>
                {item.name}
              </Text>
              <Text variant="caption">
                {money(item.price, currency)} each · {money(item.price * quantity, currency)}
              </Text>
            </View>
            <View style={styles.stepper}>
              <IconButton
                icon={quantity === 1 ? 'trash-outline' : 'remove'}
                label={quantity === 1 ? `Remove ${item.name}` : `One less ${item.name}`}
                size={36}
                onPress={() => bill.setQuantity(item.id, quantity - 1)}
              />
              <Text style={styles.qty} accessibilityLabel={`${quantity} ${item.name}`}>
                {quantity}
              </Text>
              <IconButton
                icon="add"
                label={`One more ${item.name}`}
                size={36}
                variant="primary"
                onPress={() => bill.setQuantity(item.id, quantity + 1)}
                disabled={quantity >= item.stock}
              />
            </View>
          </View>
        ))}
        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <Text variant="heading">Total</Text>
          <Text style={styles.total}>{money(bill.total, currency)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text variant="heading">Payment</Text>
        <Segmented label="Payment method" options={METHODS} value={method} onChange={setMethod} />
        {method === 'partial' ? (
          <>
            <TextField
              label="Paid by UPI"
              value={upiText}
              onChangeText={setUpiText}
              keyboardType="decimal-pad"
              placeholder="0"
              icon="phone-portrait-outline"
              error={upiText && !upiValid ? `Enter an amount less than ${money(bill.total, currency)}` : undefined}
            />
            <Text style={styles.cash}>
              Cash to collect: {upiValid ? money(Math.round((bill.total - upi) * 100) / 100, currency) : '—'}
            </Text>
          </>
        ) : null}
      </View>

      {printing && !printer.data?.address ? (
        <View style={styles.notice}>
          <Ionicons name="print-outline" size={20} color={colors.warning} />
          <Text style={styles.noticeText}>Receipt printing is on, but no printer is chosen yet. The sale is still saved.</Text>
        </View>
      ) : null}

      {create.error ? (
        <Text color={colors.danger} style={styles.status} accessibilityLiveRegion="polite">
          {errorMessage(create.error)}
        </Text>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { padding: space(5), gap: space(4), borderRadius: radius.xl, backgroundColor: colors.card, ...shadow },
  line: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  thumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.muted },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  lineText: { flex: 1, gap: 2 },
  lineName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  qty: { minWidth: 24, textAlign: 'center', fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  divider: { height: 1, backgroundColor: colors.border },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // DM Sans, not the display font: its old-style digits (3, 4, 9) hang below the line and get clipped.
  total: { fontFamily: fonts.bold, fontSize: 24, color: colors.text },
  cash: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  notice: { flexDirection: 'row', gap: space(2), padding: space(4), borderRadius: radius.md, backgroundColor: colors.warningBg },
  noticeText: { flex: 1, color: colors.text },
  status: { textAlign: 'center', fontFamily: fonts.medium },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space(3), padding: space(5) },
  doneIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
  },
}));
