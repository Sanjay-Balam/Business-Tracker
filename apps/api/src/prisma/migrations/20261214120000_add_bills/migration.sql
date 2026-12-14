-- Bills: several items sold together, paid once by cash, UPI, or both (partial).
-- Sales made before this (and restocks / adjustments) keep bill_id = NULL.

-- AlterTable
ALTER TABLE "stock_movements" ADD COLUMN     "bill_id" UUID;

-- CreateTable
CREATE TABLE "bills" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "total" DECIMAL(10,2) NOT NULL,
    "paid_cash" DECIMAL(10,2) NOT NULL,
    "paid_upi" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bills_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bills_business_id_number_key" ON "bills"("business_id", "number");

-- CreateIndex
CREATE INDEX "stock_movements_bill_id_idx" ON "stock_movements"("bill_id");

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The two payment parts always add up to the total.
ALTER TABLE "bills" ADD CONSTRAINT "bills_payment_adds_up"
    CHECK ("paid_cash" >= 0 AND "paid_upi" >= 0 AND "paid_cash" + "paid_upi" = "total");

-- Same as the other tables: RLS with no policies keeps Supabase's public REST API out.
ALTER TABLE "bills" ENABLE ROW LEVEL SECURITY;
