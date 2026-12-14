import type { BillInput } from '@bt/shared';
import { HttpError } from '../../utils/http-error.ts';

/** Highest amount a DECIMAL(10,2) column holds, in paise. */
export const MAX_TOTAL_PAISE = 9_999_999_999;

/** Money is added up in whole paise, so 0.1 + 0.2 style float errors never reach a bill. */
export const toRupees = (paise: number) => (paise / 100).toFixed(2);

/** Splits the total between cash and UPI, in paise. Partial: UPI is what was typed, cash is the rest. */
export function splitPayment(totalPaise: number, payment: BillInput['payment']) {
  if (payment.method === 'cash') return { cash: totalPaise, upi: 0 };
  if (payment.method === 'upi') return { cash: 0, upi: totalPaise };
  const upi = Math.round((payment.upiAmount ?? 0) * 100);
  if (upi <= 0 || upi >= totalPaise) {
    throw new HttpError(422, 'For a partial payment, the UPI part must be less than the total', 'invalid_payment');
  }
  return { cash: totalPaise - upi, upi };
}
