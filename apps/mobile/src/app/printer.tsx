import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import {
  nearbyPrinters,
  pairedPrinters,
  pairPrinter,
  printerSupported,
  printReceipt,
  usePrinterSettings,
  useSavePrinterSettings,
  type PrinterDevice,
  type PrinterSettings,
} from '@/lib/printer';
import { useMe } from '@/lib/queries';
import { testBill, type PaperWidth } from '@/lib/receipt';
import { fonts, radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

/** Finds Bluetooth printers by itself (paired ones at once, nearby ones by searching); tap one to use it. */
export default function PrinterSetup() {
  const styles = useStyles();
  const colors = useColors();
  const me = useMe();
  const settings = usePrinterSettings();
  const save = useSavePrinterSettings();
  const scanOptions = { enabled: printerSupported, retry: false, gcTime: 0, refetchOnWindowFocus: false } as const;
  const paired = useQuery({ queryKey: ['printers', 'paired'], queryFn: pairedPrinters, ...scanOptions });
  // Starts after the paired list, so Android asks for permission once, not twice at the same time.
  const nearby = useQuery({
    queryKey: ['printers', 'nearby'],
    queryFn: nearbyPrinters,
    ...scanOptions,
    enabled: printerSupported && paired.isSuccess,
  });
  const [testing, setTesting] = useState(false);

  const current = settings.data;
  if (!current) return <Screen>{null}</Screen>;

  // Paired first; a nearby device that is already paired is listed once.
  const pairedList = paired.data ?? [];
  const devices = [...pairedList, ...(nearby.data ?? []).filter((d) => !pairedList.some((p) => p.address === d.address))];
  const error = paired.error ?? nearby.error;

  const update = (patch: Partial<PrinterSettings>) =>
    save.mutate({ ...current, ...patch }, { onError: (e) => Alert.alert("Couldn't save", errorMessage(e)) });

  const choose = async (device: PrinterDevice) => {
    update({ address: device.address, name: device.name });
    if (device.paired) return;
    try {
      await pairPrinter(device.address);
      Alert.alert('Pair the printer', 'Confirm the pairing request on your phone. If it asks for a PIN, try 0000 or 1234.');
    } catch (e) {
      Alert.alert("Couldn't pair", errorMessage(e));
    }
  };

  const search = () => {
    void paired.refetch();
    void nearby.refetch();
  };

  const printTest = async () => {
    if (!me.data) return;
    setTesting(true);
    try {
      await printReceipt(testBill(), me.data, current);
      Alert.alert('Test receipt sent', 'If nothing came out, check the printer is on, has paper and is close to the phone.');
    } catch (e) {
      Alert.alert("Couldn't print", errorMessage(e));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Screen
      scroll
      footer={
        <Button
          title="Print test receipt"
          icon="print-outline"
          onPress={printTest}
          loading={testing}
          disabled={!printerSupported || !current.address}
        />
      }
    >
      <Header leading="close" title="Receipt printer" />

      {!printerSupported ? (
        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={20} color={colors.warning} />
          <Text style={styles.noticeText}>Printing works in the Salesbook app on an Android phone with Bluetooth.</Text>
        </View>
      ) : (
        <View style={styles.card}>
          <View style={styles.sectionTop}>
            <Text variant="heading">Bluetooth devices</Text>
            {nearby.isFetching ? (
              <View style={styles.searching} accessibilityLiveRegion="polite">
                <ActivityIndicator size="small" color={colors.primary} />
                <Text variant="caption">Searching…</Text>
              </View>
            ) : (
              <IconButton icon="refresh" label="Search again" onPress={search} />
            )}
          </View>
          <Text variant="caption">Turn the printer on and keep it near the phone. Printers are listed first.</Text>

          {error ? <Text color={colors.danger}>{errorMessage(error)}</Text> : null}

          {devices.map((d) => {
            const selected = d.address === current.address;
            return (
              <Pressable
                key={d.address}
                onPress={() => void choose(d)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${d.name}${d.printer ? ', printer' : ''}${d.paired ? ', paired' : ''}`}
                style={({ pressed }) => [styles.device, selected && styles.deviceOn, pressed && { opacity: 0.8 }]}
              >
                <Ionicons
                  name={d.printer ? 'print-outline' : 'bluetooth-outline'}
                  size={20}
                  color={selected ? colors.primary : colors.textMuted}
                />
                <View style={styles.deviceText}>
                  <Text style={styles.deviceName} numberOfLines={1}>
                    {d.name}
                  </Text>
                  <Text variant="caption">
                    {d.address}
                    {d.paired ? ' · Paired' : ''}
                  </Text>
                </View>
                {selected ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
              </Pressable>
            );
          })}

          {!devices.length && !nearby.isFetching && !error ? (
            <Text color={colors.textMuted}>No devices found. Check the printer is on, then search again.</Text>
          ) : null}
        </View>
      )}

      <View style={styles.card}>
        <Text variant="heading">Paper width</Text>
        <Segmented<PaperWidth>
          label="Paper width"
          value={current.paper}
          onChange={(paper) => update({ paper })}
          options={[
            { value: 58, label: '58 mm (2 inch)' },
            { value: 80, label: '80 mm (3 inch)' },
          ]}
        />
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { padding: space(5), gap: space(3), borderRadius: radius.xl, backgroundColor: colors.card, ...shadow },
  sectionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  searching: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  notice: {
    flexDirection: 'row',
    gap: space(2),
    padding: space(4),
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
  },
  noticeText: { flex: 1, color: colors.text },
  device: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    minHeight: 56,
    paddingHorizontal: space(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  deviceOn: { borderColor: colors.primary, backgroundColor: colors.surface },
  deviceText: { flex: 1 },
  deviceName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
}));
