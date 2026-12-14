import type { Bill, Business } from '@bt/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid, Platform } from 'react-native';
import { encodeEscPos, receiptLines, type PaperWidth } from './receipt';

type NativePrinter = {
  pairedDevices(): PrinterDevice[];
  scan(): Promise<PrinterDevice[]>;
  pair(address: string): void;
  print(address: string, data: number[]): Promise<void>;
};
/** A Bluetooth device as the phone sees it; `printer` = it reports itself as a printer. */
export type PrinterDevice = { name: string; address: string; printer: boolean; paired: boolean };

const native = requireOptionalNativeModule<NativePrinter>('ReceiptPrinter');

/** Printing needs the Salesbook app on Android; Expo Go, iPhone and the web have no printer module. */
export const printerSupported = native !== null;

/** Asks Android for what Bluetooth needs: "Nearby devices" on 12+, location for searching on 11 and older. */
async function printerModule({ scan = false } = {}) {
  if (!native) throw new Error('Receipt printing works in the Salesbook app on Android.');
  if (Platform.OS !== 'android') return native;
  const P = PermissionsAndroid.PERMISSIONS;
  const wanted =
    Platform.Version >= 31 ? [P.BLUETOOTH_CONNECT, ...(scan ? [P.BLUETOOTH_SCAN] : [])] : scan ? [P.ACCESS_FINE_LOCATION] : [];
  if (!wanted.length) return native;
  const answers = await PermissionsAndroid.requestMultiple(wanted);
  if (wanted.some((p) => answers[p] !== PermissionsAndroid.RESULTS.GRANTED)) {
    throw new Error(
      Platform.Version >= 31
        ? 'Allow "Nearby devices" for Salesbook in Android settings to use a Bluetooth printer.'
        : 'Allow location for Salesbook in Android settings: Android needs it to find Bluetooth devices.',
    );
  }
  return native;
}

/** Paired devices, instantly. */
export const pairedPrinters = async () => sortPrinters((await printerModule()).pairedDevices());

/** Nearby devices, found by a Bluetooth search (about 12 seconds). */
export const nearbyPrinters = async () => sortPrinters(await (await printerModule({ scan: true })).scan());

/** Printers first, then by name. */
const sortPrinters = (devices: PrinterDevice[]) =>
  [...devices].sort((a, b) => Number(b.printer) - Number(a.printer) || a.name.localeCompare(b.name));

/** Shows Android's pairing prompt for a printer that is not paired yet. */
export const pairPrinter = async (address: string) => (await printerModule()).pair(address);

export async function printReceipt(bill: Bill, business: Business, printer: PrinterSettings) {
  if (!printer.address) throw new Error('Choose your printer first: Profile → Receipt printer.');
  const bytes = encodeEscPos(receiptLines(bill, business, printer.paper));
  await (await printerModule()).print(printer.address, bytes);
}

/* ---------- This phone's printer (each phone pairs its own) ---------- */

export type PrinterSettings = { address: string | null; name: string | null; paper: PaperWidth };
const STORAGE_KEY = 'printer';
const DEFAULTS: PrinterSettings = { address: null, name: null, paper: 58 };

export function usePrinterSettings() {
  return useQuery({
    queryKey: ['printer'],
    queryFn: async (): Promise<PrinterSettings> => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULTS, ...(JSON.parse(saved) as Partial<PrinterSettings>) } : DEFAULTS;
    },
    // Only this phone changes it, and every change goes through useSavePrinterSettings.
    staleTime: Infinity,
  });
}

export function useSavePrinterSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (settings: PrinterSettings) => {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      return settings;
    },
    onSuccess: (settings) => qc.setQueryData(['printer'], settings),
  });
}
