-- Per-business setting: print a receipt on the Bluetooth printer after every bill. Off by default.
ALTER TABLE "businesses" ADD COLUMN "print_receipts" BOOLEAN NOT NULL DEFAULT false;
