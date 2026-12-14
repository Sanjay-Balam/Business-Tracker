import type { Bill as BillDto } from '@bt/shared';
import type { Bill } from '../../../generated/prisma/client.ts';

export const toBill = (b: Bill, lines: BillDto['lines']): BillDto => ({
  id: b.id,
  number: b.number,
  createdAt: b.createdAt.toISOString(),
  total: b.total.toNumber(),
  paidCash: b.paidCash.toNumber(),
  paidUpi: b.paidUpi.toNumber(),
  lines,
});
