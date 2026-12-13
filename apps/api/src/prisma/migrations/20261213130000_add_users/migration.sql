-- A table of logins, linked to the business each one owns.

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- Backfill: every existing business owner becomes a user, keeping the sign-up time.
INSERT INTO "users" ("id", "email", "created_at")
SELECT "owner_id", "email", "created_at" FROM "businesses";

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The email now lives on "users" (copied above), so it is stored once.
ALTER TABLE "businesses" DROP COLUMN "email";

-- Same as the other tables: RLS with no policies keeps Supabase's public REST API out.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
