ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "tracking_code" text;

UPDATE "orders"
SET "tracking_code" = 'OLD-' || upper(replace(gen_random_uuid()::text, '-', ''))
WHERE "tracking_code" IS NULL;

ALTER TABLE "orders" ALTER COLUMN "tracking_code" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "orders_store_tracking_uq" ON "orders" ("store_id", "tracking_code");