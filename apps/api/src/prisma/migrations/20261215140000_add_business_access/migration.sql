-- Per-business access switch, set by the admin. Every business stays active, with no end date.
ALTER TABLE "businesses" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "businesses" ADD COLUMN "active_until" TIMESTAMPTZ(3);
