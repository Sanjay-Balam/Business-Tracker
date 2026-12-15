-- A business's app colors: { primary, secondary, dark, background, text } as #RRGGBB.
-- NULL (every existing business) keeps the default Café look.
ALTER TABLE "businesses" ADD COLUMN "theme" JSONB;
