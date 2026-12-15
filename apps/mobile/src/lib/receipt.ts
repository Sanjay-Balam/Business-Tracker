import type { Bill, Business } from '@bt/shared';
import { format, parseISO } from 'date-fns';

/** Characters per line in the printer's normal font: 58 mm paper → 32, 80 mm → 48. */
export type PaperWidth = 58 | 80;
export const COLUMNS: Record<PaperWidth, number> = { 58: 32, 80: 48 };

type Line = { text: string; center?: boolean; bold?: boolean; big?: boolean };

/** Receipt fonts only have ASCII: "Café" → "Cafe", "₹" → "Rs.", anything else unprintable → "?". */
export const toAscii = (text: string) =>
  text
    .replace(/₹/g, 'Rs.')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '?');

/** Word-wraps to `width` columns; words longer than a line are cut. */
export function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    for (let w = word; w; w = w.slice(width)) {
      const part = w.slice(0, width);
      if (!line) line = part;
      else if (line.length + 1 + part.length <= width) line += ` ${part}`;
      else {
        lines.push(line);
        line = part;
      }
    }
  }
  return line ? [...lines, line] : lines;
}

/** "Left        Right" on one line, or the right part on its own line when both do not fit. */
const spread = (left: string, right: string, width: number) =>
  left.length + 1 + right.length <= width
    ? [left + ' '.repeat(width - left.length - right.length) + right]
    : [...wrap(left, width), ' '.repeat(Math.max(0, width - right.length)) + right];

/** The receipt as plain lines: business, bill number and time, items, total, payment. */
export function receiptLines(bill: Bill, business: Pick<Business, 'name' | 'phone' | 'foodLicense' | 'currency'>, paper: PaperWidth): Line[] {
  const width = COLUMNS[paper];
  const cur = business.currency === 'INR' ? 'Rs.' : `${business.currency} `;
  const amount = (n: number) => n.toFixed(2);
  const rule: Line = { text: '-'.repeat(width) };
  const row = (left: string, right: string, bold = false) => spread(toAscii(left), right, width).map((text) => ({ text, bold }));

  return [
    // Double-size text: half as many characters fit on a line.
    ...wrap(toAscii(business.name), width / 2).map((text) => ({ text, center: true, bold: true, big: true })),
    { text: toAscii(business.phone), center: true },
    ...(business.foodLicense ? wrap(toAscii(`FSSAI Lic. No. ${business.foodLicense}`), width).map((text) => ({ text, center: true })) : []),
    rule,
    ...row(`Bill #${bill.number}`, format(parseISO(bill.createdAt), 'd MMM yyyy, h:mm a')),
    rule,
    ...bill.lines.flatMap((l) => [
      ...wrap(toAscii(l.name), width).map((text) => ({ text })),
      ...row(`  ${l.quantity} x ${amount(l.unitPrice)}`, amount(l.quantity * l.unitPrice)),
    ]),
    rule,
    ...row('TOTAL', `${cur}${amount(bill.total)}`, true),
    ...(bill.paidUpi > 0 ? row('Paid by UPI', `${cur}${amount(bill.paidUpi)}`) : []),
    ...(bill.paidCash > 0 ? row('Paid in cash', `${cur}${amount(bill.paidCash)}`) : []),
    rule,
    { text: 'Thank you! Visit again.', center: true },
  ];
}

const ESC = 0x1b;
const GS = 0x1d;

/** ESC/POS bytes: the command set nearly every Bluetooth receipt printer understands. */
export function encodeEscPos(lines: Line[]): number[] {
  const bytes = [ESC, 0x40]; // reset the printer
  for (const line of lines) {
    bytes.push(ESC, 0x61, line.center ? 1 : 0); // align
    bytes.push(ESC, 0x45, line.bold ? 1 : 0); // bold
    bytes.push(GS, 0x21, line.big ? 0x11 : 0x00); // double width and height
    for (const ch of line.text) bytes.push(ch.charCodeAt(0));
    bytes.push(0x0a);
  }
  // Feed past the tear bar, then cut (printers without a cutter ignore it).
  bytes.push(ESC, 0x64, 4, GS, 0x56, 0x42, 0x00);
  return bytes;
}

/** A sample bill for "Print test receipt" on the printer screen. */
export const testBill = (): Bill => ({
  id: 'test',
  number: 0,
  createdAt: new Date().toISOString(),
  total: 150,
  paidCash: 50,
  paidUpi: 100,
  lines: [{ itemId: 'test', name: 'Test item', quantity: 1, unitPrice: 150 }],
});
