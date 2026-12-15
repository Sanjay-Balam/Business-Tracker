-- Daily sessions: the owner starts and ends each trading day; ending one records every item's stock.
-- Both settings are off by default, so nothing changes for existing businesses.
ALTER TABLE "businesses" ADD COLUMN "sessions_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "clear_leftovers" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "day_sessions" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "opened_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),
    "leftovers_cleared" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "day_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "day_session_items" (
    "session_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "sold" INTEGER NOT NULL,
    "restocked" INTEGER NOT NULL,
    "adjusted" INTEGER NOT NULL,
    "stock_left" INTEGER NOT NULL,

    CONSTRAINT "day_session_items_pkey" PRIMARY KEY ("session_id","item_id")
);

-- CreateIndex
CREATE INDEX "day_sessions_business_id_opened_at_idx" ON "day_sessions"("business_id", "opened_at" DESC);

-- At most one open session per business.
CREATE UNIQUE INDEX "day_sessions_one_open" ON "day_sessions"("business_id") WHERE (closed_at IS NULL);

-- CreateIndex
CREATE INDEX "day_session_items_item_id_idx" ON "day_session_items"("item_id");

-- AddForeignKey
ALTER TABLE "day_sessions" ADD CONSTRAINT "day_sessions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_session_items" ADD CONSTRAINT "day_session_items_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "day_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_session_items" ADD CONSTRAINT "day_session_items_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Same as the other tables: RLS with no policies keeps Supabase's public REST API out.
ALTER TABLE "day_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "day_session_items" ENABLE ROW LEVEL SECURITY;
